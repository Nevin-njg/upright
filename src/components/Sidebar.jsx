import React from 'react';
import { 
  LayoutDashboard, 
  History, 
  Settings as SettingsIcon, 
  ShieldCheck, 
  Play, 
  Pause, 
  Square,
  Activity
} from 'lucide-react';

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  isTracking, 
  isPaused, 
  startMonitoring, 
  pauseMonitoring, 
  resumeMonitoring, 
  stopMonitoring,
  currentStatus,
  countdown
}) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'sessions', label: 'Sessions', icon: History },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
    { id: 'privacy', label: 'Privacy Guarantees', icon: ShieldCheck },
  ];

  const getStatusColor = () => {
    switch (currentStatus) {
      case 'good': return 'var(--color-easy)';
      case 'poor': return 'var(--color-hard)';
      case 'calibrating': return 'var(--color-medium)';
      case 'loading_cam': return 'var(--color-info)';
      default: return 'var(--text-muted)';
    }
  };

  const getStatusText = () => {
    switch (currentStatus) {
      case 'good': return 'Good Posture';
      case 'poor': return 'Poor Posture';
      case 'calibrating': return 'Calibrating...';
      case 'loading_cam': return 'Warming Camera...';
      default: return 'Monitoring Idle';
    }
  };

  return (
    <aside className="lc-sidebar">
      <div>
        {/* Navigation Menu */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '0 12px' }}>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 16px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: isActive ? '600' : '400',
                  color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                  backgroundColor: isActive ? 'var(--bg-hover)' : 'transparent',
                  textAlign: 'left',
                  width: '100%',
                  transition: 'all 0.15s ease',
                  border: isActive ? '1px solid var(--border-color)' : '1px solid transparent',
                }}
                className={!isActive ? 'sidebar-item-hover' : ''}
              >
                <Icon size={18} style={{ color: isActive ? 'var(--color-medium)' : 'var(--text-secondary)' }} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Persistent Monitoring Controls */}
      <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '12px',
          backgroundColor: 'var(--bg-panel)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: getStatusColor(),
              display: 'inline-block',
              boxShadow: isTracking && !isPaused ? `0 0 8px ${getStatusColor()}` : 'none'
            }} className={isTracking && !isPaused && currentStatus === 'loading_cam' ? 'animate-pulse' : ''} />
            <span style={{ fontSize: '12px', fontWeight: '500', color: 'var(--text-primary)' }}>
              {getStatusText()}
            </span>
          </div>

          {isTracking && !isPaused && (
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between' }}>
              <span>Next Check:</span>
              <span className="mono" style={{ color: 'var(--color-medium)', fontWeight: '600' }}>{countdown}s</span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {!isTracking ? (
            <button
              onClick={startMonitoring}
              className="lc-btn lc-btn-primary"
              style={{ width: '100%', height: '38px' }}
            >
              <Play size={16} fill="white" />
              Start Monitoring
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
              {isPaused ? (
                <button
                  onClick={resumeMonitoring}
                  className="lc-btn lc-btn-primary"
                  style={{ width: '100%', height: '38px' }}
                >
                  <Play size={16} fill="white" />
                  Resume
                </button>
              ) : (
                <button
                  onClick={pauseMonitoring}
                  className="lc-btn lc-btn-secondary"
                  style={{ width: '100%', height: '38px' }}
                >
                  <Pause size={16} />
                  Pause
                </button>
              )}
              <button
                onClick={stopMonitoring}
                className="lc-btn lc-btn-danger"
                style={{ width: '100%', height: '38px' }}
              >
                <Square size={14} fill="white" />
                Stop & Save
              </button>
            </div>
          )}
        </div>
      </div>
      
      {/* Inline styles for hover */}
      <style>{`
        .sidebar-item-hover:hover {
          background-color: var(--bg-hover) !important;
          color: var(--text-primary) !important;
        }
      `}</style>
    </aside>
  );
}
