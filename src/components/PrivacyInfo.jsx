import React from 'react';
import { Shield, EyeOff, ServerCrash, Database, Network } from 'lucide-react';

export default function PrivacyInfo() {
  const guarantees = [
    {
      icon: EyeOff,
      title: "In-Memory Image Analysis",
      description: "When a posture check triggers, the camera turns on briefly, takes a single frame in memory, and turns off immediately. The image buffer remains exclusively in temporary RAM for classification and is instantly deleted. The frame never touches disk and is never transmitted over any IPC channel."
    },
    {
      icon: ServerCrash,
      title: "Local Offline Inference",
      description: "MediaPipe computer vision runs fully in-process inside your local browser shell. There are no cloud APIs, external models, or server-side telemetry. The app is self-sufficient."
    },
    {
      icon: Database,
      title: "Strict Database Schema",
      description: "SQLite logs only metadata: date, time, duration, and classified results (Good/Poor). We never store raw webcam coordinates, audio/video data, or face vectors. Your biometrics remain your own."
    },
    {
      icon: Network,
      title: "Zero Network Permissions",
      description: "The Electron wrapper intercepts and blocks all outbound HTTP/WebSocket requests. Network sockets are locked down, guaranteeing zero data leakage."
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Shield size={22} style={{ color: 'var(--color-easy)' }} /> Privacy & Architecture Guarantees
        </h2>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Upright is designed to protect your privacy and ensure your data never leaves your computer.
        </p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '16px'
      }}>
        {guarantees.map((g, i) => {
          const Icon = g.icon;
          return (
            <div key={i} className="lc-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '6px',
                backgroundColor: 'rgba(0, 184, 163, 0.1)',
                color: 'var(--color-easy)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Icon size={18} />
              </div>
              <h4 style={{ fontSize: '15px', fontWeight: '600' }}>{g.title}</h4>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                {g.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Architecture flow block */}
      <div className="lc-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '8px' }}>
        <h3 style={{ fontSize: '16px' }}>Data Pipeline Architecture</h3>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
          The diagram below visualizes the isolated in-memory lifecycle of camera frames and classification parameters.
        </p>

        {/* Clean ASCII Flow diagram */}
        <pre className="mono" style={{
          backgroundColor: 'var(--bg-hover)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '16px',
          fontSize: '11px',
          overflowX: 'auto',
          lineHeight: '1.4',
          color: 'var(--text-primary)'
        }}>{`
 [Webcam Hardware]
       │  (1. single frame trigger)
       ▼
 [Offscreen Canvas (RAM)] ──► [MediaPipe Pose WASM Engine (RAM)] ──► [Posture Classifier (RAM)]
       │                                                                  │
       │ (2. immediate teardown/clear)                                    │ (3. extract result)
       ▼                                                                  ▼
 [Memory Garbage Collected]                                      [Classified Result (Good/Poor)]
                                                                          │
                                                      ┌───────────────────┴───────────────────┐
                                                      ▼ (SQLite IPC)                          ▼ (Notification IPC)
                                             [Local SQLite Database]                  [Native OS Notifications]
        `}</pre>
      </div>

    </div>
  );
}
