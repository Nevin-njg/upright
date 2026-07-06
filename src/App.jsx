import React, { useState, useEffect } from 'react';
import { Sun, Moon, Shield } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Sessions from './components/Sessions';
import Settings from './components/Settings';
import PrivacyInfo from './components/PrivacyInfo';
import { usePosture } from './hooks/usePosture';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [theme, setTheme] = useState('dark');
  const [settings, setSettings] = useState({
    monitoringInterval: 30,
    notificationFrequency: 5,
    notificationSound: true,
    launchOnStartup: false,
    backgroundMonitoring: true,
    theme: 'dark',
    sensitivity: 50,
    sustainedThreshold: 3,
    reminders: {
      water: false,
      stand: false,
      stretch: false,
      eyeCare: false
    }
  });
  const [sessions, setSessions] = useState([]);

  // Load database entries (settings and session history) on startup
  const loadData = async () => {
    if (window.api) {
      try {
        const fetchedSettings = await window.api.getSettings();
        if (fetchedSettings && Object.keys(fetchedSettings).length > 0) {
          setSettings(fetchedSettings);
          if (fetchedSettings.theme) {
            setTheme(fetchedSettings.theme);
          }
        }
        
        const fetchedSessions = await window.api.getSessions();
        if (fetchedSessions) {
          setSessions(fetchedSessions);
        }
      } catch (err) {
        console.error('Failed to load sqlite data:', err);
      }
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Sync theme changes with the document element class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light');
    } else {
      root.classList.remove('light');
    }
  }, [theme]);

  // Handle setting updates
  const handleSettingChange = async (key, value) => {
    // Update local state
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));

    // Save to SQLite
    if (window.api) {
      try {
        await window.api.saveSetting(key, value);
      } catch (err) {
        console.error(`Failed to save setting ${key}:`, err);
      }
    }
  };

  // Toggle Theme
  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    handleSettingChange('theme', nextTheme);
  };

  // Delete session handler
  const handleDeleteSession = async (id) => {
    if (window.api) {
      try {
        const res = await window.api.deleteSession(id);
        if (res && res.success) {
          loadData(); // Reload sessions list
        }
      } catch (err) {
        console.error('Failed to delete session:', err);
      }
    }
  };

  // Connect posture tracking hook
  const {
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
    forceCheck
  } = usePosture(settings, setSettings, loadData);

  // Helper for topbar status indicator
  const getStatusText = () => {
    if (!isTracking) return 'System Inactive';
    if (isPaused) return 'System Paused';
    switch (currentStatus) {
      case 'good': return 'Monitoring — Good posture';
      case 'poor': return 'Monitoring — Slouching detected!';
      case 'calibrating': return 'Calibrating...';
      case 'loading_cam': return 'Analyzing posture...';
      default: return 'Active';
    }
  };

  const getStatusColor = () => {
    if (!isTracking) return 'var(--text-muted)';
    if (isPaused) return 'var(--color-medium)';
    switch (currentStatus) {
      case 'good': return 'var(--color-easy)';
      case 'poor': return 'var(--color-hard)';
      case 'calibrating': return 'var(--color-medium)';
      case 'loading_cam': return 'var(--color-info)';
      default: return 'var(--text-muted)';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      
      {/* Top Navigation Bar (LeetCode Style) */}
      <header style={{
        height: '56px',
        backgroundColor: 'var(--bg-sidebar)',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        zIndex: 10
      }}>
        {/* Brand Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '28px',
            height: '28px',
            borderRadius: '6px',
            backgroundColor: 'var(--color-medium)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#1a1a1a',
            fontWeight: '800',
            fontSize: '15px'
          }}>
            U
          </div>
          <span style={{ fontSize: '18px', fontWeight: '600', letterSpacing: '-0.3px' }}>Upright</span>
          <span style={{
            fontSize: '10px',
            padding: '2px 6px',
            borderRadius: '4px',
            backgroundColor: 'rgba(255,255,255,0.06)',
            color: 'var(--text-secondary)',
            fontWeight: '500',
            marginLeft: '4px'
          }}>v1.0 Local</span>
        </div>

        {/* Center Live Monitoring Status Badge */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: 'var(--bg-main)',
          padding: '6px 14px',
          borderRadius: '20px',
          border: '1px solid var(--border-color)',
          fontSize: '12px'
        }}>
          <span style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            backgroundColor: getStatusColor(),
            display: 'inline-block',
            boxShadow: isTracking && !isPaused ? `0 0 6px ${getStatusColor()}` : 'none'
          }} />
          <span style={{ fontWeight: '500', color: 'var(--text-primary)' }}>{getStatusText()}</span>
        </div>

        {/* Right Controls (Theme Toggle) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            onClick={toggleTheme}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-secondary)',
              transition: 'all 0.15s ease',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-main)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = 'var(--text-primary)';
              e.currentTarget.style.borderColor = 'var(--border-color-hover)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'var(--text-secondary)';
              e.currentTarget.style.borderColor = 'var(--border-color)';
            }}
            title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      {/* Main Content Layout Container */}
      <div className="lc-container">
        
        {/* Sidebar Nav & Controls */}
        <Sidebar 
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isTracking={isTracking}
          isPaused={isPaused}
          startMonitoring={startMonitoring}
          pauseMonitoring={pauseMonitoring}
          resumeMonitoring={resumeMonitoring}
          stopMonitoring={stopMonitoring}
          currentStatus={currentStatus}
          countdown={countdown}
        />

        {/* Dynamic Panels Page Content */}
        <main className="lc-content">
          {modelError && (
            <div style={{
              backgroundColor: 'rgba(239, 71, 67, 0.1)',
              border: '1px solid rgba(239, 71, 67, 0.2)',
              borderRadius: '8px',
              padding: '14px 20px',
              fontSize: '14px',
              color: 'var(--color-hard)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px'
            }}>
              <span>⚠️</span>
              <div>{modelError}</div>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <Dashboard 
              sessions={sessions}
              isTracking={isTracking}
              isPaused={isPaused}
              currentStatus={currentStatus}
              latestCheck={latestCheck}
              calibratedBaseline={calibratedBaseline}
              sessionStats={sessionStats}
              calibrate={calibrate}
              cameraError={cameraError}
              modelLoading={modelLoading}
            />
          )}

          {activeTab === 'sessions' && (
            <Sessions 
              sessions={sessions}
              deleteSession={handleDeleteSession}
            />
          )}

          {activeTab === 'settings' && (
            <Settings 
              settings={settings}
              onSettingChange={handleSettingChange}
            />
          )}

          {activeTab === 'privacy' && (
            <PrivacyInfo />
          )}
        </main>
      </div>

    </div>
  );
}
