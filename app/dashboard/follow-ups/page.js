'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

export default function FollowUpsPage() {
  const { user, loading, authFetch } = useAuth();
  const router = useRouter();
  const [followups, setFollowups] = useState([]);
  const [staleLeads, setStaleLeads] = useState([]);
  const [filter, setFilter] = useState('all');
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push('/auth/login');
    if (user) fetchFollowups();
  }, [user, loading, filter]);

  const fetchFollowups = async () => {
    try {
      const params = filter !== 'all' ? `?filter=${filter}` : '';
      const res = await authFetch(`/api/followups${params}`);
      if (res.ok) {
        const d = await res.json();
        setFollowups(d.followups || []);
        setStaleLeads(d.staleLeads || []);
      }
    } catch (err) { console.error(err); }
    finally { setFetching(false); }
  };

  const handleComplete = async (id) => {
    try {
      await authFetch(`/api/followups/${id}`, {
        method: 'PUT', body: JSON.stringify({ status: 'Completed' }),
      });
      fetchFollowups();
    } catch (err) { console.error(err); }
  };

  if (loading || fetching) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a' }}>
        <div className="animate-spin" style={{ width: '40px', height: '40px', border: '3px solid rgba(59,130,246,0.2)', borderTopColor: '#3b82f6', borderRadius: '50%' }} />
      </div>
    );
  }

  const isOverdue = (date) => new Date(date) < new Date();

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0f172a' }}>
      <Sidebar />
      <main className="main-content">
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#f1f5f9', marginBottom: '4px' }}>Follow-ups & Reminders</h1>
          <p style={{ color: '#64748b', fontSize: '14px' }}>Track your follow-up schedule and manage stale leads</p>
        </div>

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
          {[
            { value: 'all', label: 'All' },
            { value: 'overdue', label: '⚠️ Overdue' },
            { value: 'today', label: '📅 Today' },
            { value: 'upcoming', label: '🔮 Upcoming' },
          ].map(f => (
            <button key={f.value} onClick={() => setFilter(f.value)} className={filter === f.value ? 'btn-primary' : 'btn-secondary'} style={{ fontSize: '13px', padding: '8px 16px' }}>
              {f.label}
            </button>
          ))}
        </div>

        {/* Follow-ups list */}
        <div className="glass-card" style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9', marginBottom: '20px' }}>Scheduled Follow-ups</h3>
          {followups.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {followups.map((fu) => (
                <div key={fu._id} style={{
                  background: isOverdue(fu.dueDate) && fu.status === 'Pending' ? 'rgba(239,68,68,0.08)' : 'rgba(15,23,42,0.5)',
                  border: `1px solid ${isOverdue(fu.dueDate) && fu.status === 'Pending' ? 'rgba(239,68,68,0.3)' : 'rgba(71,85,105,0.3)'}`,
                  borderRadius: '12px', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap',
                }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                      <p style={{ fontWeight: '600', color: '#e2e8f0', fontSize: '14px', cursor: 'pointer' }} onClick={() => router.push(`/dashboard/leads/${fu.leadId?._id}`)}>
                        {fu.leadId?.name || 'Unknown Lead'}
                      </p>
                      {fu.leadId?.priority && <span className={`badge badge-${fu.leadId.priority.toLowerCase()}`} style={{ fontSize: '10px', padding: '2px 8px' }}>{fu.leadId.priority}</span>}
                      {isOverdue(fu.dueDate) && fu.status === 'Pending' && <span className="badge badge-high" style={{ fontSize: '10px', padding: '2px 8px' }}>OVERDUE</span>}
                      {fu.status === 'Completed' && <span className="badge badge-closed-won" style={{ fontSize: '10px', padding: '2px 8px' }}>COMPLETED</span>}
                    </div>
                    <p style={{ color: '#94a3b8', fontSize: '13px' }}>Due: {new Date(fu.dueDate).toLocaleString()}</p>
                    {fu.notes && <p style={{ color: '#64748b', fontSize: '12px', marginTop: '4px' }}>{fu.notes}</p>}
                    {user?.role === 'admin' && fu.agentId && (
                      <p style={{ color: '#64748b', fontSize: '12px', marginTop: '2px' }}>Agent: {fu.agentId.name}</p>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {fu.status === 'Pending' && (
                      <button onClick={() => handleComplete(fu._id)} className="btn-success" style={{ fontSize: '12px', padding: '6px 14px' }}>✓ Complete</button>
                    )}
                    <button onClick={() => router.push(`/dashboard/leads/${fu.leadId?._id}`)} className="btn-secondary" style={{ fontSize: '12px', padding: '6px 14px' }}>View Lead</button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <p style={{ fontSize: '40px', marginBottom: '12px' }}>✅</p>
              <p style={{ color: '#94a3b8', fontSize: '15px' }}>No follow-ups {filter !== 'all' ? `(${filter})` : ''}</p>
            </div>
          )}
        </div>

        {/* Stale Leads */}
        {staleLeads.length > 0 && (
          <div className="glass-card">
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#fcd34d', marginBottom: '20px' }}>💤 Stale Leads (No activity for 7+ days)</h3>
            <div className="table-container">
              <table className="data-table">
                <thead><tr><th>Name</th><th>Status</th><th>Last Activity</th><th>Assigned To</th><th>Action</th></tr></thead>
                <tbody>
                  {staleLeads.map(lead => (
                    <tr key={lead._id}>
                      <td style={{ fontWeight: '600', color: '#e2e8f0' }}>{lead.name}</td>
                      <td><span className={`badge badge-${lead.status.toLowerCase().replace(/\s+/g, '-')}`}>{lead.status}</span></td>
                      <td style={{ color: '#f59e0b' }}>{new Date(lead.lastActivityDate).toLocaleDateString()}</td>
                      <td>{lead.assignedTo?.name || 'Unassigned'}</td>
                      <td><button onClick={() => router.push(`/dashboard/leads/${lead._id}`)} className="btn-secondary" style={{ fontSize: '12px', padding: '6px 12px' }}>View →</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
