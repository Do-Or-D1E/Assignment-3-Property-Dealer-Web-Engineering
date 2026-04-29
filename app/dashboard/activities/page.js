'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

export default function ActivitiesPage() {
  const { user, loading, authFetch } = useAuth();
  const router = useRouter();
  const [activities, setActivities] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push('/auth/login');
    if (user) fetchActivities();
  }, [user, loading, pagination.page]);

  const fetchActivities = async () => {
    try {
      const res = await authFetch(`/api/activities?page=${pagination.page}&limit=30`);
      if (res.ok) {
        const d = await res.json();
        setActivities(d.activities || []);
        setPagination(d.pagination);
      }
    } catch (err) { console.error(err); }
    finally { setFetching(false); }
  };

  if (loading || fetching) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a' }}>
        <div className="animate-spin" style={{ width: '40px', height: '40px', border: '3px solid rgba(59,130,246,0.2)', borderTopColor: '#3b82f6', borderRadius: '50%' }} />
      </div>
    );
  }

  const actionIcons = {
    lead_created: '✨', status_updated: '🔄', assigned: '👤', reassigned: '🔀',
    notes_updated: '📝', priority_changed: '⚡', follow_up_set: '📅', lead_updated: '✏️', lead_deleted: '🗑️',
  };
  const actionColors = {
    lead_created: '#3b82f6', status_updated: '#8b5cf6', assigned: '#10b981', reassigned: '#f59e0b',
    notes_updated: '#06b6d4', priority_changed: '#ef4444', follow_up_set: '#f59e0b', lead_deleted: '#ef4444',
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0f172a' }}>
      <Sidebar />
      <main className="main-content">
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#f1f5f9', marginBottom: '4px' }}>Activity Log</h1>
          <p style={{ color: '#64748b', fontSize: '14px' }}>{pagination.total} total activities recorded</p>
        </div>

        <div className="glass-card">
          {activities.length > 0 ? (
            <div>
              {activities.map((act, i) => (
                <div key={act._id || i} style={{
                  display: 'flex', gap: '16px', padding: '16px', borderBottom: i < activities.length - 1 ? '1px solid rgba(71,85,105,0.2)' : 'none', alignItems: 'flex-start',
                  transition: 'background 0.2s', cursor: act.leadId?._id ? 'pointer' : 'default',
                }} onClick={() => act.leadId?._id && router.push(`/dashboard/leads/${act.leadId._id}`)}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', flexShrink: 0,
                    background: `${actionColors[act.action] || '#64748b'}20`, border: `1px solid ${actionColors[act.action] || '#64748b'}40`,
                  }}>
                    {actionIcons[act.action] || '📌'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '14px', color: '#e2e8f0', fontWeight: '500', marginBottom: '4px' }}>{act.description}</p>
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '12px', color: '#64748b' }}>
                      {act.leadId?.name && <span>Lead: <span style={{ color: '#93c5fd' }}>{act.leadId.name}</span></span>}
                      <span>By: {act.performedBy?.name || 'System'}</span>
                      <span>{new Date(act.createdAt).toLocaleString()}</span>
                    </div>
                    {act.previousValue && act.newValue && act.action !== 'lead_created' && (
                      <div style={{ marginTop: '8px', padding: '8px 12px', background: 'rgba(15,23,42,0.5)', borderRadius: '8px', fontSize: '12px' }}>
                        <span style={{ color: '#fca5a5' }}>{act.previousValue}</span>
                        <span style={{ color: '#64748b', margin: '0 8px' }}>→</span>
                        <span style={{ color: '#6ee7b7' }}>{act.newValue}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '48px' }}>
              <p style={{ fontSize: '40px', marginBottom: '12px' }}>📋</p>
              <p style={{ color: '#94a3b8', fontSize: '15px' }}>No activities recorded yet</p>
            </div>
          )}
        </div>

        {pagination.pages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '24px' }}>
            <button onClick={() => setPagination(p => ({ ...p, page: Math.max(1, p.page - 1) }))} disabled={pagination.page === 1} className="btn-secondary" style={{ padding: '8px 14px', fontSize: '13px' }}>← Prev</button>
            <span style={{ padding: '8px 16px', color: '#94a3b8', fontSize: '14px', display: 'flex', alignItems: 'center' }}>Page {pagination.page} of {pagination.pages}</span>
            <button onClick={() => setPagination(p => ({ ...p, page: Math.min(p.pages, p.page + 1) }))} disabled={pagination.page === pagination.pages} className="btn-secondary" style={{ padding: '8px 14px', fontSize: '13px' }}>Next →</button>
          </div>
        )}
      </main>
    </div>
  );
}
