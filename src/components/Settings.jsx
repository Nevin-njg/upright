import React from 'react';
import { 
  Sliders, 
  Bell, 
  Volume2, 
  Power, 
  Sparkles, 
  Glasses, 
  Coffee, 
  Footprints, 
  Activity, 
  Palette 
} from 'lucide-react';

export default function Settings({ settings, onSettingChange }) {
  
  const handleReminderToggle = (type) => {
    const currentReminders = settings.reminders || {};
    const newReminders = {
      ...currentReminders,
      [type]: !currentReminders[type]
    };
    onSettingChange('reminders', newReminders);
  };

  const currentReminders = settings.reminders || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: '600' }}>Application Settings</h2>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Configure the posture analysis engine, notifications, and active wellness reminders.
        </p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        gap: '20px'
      }}>
        
        {/* Panel 1: Posture Engine Settings */}
        <div className="lc-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sliders size={18} style={{ color: 'var(--color-medium)' }} />
            <h3 style={{ fontSize: '16px' }}>Posture Engine</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Setting: Monitoring Interval */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span style={{ fontWeight: '500' }}>Check Interval</span>
                <span className="mono" style={{ color: 'var(--color-easy)', fontWeight: '600' }}>
                  {settings.monitoringInterval || 30}s
                </span>
              </div>
              <input
                type="range"
                min="10"
                max="120"
                step="5"
                value={settings.monitoringInterval || 30}
                onChange={(e) => onSettingChange('monitoringInterval', Number(e.target.value))}
                style={{ width: '100%', cursor: 'pointer', accentColor: 'var(--color-easy)' }}
              />
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                How often the camera takes a single, private frame to check your form.
              </span>
            </div>

            {/* Setting: Posture Sensitivity */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span style={{ fontWeight: '500' }}>Detection Sensitivity</span>
                <span className="mono" style={{ color: 'var(--color-medium)', fontWeight: '600' }}>
                  {settings.sensitivity || 50}%
                </span>
              </div>
              <input
                type="range"
                min="10"
                max="90"
                step="5"
                value={settings.sensitivity || 50}
                onChange={(e) => onSettingChange('sensitivity', Number(e.target.value))}
                style={{ width: '100%', cursor: 'pointer', accentColor: 'var(--color-easy)' }}
              />
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                Higher values mean stricter alignment checks and quicker slouch alerts.
              </span>
            </div>

            {/* Setting: Sustained Bad Posture Threshold */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span style={{ fontWeight: '500' }}>Sustained Error Threshold</span>
                <span className="mono" style={{ color: 'var(--color-hard)', fontWeight: '600' }}>
                  {settings.sustainedThreshold || 3} checks
                </span>
              </div>
              <input
                type="range"
                min="2"
                max="10"
                step="1"
                value={settings.sustainedThreshold || 3}
                onChange={(e) => onSettingChange('sustainedThreshold', Number(e.target.value))}
                style={{ width: '100%', cursor: 'pointer', accentColor: 'var(--color-easy)' }}
              />
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                Number of consecutive poor posture frames required to trigger notification. Prevents false alarms.
              </span>
            </div>
          </div>
        </div>

        {/* Panel 2: App & Notification Preferences */}
        <div className="lc-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Bell size={18} style={{ color: 'var(--color-info)' }} />
            <h3 style={{ fontSize: '16px' }}>App & Alert Preferences</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Setting: Notification Cooldown */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span style={{ fontWeight: '500' }}>Notification Frequency Cooldown</span>
                <span className="mono" style={{ color: 'var(--color-info)', fontWeight: '600' }}>
                  {settings.notificationFrequency || 5}m
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="30"
                step="1"
                value={settings.notificationFrequency || 5}
                onChange={(e) => onSettingChange('notificationFrequency', Number(e.target.value))}
                style={{ width: '100%', cursor: 'pointer', accentColor: 'var(--color-easy)' }}
              />
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                Minimum time between consecutive posture notifications. Avoids spamming.
              </span>
            </div>

            {/* Toggle 1: Notification Sound */}
            <div className="lc-toggle-container">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={{ fontSize: '13px', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Volume2 size={16} /> Notification Sound
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Play a chime with alerts.</span>
              </div>
              <label className="lc-switch">
                <input
                  type="checkbox"
                  checked={settings.notificationSound !== false}
                  onChange={() => onSettingChange('notificationSound', settings.notificationSound === false)}
                />
                <span className="lc-slider"></span>
              </label>
            </div>

            {/* Toggle 2: Launch on Startup */}
            <div className="lc-toggle-container">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={{ fontSize: '13px', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Power size={16} /> Launch on Startup
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Open Upright automatically.</span>
              </div>
              <label className="lc-switch">
                <input
                  type="checkbox"
                  checked={settings.launchOnStartup === true}
                  onChange={() => {
                    const nextVal = settings.launchOnStartup !== true;
                    onSettingChange('launchOnStartup', nextVal);
                    if (window.api) window.api.toggleStartup(nextVal);
                  }}
                />
                <span className="lc-slider"></span>
              </label>
            </div>

            {/* Toggle 3: Run in Background */}
            <div className="lc-toggle-container">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={{ fontSize: '13px', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={16} /> Close to System Tray
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Minimize to tray instead of quitting.</span>
              </div>
              <label className="lc-switch">
                <input
                  type="checkbox"
                  checked={settings.backgroundMonitoring !== false}
                  onChange={() => onSettingChange('backgroundMonitoring', settings.backgroundMonitoring === false)}
                />
                <span className="lc-slider"></span>
              </label>
            </div>
          </div>
        </div>

        {/* Panel 3: Optional Wellness Reminders */}
        <div className="lc-card" style={{ gridColumn: 'span 1', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={18} style={{ color: 'var(--color-easy)' }} />
            <h3 style={{ fontSize: '16px' }}>Wellness Reminders</h3>
          </div>
          
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
            Configure independent periodic desktop reminders that run while posture tracking is active.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {/* Reminder: Water */}
            <div className="lc-toggle-container" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <div style={{ color: 'var(--color-info)' }}><Coffee size={20} /></div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <span style={{ fontSize: '13px', fontWeight: '500' }}>Hydration Reminder</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Every 60 minutes</span>
                </div>
              </div>
              <label className="lc-switch">
                <input
                  type="checkbox"
                  checked={currentReminders.water === true}
                  onChange={() => handleReminderToggle('water')}
                />
                <span className="lc-slider"></span>
              </label>
            </div>

            {/* Reminder: Stand Up */}
            <div className="lc-toggle-container" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <div style={{ color: 'var(--color-medium)' }}><Footprints size={20} /></div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <span style={{ fontSize: '13px', fontWeight: '500' }}>Stand Up / Move</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Every 60 minutes</span>
                </div>
              </div>
              <label className="lc-switch">
                <input
                  type="checkbox"
                  checked={currentReminders.stand === true}
                  onChange={() => handleReminderToggle('stand')}
                />
                <span className="lc-slider"></span>
              </label>
            </div>

            {/* Reminder: Stretch */}
            <div className="lc-toggle-container" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <div style={{ color: 'var(--color-easy)' }}><Activity size={20} /></div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <span style={{ fontSize: '13px', fontWeight: '500' }}>Desk Stretch Break</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Every 90 minutes</span>
                </div>
              </div>
              <label className="lc-switch">
                <input
                  type="checkbox"
                  checked={currentReminders.stretch === true}
                  onChange={() => handleReminderToggle('stretch')}
                />
                <span className="lc-slider"></span>
              </label>
            </div>

            {/* Reminder: Eye Care */}
            <div className="lc-toggle-container">
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <div style={{ color: 'var(--color-easy)' }}><Glasses size={20} /></div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <span style={{ fontSize: '13px', fontWeight: '500' }}>20-20-20 Eye Rest</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Every 20 minutes</span>
                </div>
              </div>
              <label className="lc-switch">
                <input
                  type="checkbox"
                  checked={currentReminders.eyeCare === true}
                  onChange={() => handleReminderToggle('eyeCare')}
                />
                <span className="lc-slider"></span>
              </label>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
