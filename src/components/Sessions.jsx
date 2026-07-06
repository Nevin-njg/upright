import React, { useState, useMemo } from 'react';
import { Trash2, ArrowUpDown, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';

export default function Sessions({ sessions, deleteSession }) {
  const [sortField, setSortField] = useState('id'); // 'date', 'duration', 'posture_result', 'reminder_count'
  const [sortAsc, setSortAsc] = useState(false); // Default descending (newest first)

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const formatDuration = (totalSeconds) => {
    if (!totalSeconds) return '0s';
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    
    if (hrs > 0) {
      return `${hrs}h ${mins}m ${secs}s`;
    }
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
  };

  // Sort sessions in JS based on state
  const sortedSessions = useMemo(() => {
    const list = [...sessions];
    list.sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];

      // Parse string values for date/time comparison
      if (sortField === 'date') {
        valA = new Date(`${a.date}T${a.time}`).getTime();
        valB = new Date(`${b.date}T${b.time}`).getTime();
      }

      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
    return list;
  }, [sessions, sortField, sortAsc]);

  const SortIndicator = ({ field }) => {
    if (sortField !== field) {
      return <ArrowUpDown size={12} style={{ marginLeft: '6px', color: 'var(--text-muted)' }} />;
    }
    return sortAsc ? 
      <ChevronUp size={12} style={{ marginLeft: '6px', color: 'var(--color-medium)' }} /> : 
      <ChevronDown size={12} style={{ marginLeft: '6px', color: 'var(--color-medium)' }} />;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: '600' }}>Session History</h2>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Review and audit past posture sessions. Delete records to clear database.
        </p>
      </div>

      <div className="lc-table-container">
        {sortedSessions.length > 0 ? (
          <table className="lc-table">
            <thead>
              <tr>
                <th style={{ cursor: 'pointer' }} onClick={() => handleSort('date')}>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    Date & Time <SortIndicator field="date" />
                  </div>
                </th>
                <th style={{ cursor: 'pointer' }} onClick={() => handleSort('duration')}>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    Duration <SortIndicator field="duration" />
                  </div>
                </th>
                <th style={{ cursor: 'pointer' }} onClick={() => handleSort('posture_result')}>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    Overall Result <SortIndicator field="posture_result" />
                  </div>
                </th>
                <th>Checks (Good / Poor)</th>
                <th style={{ cursor: 'pointer', textAlign: 'center' }} onClick={() => handleSort('reminder_count')}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    Reminders <SortIndicator field="reminder_count" />
                  </div>
                </th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sortedSessions.map((session) => (
                <tr key={session.id}>
                  <td className="mono" style={{ fontSize: '13px' }}>
                    {session.date} <span style={{ color: 'var(--text-secondary)', marginLeft: '6px' }}>{session.time}</span>
                  </td>
                  <td className="mono" style={{ fontSize: '13px' }}>
                    {formatDuration(session.duration)}
                  </td>
                  <td>
                    <span className={`badge badge-${session.posture_result === 'good' ? 'easy' : 'hard'}`}>
                      {session.posture_result === 'good' ? 'Good Posture' : 'Poor Posture'}
                    </span>
                  </td>
                  <td className="mono" style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    <span style={{ color: 'var(--color-easy)', fontWeight: '500' }}>{session.good_checks}</span>
                    <span style={{ margin: '0 4px' }}>/</span>
                    <span style={{ color: 'var(--color-hard)', fontWeight: '500' }}>{session.poor_checks}</span>
                  </td>
                  <td className="mono" style={{ fontSize: '13px', textAlign: 'center', fontWeight: '600' }}>
                    {session.reminder_count > 0 ? (
                      <span style={{ color: 'var(--color-medium)' }}>{session.reminder_count}</span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>0</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      onClick={() => {
                        if (confirm('Are you sure you want to delete this session record?')) {
                          deleteSession(session.id);
                        }
                      }}
                      style={{
                        color: 'var(--text-muted)',
                        padding: '4px',
                        borderRadius: '4px',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = 'var(--color-hard)';
                        e.currentTarget.style.backgroundColor = 'rgba(239, 71, 67, 0.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = 'var(--text-muted)';
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                      title="Delete Session Record"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            padding: '48px 24px',
            color: 'var(--text-secondary)'
          }}>
            <AlertCircle size={32} style={{ color: 'var(--text-muted)' }} />
            <div style={{ fontSize: '14px', fontWeight: '500' }}>No Sessions Logged Yet</div>
            <div style={{ fontSize: '12px', textAlign: 'center', maxWidth: '300px', lineHeight: '1.4' }}>
              Start monitoring posture in the sidebar controls to create records and aggregate weekly trend metrics.
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
