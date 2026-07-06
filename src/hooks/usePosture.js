import { useState, useEffect, useRef, useCallback } from 'react';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';

// Audio chime using Web Audio API (completely local/synthetic)
const playChime = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    
    // Low frequency tone followed by high frequency
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1); // E5
    
    gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    
    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.15);
    
    osc2.start(ctx.currentTime + 0.1);
    osc2.stop(ctx.currentTime + 0.4);
  } catch (error) {
    console.error('Audio chime failed:', error);
  }
};

// Unified notifications utility (Electron main IPC + Web Notification API fallback)
const triggerNotification = (title, body, soundEnabled) => {
  if (soundEnabled) {
    playChime();
  }

  if (window.api) {
    window.api.showNotification(title, body, soundEnabled);
  } else if (typeof Notification !== 'undefined') {
    if (Notification.permission === 'granted') {
      new Notification(title, { body });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification(title, { body });
        }
      });
    }
  }
};

export function usePosture(settings, setSettings, onSessionSaved) {
  const [landmarker, setLandmarker] = useState(null);
  const [modelLoading, setModelLoading] = useState(true);
  const [modelError, setModelError] = useState(null);
  
  // Monitoring States
  const [isTracking, setIsTracking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentStatus, setCurrentStatus] = useState('idle'); // 'idle' | 'good' | 'poor' | 'calibrating' | 'loading_cam'
  const [cameraError, setCameraError] = useState(null);
  const [countdown, setCountdown] = useState(30);
  
  // Live Feedback
  const [latestCheck, setLatestCheck] = useState(null); // { time, status, neckRatio, shoulderSlant, headSlant, alerts: [] }
  const [calibratedBaseline, setCalibratedBaseline] = useState(null);
  
  // Session Metrics (accumulating in memory)
  const [sessionStats, setSessionStats] = useState({
    startTime: null,
    duration: 0, // seconds
    goodChecks: 0,
    poorChecks: 0,
    remindersTriggered: 0
  });

  // References for tracking variables across intervals without causing re-renders
  const stateRef = useRef({
    isTracking: false,
    isPaused: false,
    countdown: 30,
    consecutiveBadChecks: 0,
    lastNotificationTime: 0,
    lastWellnessTimes: {
      water: 0,
      stand: 0,
      stretch: 0,
      eyeCare: 0
    },
    goodChecksCount: 0,
    poorChecksCount: 0,
    remindersCount: 0,
    duration: 0
  });

  // Update ref values on state change
  useEffect(() => {
    stateRef.current.isTracking = isTracking;
    stateRef.current.isPaused = isPaused;
    stateRef.current.countdown = countdown;
  }, [isTracking, isPaused, countdown]);

  // Load Calibration from localStorage on mount
  useEffect(() => {
    const savedBaseline = localStorage.getItem('upright_calibration');
    if (savedBaseline) {
      try {
        setCalibratedBaseline(JSON.parse(savedBaseline));
      } catch (e) {
        console.error('Failed to parse saved calibration:', e);
      }
    }
  }, []);

  // Initialize MediaPipe Pose
  useEffect(() => {
    let active = true;
    async function initMediaPipe() {
      try {
        setModelLoading(true);
        // Load vision tasks using local WASM files
        const vision = await FilesetResolver.forVisionTasks("./wasm");
        
        if (!active) return;
        
        // Create landmarker instance using local task model
        const instance = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "./models/pose_landmarker_lite.task",
            delegate: "GPU"
          },
          runningMode: "IMAGE",
          numPoses: 1
        });
        
        if (active) {
          setLandmarker(instance);
          setModelLoading(false);
          console.log("MediaPipe Pose Landmarker loaded successfully (fully offline).");
        }
      } catch (err) {
        console.error("Failed to load MediaPipe Pose:", err);
        if (active) {
          setModelError("Failed to load posture detection model locally. Please make sure assets are placed correctly.");
          setModelLoading(false);
        }
      }
    }

    initMediaPipe();
    return () => {
      active = false;
    };
  }, []);

  // Perform posture classification
  const classifyPosture = useCallback((landmarks) => {
    if (!landmarks || landmarks.length === 0) {
      return { posture: 'unknown', reason: 'No upper body detected. Please align yourself with the camera.' };
    }

    const pose = landmarks[0];
    
    // Landmark index references:
    // Left ear = 7, Right ear = 8
    // Left shoulder = 11, Right shoulder = 12
    // Nose = 0
    const leftShoulder = pose[11];
    const rightShoulder = pose[12];
    const leftEar = pose[7];
    const rightEar = pose[8];
    const nose = pose[0];

    // Ensure essential landmarks are visible
    const minVisibility = 0.5;
    if (
      leftShoulder.visibility < minVisibility || 
      rightShoulder.visibility < minVisibility ||
      (leftEar.visibility < minVisibility && rightEar.visibility < minVisibility)
    ) {
      return { posture: 'unknown', reason: 'Body partially obscured. Please ensure shoulders and face are visible.' };
    }

    // Midpoints
    const shoulderX = (leftShoulder.x + rightShoulder.x) / 2;
    const shoulderY = (leftShoulder.y + rightShoulder.y) / 2;
    
    // Ear midpoint (fallback to nose if ears are missing)
    let earX = nose.x;
    let earY = nose.y;
    if (leftEar.visibility >= minVisibility && rightEar.visibility >= minVisibility) {
      earX = (leftEar.x + rightEar.x) / 2;
      earY = (leftEar.y + rightEar.y) / 2;
    }

    // Normalizing shoulder width (invariant to camera distance)
    const shoulderWidth = Math.sqrt(
      Math.pow(leftShoulder.x - rightShoulder.x, 2) + 
      Math.pow(leftShoulder.y - rightShoulder.y, 2)
    );

    // Calculated metrics
    const neckRatio = (shoulderY - earY) / shoulderWidth;
    const shoulderSlant = Math.abs(leftShoulder.y - rightShoulder.y) / shoulderWidth;
    
    let headSlant = 0;
    if (leftEar.visibility >= minVisibility && rightEar.visibility >= minVisibility) {
      const earDistance = Math.sqrt(
        Math.pow(leftEar.x - rightEar.x, 2) + 
        Math.pow(leftEar.y - rightEar.y, 2)
      );
      headSlant = Math.abs(leftEar.y - rightEar.y) / earDistance;
    }

    // Map sensitivity setting (default 50) to tolerance coefficient
    // sensitivity 100 -> tolerance 0.05 (extremely strict)
    // sensitivity 0 -> tolerance 1.05 (extremely loose)
    const sensVal = settings.sensitivity !== undefined ? settings.sensitivity : 50;
    const tolerance = (105 - sensVal) / 100;

    // Baselines (use calibrated baseline if exists, otherwise fallback to defaults)
    const baseNeckRatio = calibratedBaseline ? calibratedBaseline.neckRatio : 0.38;
    const baseShoulderSlant = calibratedBaseline ? calibratedBaseline.shoulderSlant : 0.05;
    const baseHeadSlant = calibratedBaseline ? calibratedBaseline.headSlant : 0.05;

    // Rules
    const isForwardHead = neckRatio < baseNeckRatio * (1 - (0.16 * tolerance));
    const isShoulderSlouched = shoulderSlant > baseShoulderSlant + (0.05 * tolerance);
    const isHeadTilted = headSlant > baseHeadSlant + (0.05 * tolerance);

    const alerts = [];
    if (isForwardHead) alerts.push('Forward Head / Slouching');
    if (isShoulderSlouched) alerts.push('Uneven Shoulders');
    if (isHeadTilted) alerts.push('Head Tilted');

    const posture = alerts.length > 0 ? 'poor' : 'good';

    return {
      posture,
      neckRatio,
      shoulderSlant,
      headSlant,
      alerts
    };
  }, [calibratedBaseline, settings.sensitivity]);

  // Main capture function: starts camera, grabs a single frame, stops camera, runs inference
  const captureFrame = useCallback(async (isCalibratingAction = false) => {
    if (!landmarker) return null;

    try {
      setCameraError(null);
      if (!isCalibratingAction) {
        setCurrentStatus('loading_cam');
      }

      // 1. Open webcam stream
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 }
      });

      // 2. Assign stream to an offscreen video element
      const video = document.createElement('video');
      video.srcObject = stream;
      video.autoplay = true;
      video.playsInline = true;
      video.muted = true; // Ensure autoplay is not blocked

      // 3. Wait for the video to play and actually receive/decode image frames
      await new Promise((resolve) => {
        const checkFrame = () => {
          if (video.videoWidth > 0 && video.currentTime > 0) {
            // Active frame is ready! Wait 400ms for camera auto-exposure to adjust
            setTimeout(resolve, 400);
          } else {
            requestAnimationFrame(checkFrame);
          }
        };

        video.onloadedmetadata = () => {
          video.play().then(checkFrame).catch(() => {
            // Fallback if browser blocks autoplay/play promise
            setTimeout(resolve, 1000);
          });
        };

        // Safety fallback in case onloadedmetadata event was already fired/missed
        setTimeout(checkFrame, 1000);
      });

      // 4. Capture single frame onto an offscreen canvas
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // 5. TEARDOWN camera stream immediately to preserve privacy and CPU!
      stream.getTracks().forEach((track) => track.stop());
      video.srcObject = null;

      // 6. Pass frame image to MediaPipe local inference
      const result = landmarker.detect(canvas);
      
      // 7. Clear canvas from memory
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 8. Classify landmarks
      if (result && result.poses && result.poses.length > 0) {
        const evaluation = classifyPosture(result.poses);
        return evaluation;
      } else {
        return { posture: 'unknown', reason: 'No posture landmarks detected. Position yourself in front of the camera.' };
      }
    } catch (err) {
      console.error('Webcam capture failed:', err);
      setCameraError('Could not access webcam. Please check permissions and connection.');
      return { posture: 'error', reason: 'Webcam access failed.' };
    }
  }, [landmarker, classifyPosture]);

  // Trigger calibration
  const calibrate = useCallback(async () => {
    if (!landmarker) return false;
    setCurrentStatus('calibrating');
    
    const evaluation = await captureFrame(true);
    if (evaluation && evaluation.posture !== 'unknown' && evaluation.posture !== 'error') {
      const newBaseline = {
        neckRatio: evaluation.neckRatio,
        shoulderSlant: evaluation.shoulderSlant,
        headSlant: evaluation.headSlant,
        timestamp: Date.now()
      };
      
      setCalibratedBaseline(newBaseline);
      localStorage.setItem('upright_calibration', JSON.stringify(newBaseline));
      setCurrentStatus('good');
      
      // Notify calibration success
      triggerNotification('Calibration Complete', 'Your posture baseline has been recorded successfully!', settings.notificationSound);
      return true;
    } else {
      setCurrentStatus(stateRef.current.isTracking ? 'good' : 'idle');
      if (evaluation) {
        triggerNotification('Calibration Failed', evaluation.reason || 'Make sure your face and shoulders are visible.', settings.notificationSound);
      }
      return false;
    }
  }, [landmarker, captureFrame, settings.notificationSound]);

  // Trigger posture notification
  const triggerPostureNotification = useCallback(() => {
    const now = Date.now();
    const cooldownMs = (settings.notificationFrequency || 5) * 60 * 1000;

    if (now - stateRef.current.lastNotificationTime >= cooldownMs) {
      triggerNotification(
        'Slouching Detected',
        'Please sit up straight and align your neck.',
        settings.notificationSound
      );
      stateRef.current.lastNotificationTime = now;
      stateRef.current.remindersCount += 1;
      setSessionStats(prev => ({
        ...prev,
        remindersTriggered: stateRef.current.remindersCount
      }));
    }
  }, [settings.notificationFrequency, settings.notificationSound]);

  // Run a single posture check cycle
  const runCheckCycle = useCallback(async () => {
    if (!stateRef.current.isTracking || stateRef.current.isPaused) return;

    const evalResult = await captureFrame();
    if (!evalResult) return;

    const checkTime = new Date().toLocaleTimeString();
    
    if (evalResult.posture === 'good') {
      setCurrentStatus('good');
      stateRef.current.consecutiveBadChecks = 0;
      stateRef.current.goodChecksCount += 1;
      setLatestCheck({
        time: checkTime,
        status: 'good',
        neckRatio: evalResult.neckRatio,
        shoulderSlant: evalResult.shoulderSlant,
        headSlant: evalResult.headSlant,
        alerts: []
      });
      if (window.api) window.api.updateTrayStatus('good');
    } else if (evalResult.posture === 'poor') {
      stateRef.current.consecutiveBadChecks += 1;
      stateRef.current.poorChecksCount += 1;
      setLatestCheck({
        time: checkTime,
        status: 'poor',
        neckRatio: evalResult.neckRatio,
        shoulderSlant: evalResult.shoulderSlant,
        headSlant: evalResult.headSlant,
        alerts: evalResult.alerts
      });

      const threshold = settings.sustainedThreshold || 3;
      if (stateRef.current.consecutiveBadChecks >= threshold) {
        setCurrentStatus('poor');
        triggerPostureNotification();
        if (window.api) window.api.updateTrayStatus('poor');
      } else {
        // Warning state internally
        setCurrentStatus('good'); // Keep tray green/idle until sustained threshold crossed
        if (window.api) window.api.updateTrayStatus('good');
      }
    } else {
      // Unknown or error - do not increment bad count, just log info
      setLatestCheck({
        time: checkTime,
        status: 'unknown',
        reason: evalResult.reason
      });
    }

    // Sync session check counts to React state
    setSessionStats(prev => ({
      ...prev,
      goodChecks: stateRef.current.goodChecksCount,
      poorChecks: stateRef.current.poorChecksCount
    }));

  }, [captureFrame, settings.sustainedThreshold, triggerPostureNotification]);

  // Start Monitoring
  const startMonitoring = useCallback(() => {
    if (isTracking) return;
    setIsTracking(true);
    setIsPaused(false);
    setCurrentStatus('good');
    setCountdown(settings.monitoringInterval || 30);
    
    const now = Date.now();
    stateRef.current = {
      isTracking: true,
      isPaused: false,
      countdown: settings.monitoringInterval || 30,
      consecutiveBadChecks: 0,
      lastNotificationTime: 0,
      lastWellnessTimes: {
        water: now,
        stand: now,
        stretch: now,
        eyeCare: now
      },
      goodChecksCount: 0,
      poorChecksCount: 0,
      remindersCount: 0,
      duration: 0
    };

    setSessionStats({
      startTime: new Date(),
      duration: 0,
      goodChecks: 0,
      poorChecks: 0,
      remindersTriggered: 0
    });

    setLatestCheck(null);
    if (window.api) window.api.updateTrayStatus('good');

    // Run first check immediately
    setTimeout(() => {
      runCheckCycle();
    }, 1000);
  }, [isTracking, settings.monitoringInterval, runCheckCycle]);

  // Pause Monitoring
  const pauseMonitoring = useCallback(() => {
    setIsPaused(true);
    setCurrentStatus('idle');
    if (window.api) window.api.updateTrayStatus('idle');
  }, []);

  // Resume Monitoring
  const resumeMonitoring = useCallback(() => {
    setIsPaused(false);
    setCurrentStatus('good');
    if (window.api) window.api.updateTrayStatus('good');
  }, []);

  // Stop Monitoring (Save Session)
  const stopMonitoring = useCallback(async () => {
    if (!isTracking) return;

    const stats = { ...stateRef.current };
    
    setIsTracking(false);
    setIsPaused(false);
    setCurrentStatus('idle');
    setLatestCheck(null);
    if (window.api) window.api.updateTrayStatus('idle');

    // Save session to SQLite via Electron IPC
    if (window.api && stats.duration > 5) { // Only save sessions longer than 5 seconds
      const now = new Date();
      const pad = (num) => String(num).padStart(2, '0');
      const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      
      const overallResult = stats.goodChecksCount >= stats.poorChecksCount ? 'good' : 'poor';

      const sessionRecord = {
        date: dateStr,
        time: timeStr,
        duration: stats.duration,
        posture_result: overallResult,
        good_checks: stats.goodChecksCount,
        poor_checks: stats.poorChecksCount,
        reminder_count: stats.remindersCount
      };

      const res = await window.api.saveSession(sessionRecord);
      if (res && res.success) {
        console.log('Session saved to database with ID:', res.id);
        if (onSessionSaved) onSessionSaved();
      }
    }
  }, [isTracking, onSessionSaved]);

  // Handle Tray commands (Start, Pause, Resume, Stop)
  useEffect(() => {
    if (!window.api) return;

    const removeListener = window.api.onTrayCommand((command) => {
      console.log(`Received tray command: ${command}`);
      if (command === 'start') {
        startMonitoring();
      } else if (command === 'pause') {
        pauseMonitoring();
      } else if (command === 'stop') {
        stopMonitoring();
      }
    });

    return () => {
      removeListener();
    };
  }, [startMonitoring, pauseMonitoring, stopMonitoring]);

  // Main tick timer (1s interval) managing countdowns, session duration, and wellness reminders
  useEffect(() => {
    if (!isTracking || isPaused) return;

    const interval = setInterval(() => {
      // 1. Increment duration
      stateRef.current.duration += 1;
      setSessionStats(prev => ({
        ...prev,
        duration: stateRef.current.duration
      }));

      // 2. Manage posture check countdown
      setCountdown(prev => {
        if (prev <= 1) {
          // Trigger posture check
          runCheckCycle();
          return settings.monitoringInterval || 30;
        }
        return prev - 1;
      });

      // 3. Manage Wellness reminders (Water, Stand, Stretch, Eye Care)
      const now = Date.now();
      const checkReminder = (type, minutes, title, message) => {
        const toggleObj = settings.reminders || {};
        if (toggleObj[type] === true) {
          const lastTime = stateRef.current.lastWellnessTimes[type] || now;
          const intervalMs = minutes * 60 * 1000;
          
          if (now - lastTime >= intervalMs) {
            triggerNotification(title, message, settings.notificationSound);
            stateRef.current.lastWellnessTimes[type] = now;
            stateRef.current.remindersCount += 1;
            setSessionStats(prev => ({
              ...prev,
              remindersTriggered: stateRef.current.remindersCount
            }));
          }
        }
      };

      // Intervals:
      // Water: 60 min, Stand: 60 min, Stretch: 90 min, EyeCare: 20 min
      checkReminder('water', 60, 'Drink Water Reminder', 'Stay hydrated! Take a sip of water now.');
      checkReminder('stand', 60, 'Stand Up Reminder', 'You have been sitting for a while. Stand up and stretch.');
      checkReminder('stretch', 90, 'Stretch Reminder', 'Time to stretch your neck, back, and shoulders.');
      checkReminder('eyeCare', 20, '20-20-20 Eye Care', 'Look away at something 20 feet away for 20 seconds to rest your eyes.');

    }, 1000);

    return () => clearInterval(interval);
  }, [isTracking, isPaused, settings.monitoringInterval, settings.reminders, settings.notificationSound, runCheckCycle]);

  // Clean stop on component unmount
  useEffect(() => {
    return () => {
      if (stateRef.current.isTracking) {
        // Can't run async DB saves in unmount safely, but let's log
        console.log('Unmounting posture hook, tracking stopped.');
      }
    };
  }, []);

  return {
    isTracking,
    isPaused,
    currentStatus,
    cameraError,
    countdown,
    latestCheck,
    calibratedBaseline,
    sessionStats,
    modelLoading,
    modelError,
    startMonitoring,
    pauseMonitoring,
    resumeMonitoring,
    stopMonitoring,
    calibrate,
    forceCheck: () => runCheckCycle()
  };
}
