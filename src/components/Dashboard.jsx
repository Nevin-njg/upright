import React, { useMemo } from 'react';
import { 
  Clock, 
  Award, 
  AlertTriangle, 
  CheckCircle,
  Video,
  Camera,
  Activity,
  Calendar
} from 'lucide-react';

export default function Dashboard({ 
  sessions, 
  isTracking, 
  isPaused,
  currentStatus, 
  latestCheck, 
  calibratedBaseline, 
  sessionStats, 
  calibrate,
  cameraError,
  modelLoading
}) {
  
  // Format duration helper (seconds to HH:MM:SS or MM:SS)
  const formatDuration = (totalSeconds) => {
    if (!totalSeconds) return '0s';
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    
    if (hrs > 0) {
      return `${hrs}h ${mins}m`;
    }
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
  };

  // 1. Calculate General Stat blocks from history
  const stats = useMemo(() => {
    let totalDuration = 0;
    let totalReminders = 0;
    let overallGoodChecks = 0;
    let overallPoorChecks = 0;
    
    sessions.forEach(s => {
      totalDuration += s.duration || 0;
      totalReminders += s.reminder_count || 0;
      overallGoodChecks += s.good_checks || 0;
      overallPoorChecks += s.poor_checks || 0;
    });

    // Add current session stats if tracking
    if (isTracking && !isPaused) {
      totalDuration += sessionStats.duration;
      totalReminders += sessionStats.remindersTriggered;
      overallGoodChecks += sessionStats.goodChecks;
      overallPoorChecks += sessionStats.poorChecks;
    }

    const totalChecks = overallGoodChecks + overallPoorChecks;
    const postureScore = totalChecks === 0 ? null : Math.round((overallGoodChecks / totalChecks) * 100);

    return {
      totalDuration,
      totalSessions: sessions.length + (isTracking ? 1 : 0),
      postureScore,
      totalReminders,
      totalChecks
    };
  }, [sessions, isTracking, isPaused, sessionStats]);

  // 2. Generate Last 7 Days Posture Data for Chart
  const chartData = useMemo(() => {
    const dates = [];
    const now = new Date();
    
    // Get last 7 days date strings
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      dates.push(`${yyyy}-${mm}-${dd}`);
    }

    return dates.map(dateStr => {
      let good = 0;
      let poor = 0;

      // Aggregate DB sessions
      sessions.forEach(s => {
        if (s.date === dateStr) {
          good += s.good_checks;
          poor += s.poor_checks;
        }
      });

      // Aggregate current running session if matching date
      if (isTracking) {
        const todayStr = now.toISOString().split('T')[0];
        if (todayStr === dateStr) {
          good += sessionStats.goodChecks;
          poor += sessionStats.poorChecks;
        }
      }

      const total = good + poor;
      const score = total === 0 ? 0 : Math.round((good / total) * 100);
      
      const dayLabel = new Date(dateStr).toLocaleDateString(undefined, { weekday: 'short' });

      return {
        date: dateStr,
        label: dayLabel,
        score,
        hasData: total > 0
      };
    });
  }, [sessions, isTracking, sessionStats]);

  // Determine posture score badge category
  const getScoreColor = (score) => {
    if (score === null || score === undefined) return 'var(--border-color)';
    if (score >= 80) return 'var(--color-easy)';
    if (score >= 50) return 'var(--color-medium)';
    return 'var(--color-hard)';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* 1. Stat Blocks Grid (LeetCode style cards) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '16px'
      }}>
        {/* Card 1: Daily Posture Score */}
        <div className="lc-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            position: 'relative',
            width: '60px',
            height: '60px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {/* SVG Circular Progress Bar */}
            <svg width="60" height="60" style={{ transform: 'rotate(-90deg)' }}>
              <circle
                cx="30"
                cy="30"
                r="25"
                fill="transparent"
                stroke="var(--border-color)"
                strokeWidth="4"
              />
              {stats.postureScore !== null && (
                <circle
                  cx="30"
                  cy="30"
                  r="25"
                  fill="transparent"
                  stroke={getScoreColor(stats.postureScore)}
                  strokeWidth="4"
                  strokeDasharray={157}
                  strokeDashoffset={157 - (157 * stats.postureScore) / 100}
                  style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                />
              )}
            </svg>
            <span className="mono" style={{
              position: 'absolute',
              fontSize: '14px',
              fontWeight: '600',
              color: 'var(--text-primary)'
            }}>
              {stats.postureScore !== null ? `${stats.postureScore}%` : '—'}
            </span>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Overall Score</div>
            <div style={{ fontSize: '20px', fontWeight: '700', marginTop: '2px' }}>
              {stats.postureScore === null 
                ? 'No Checks' 
                : stats.postureScore >= 80 
                  ? 'Good Form' 
                  : stats.postureScore >= 50 
                    ? 'Needs Attention' 
                    : 'Poor Form'}
            </div>
          </div>
        </div>

        {/* Card 2: Total Monitored Time */}
        <div className="lc-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '8px',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-info)'
          }}>
            <Clock size={20} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Total Time</div>
            <div className="mono" style={{ fontSize: '20px', fontWeight: '700', marginTop: '2px' }}>
              {formatDuration(stats.totalDuration)}
            </div>
          </div>
        </div>

        {/* Card 3: Sessions */}
        <div className="lc-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '8px',
            backgroundColor: 'rgba(0, 184, 163, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-easy)'
          }}>
            <Award size={20} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Total Sessions</div>
            <div className="mono" style={{ fontSize: '20px', fontWeight: '700', marginTop: '2px' }}>
              {stats.totalSessions}
            </div>
          </div>
        </div>

        {/* Card 4: Reminders */}
        <div className="lc-card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '8px',
            backgroundColor: 'rgba(239, 71, 67, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-hard)'
          }}>
            <AlertTriangle size={20} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Reminders Sent</div>
            <div className="mono" style={{ fontSize: '20px', fontWeight: '700', marginTop: '2px' }}>
              {stats.totalReminders}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main content split layout */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        gap: '20px'
      }}>
        
        {/* Left Side: Live Check & Calibration */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Section: Live Posture Feedback */}
          <div className="lc-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity size={18} style={{ color: 'var(--color-easy)' }} />
              <h3 style={{ fontSize: '16px' }}>Live Posture Diagnostics</h3>
            </div>

            {isTracking ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {latestCheck ? (
                  latestCheck.status === 'unknown' ? (
                    <div style={{
                      backgroundColor: 'rgba(255, 161, 22, 0.1)',
                      border: '1px solid rgba(255, 161, 22, 0.2)',
                      padding: '12px',
                      borderRadius: '6px',
                      fontSize: '13px',
                      color: 'var(--color-medium)'
                    }}>
                      {latestCheck.reason}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Last Check Time:</span>
                        <span className="mono" style={{ fontSize: '13px', fontWeight: '500' }}>{latestCheck.time}</span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Form Rating:</span>
                        <span className={`badge badge-${latestCheck.status === 'good' ? 'easy' : 'hard'}`}>
                          {latestCheck.status === 'good' ? 'Good Posture' : 'Poor Posture'}
                        </span>
                      </div>

                      {latestCheck.alerts && latestCheck.alerts.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Issues Detected:</span>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {latestCheck.alerts.map((a, i) => (
                              <span key={i} className="badge badge-hard" style={{ fontSize: '10px' }}>
                                {a}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Monospace angle ratios */}
                      <div style={{
                        marginTop: '8px',
                        backgroundColor: 'var(--bg-hover)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '6px',
                        padding: '10px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        fontSize: '11px'
                      }} className="mono">
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Neck-Shoulder Ratio:</span>
                          <span style={{ color: 'var(--text-primary)' }}>
                            {latestCheck.neckRatio ? latestCheck.neckRatio.toFixed(3) : 'N/A'}
                            <span style={{ color: 'var(--text-muted)', marginLeft: '6px' }}>
                              (base: {calibratedBaseline ? calibratedBaseline.neckRatio.toFixed(3) : '0.380'})
                            </span>
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Shoulder Alignment slant:</span>
                          <span style={{ color: 'var(--text-primary)' }}>
                            {latestCheck.shoulderSlant ? latestCheck.shoulderSlant.toFixed(3) : 'N/A'}
                            <span style={{ color: 'var(--text-muted)', marginLeft: '6px' }}>
                              (base: {calibratedBaseline ? calibratedBaseline.shoulderSlant.toFixed(3) : '0.050'})
                            </span>
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Head Tilt slant:</span>
                          <span style={{ color: 'var(--text-primary)' }}>
                            {latestCheck.headSlant ? latestCheck.headSlant.toFixed(3) : 'N/A'}
                            <span style={{ color: 'var(--text-muted)', marginLeft: '6px' }}>
                              (base: {calibratedBaseline ? calibratedBaseline.headSlant.toFixed(3) : '0.050'})
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                ) : (
                  <div style={{
                    textAlign: 'center',
                    padding: '24px 0',
                    color: 'var(--text-secondary)',
                    fontSize: '13px'
                  }}>
                    <div className="animate-pulse">Waiting for the next posture check interval...</div>
                  </div>
                )}
              </div>
            ) : (
              <div style={{
                textAlign: 'center',
                padding: '24px 0',
                color: 'var(--text-secondary)',
                fontSize: '13px',
                border: '1px dashed var(--border-color)',
                borderRadius: '6px'
              }}>
                Start monitoring in the sidebar to view live posture diagnostics.
              </div>
            )}
          </div>

          {/* Section: Calibration Panel */}
          <div className="lc-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Camera size={18} style={{ color: 'var(--color-medium)' }} />
              <h3 style={{ fontSize: '16px' }}>Posture Calibration</h3>
            </div>
            
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
              Calibrate baseline posture so the assistant learns your camera angle, height, and ideal sitting form.
            </p>

            <div style={{
              backgroundColor: 'var(--bg-hover)',
              padding: '12px',
              borderRadius: '6px',
              border: '1px solid var(--border-color)',
              fontSize: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}>
              <div style={{ fontWeight: '500', color: 'var(--text-primary)' }}>Instructions:</div>
              <ol style={{ paddingLeft: '16px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <li>Sit upright in your normal working posture.</li>
                <li>Ensure your face and shoulders are fully visible.</li>
                <li>Click the Calibrate button and hold still for 1 second.</li>
              </ol>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
              <button
                onClick={calibrate}
                disabled={modelLoading || currentStatus === 'calibrating'}
                className="lc-btn lc-btn-secondary"
                style={{ gap: '8px' }}
              >
                <Camera size={16} />
                {currentStatus === 'calibrating' ? 'Calibrating...' : 'Calibrate Form'}
              </button>
              
              <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                {calibratedBaseline ? (
                  `Last: ${new Date(calibratedBaseline.timestamp).toLocaleTimeString()}`
                ) : (
                  'Not calibrated'
                )}
              </span>
            </div>

            {cameraError && (
              <div style={{
                color: 'var(--color-hard)',
                fontSize: '12px',
                backgroundColor: 'rgba(239, 71, 67, 0.1)',
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid rgba(239, 71, 67, 0.2)'
              }}>
                {cameraError}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Weekly Trend Chart */}
        <div className="lc-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={18} style={{ color: 'var(--color-easy)' }} />
            <h3 style={{ fontSize: '16px' }}>Weekly Posture Score Trend</h3>
          </div>

          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
            Daily posture score (percentage of checks classified as good form) for the last 7 days.
          </p>

          {/* Custom SVG Bar Chart */}
          <div style={{
            position: 'relative',
            height: '240px',
            width: '100%',
            marginTop: '12px',
            backgroundColor: 'rgba(255,255,255,0.01)',
            border: '1px solid var(--border-color)',
            borderRadius: '8px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            {/* Draw Graph */}
            <svg viewBox="0 0 450 180" style={{ width: '100%', height: '100%' }}>
              {/* Grid Lines */}
              <line x1="40" y1="20" x2="430" y2="20" stroke="var(--border-color)" strokeWidth="0.5" strokeDasharray="3" />
              <line x1="40" y1="50" x2="430" y2="50" stroke="var(--border-color)" strokeWidth="0.5" strokeDasharray="3" />
              <line x1="40" y1="80" x2="430" y2="80" stroke="var(--border-color)" strokeWidth="0.5" strokeDasharray="3" />
              <line x1="40" y1="110" x2="430" y2="110" stroke="var(--border-color)" strokeWidth="0.5" strokeDasharray="3" />
              <line x1="40" y1="140" x2="430" y2="140" stroke="var(--border-color)" strokeWidth="0.5" />

              {/* Y Axis Labels */}
              <text x="30" y="24" fill="var(--text-secondary)" fontSize="10" textAnchor="end" className="mono">100%</text>
              <text x="30" y="84" fill="var(--text-secondary)" fontSize="10" textAnchor="end" className="mono">50%</text>
              <text x="30" y="144" fill="var(--text-secondary)" fontSize="10" textAnchor="end" className="mono">0%</text>

              {/* Bars */}
              {chartData.map((data, index) => {
                const barWidth = 32;
                const gap = 20;
                const startX = 55 + index * (barWidth + gap);
                const graphHeight = 120; // y: 20 to 140
                
                // Calculate height relative to score (0 to 100)
                const barHeight = data.hasData ? (data.score / 100) * graphHeight : 0;
                const barY = 140 - barHeight;

                // Colors
                let fillColor = 'var(--border-color)'; // Default empty
                if (data.hasData) {
                  if (data.score >= 80) fillColor = 'var(--color-easy)';
                  else if (data.score >= 50) fillColor = 'var(--color-medium)';
                  else fillColor = 'var(--color-hard)';
                }

                return (
                  <g key={data.date}>
                    {/* Background track */}
                    <rect
                      x={startX}
                      y="20"
                      width={barWidth}
                      height={graphHeight}
                      fill="rgba(255,255,255,0.02)"
                      rx="3"
                    />

                    {/* Active Bar */}
                    {data.hasData && (
                      <rect
                        x={startX}
                        y={barY}
                        width={barWidth}
                        height={barHeight}
                        fill={fillColor}
                        rx="3"
                        style={{ transformOrigin: `${startX}px 140px`, transition: 'height 0.3s ease, y 0.3s ease' }}
                      />
                    )}

                    {/* Text score label on top of bar */}
                    {data.hasData && (
                      <text
                        x={startX + barWidth / 2}
                        y={barY - 6}
                        fill="var(--text-primary)"
                        fontSize="9"
                        fontWeight="600"
                        textAnchor="middle"
                        className="mono"
                      >
                        {data.score}%
                      </text>
                    )}

                    {/* X Axis Day Label */}
                    <text
                      x={startX + barWidth / 2}
                      y="156"
                      fill="var(--text-secondary)"
                      fontSize="10"
                      textAnchor="middle"
                    >
                      {data.label}
                    </text>
                  </g>
                );
              })}
            </svg>
            
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '16px',
              fontSize: '11px',
              color: 'var(--text-secondary)',
              marginTop: '4px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--color-easy)' }} />
                <span>Good (≥80%)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--color-medium)' }} />
                <span>Warning (50-79%)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--color-hard)' }} />
                <span>Poor (&lt;50%)</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
