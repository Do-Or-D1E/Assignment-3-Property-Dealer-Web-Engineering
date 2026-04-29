'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

export default function AgentDashboard() {
  const { user, loading, authFetch } = useAuth();
  const router = useRouter();
  const [leads, setLeads] = useState([]);
  const [followups, setFollowups] = useState({ followups: [], staleLeads: [] });
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) { router.push('/auth/login'); return; }
    if (!loading && user?.role === 'admin') { router.push('/dashboard/admin'); return; }
    if (user) fetchData();
  }, [user, loading]);

  const fetchData = async () => {
    try {
      const [leadsRes, followRes] = await Promise.all([
        authFetch('/api/leads?sortBy=score&sortOrder=desc'),
        authFetch('/api/followups?filter=overdue'),
      ]);
      if (leadsRes.ok) { const d = await leadsRes.json(); setLeads(d.leads || []); }
      if (followRes.ok) { const d = await followRes.json(); setFollowups(d); }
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

  const stats = {
    total: leads.length,
    newLeads: leads.filter(l => l.status === 'New').length,
    inProgress: leads.filter(l => ['Contacted', 'Qualified', 'Negotiation'].includes(l.status)).length,
    closed: leads.filter(l => l.status === 'Closed Won').length,
    highPriority: leads.filter(l => l.priority === 'High').length,
    overdueFollowups: (followups.followups || []).length,
    stale: (followups.staleLeads || []).length,
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0f172a' }}>
      <Sidebar />
      <main className="main-content">
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#f1f5f9', marginBottom: '4px' }}>Agent Dashboard</h1>
          <p style={{ color: '#64748b', fontSize: '14px' }}>Welcome, {user?.name}. Here are your assigned leads.</p>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '32px' }}>
          {[
            { label: 'My Leads', value: stats.total, icon: '👥', color: '#3b82f6' },
            { label: 'New', value: stats.newLeads, icon: '🆕', color: '#06b6d4' },
            { label: 'In Progress', value: stats.inProgress, icon: '🔄', color: '#f59e0b' },
            { label: 'Closed Won', value: stats.closed, icon: '✅', color: '#10b981' },
            { label: 'High Priority', value: stats.highPriority, icon: '🔥', color: '#ef4444' },
            { label: 'Overdue Follow-ups', value: stats.overdueFollowups, icon: '⏰', color: '#f97316' },
          ].map((s, i) => (
            <div key={i} className="stat-card">
              <p style={{ color: '#94a3b8', fontSize: '12px', fontWeight: '500', marginBottom: '6px' }}>{s.label}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <p style={{ color: '#f1f5f9', fontSize: '24px', fontWeight: '800' }}>{s.value}</p>
                <span style={{ fontSize: '24px' }}>{s.icon}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Overdue Follow-ups Warning */}
        {stats.overdueFollowups > 0 && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '12px', padding: '16px 20px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '24px' }}>⚠️</span>
            <div>
              <p style={{ color: '#fca5a5', fontWeight: '600', fontSize: '14px' }}>You have {stats.overdueFollowups} overdue follow-up(s)</p>
              <p style={{ color: '#94a3b8', fontSize: '13px' }}>Please attend to these leads as soon as possible.</p>
            </div>
            <button onClick={() => router.push('/dashboard/follow-ups')} className="btn-danger" style={{ marginLeft: 'auto', fontSize: '13px', padding: '8px 16px' }}>View →</button>
          </div>
        )}

        {/* Stale Leads Warning */}
        {stats.stale > 0 && (
          <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '12px', padding: '16px 20px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '24px' }}>💤</span>
            <div>
              <p style={{ color: '#fcd34d', fontWeight: '600', fontSize: '14px' }}>{stats.stale} lead(s) with no activity for 7+ days</p>
              <p style={{ color: '#94a3b8', fontSize: '13px' }}>These leads need attention.</p>
            </div>
          </div>
        )}

        {/* High Priority Leads */}
        <div className="glass-card" style={{ marginBottom: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9', marginBottom: '16px' }}>🔥 High Priority Leads</h3>
          {leads.filter(l => l.priority === 'High').length > 0 ? (
            <div className="table-container">
              <table className="data-table">
                <thead><tr><th>Name</th><th>Budget</th><th>Status</th><th>Score</th><th>Actions</th></tr></thead>
                <tbody>
                  {leads.filter(l => l.priority === 'High').map(lead => (
                    <tr key={lead._id}>
                      <td style={{ fontWeight: '600', color: '#e2e8f0' }}>{lead.name}</td>
                      <td>PKR {(lead.budget / 1000000).toFixed(1)}M</td>
                      <td><span className={`badge badge-${lead.status.toLowerCase().replace(/\s+/g, '-')}`}>{lead.status}</span></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div className="score-bar" style={{ width: '60px' }}>
                            <div className="score-bar-fill" style={{ width: `${lead.score}%`, background: lead.score >= 70 ? '#ef4444' : lead.score >= 50 ? '#f59e0b' : '#22c55e' }} />
                          </div>
                          <span style={{ fontSize: '12px' }}>{lead.score}</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button onClick={() => router.push(`/dashboard/leads/${lead._id}`)} className="btn-secondary" style={{ fontSize: '12px', padding: '6px 12px' }}>View</button>
                          {lead.phone && (
                            <a href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="whatsapp-btn" style={{ fontSize: '12px', padding: '6px 12px' }}>💬 WhatsApp</a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p style={{ color: '#475569', fontSize: '14px' }}>No high priority leads assigned to you.</p>}
        </div>

        {/* All Leads */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9' }}>All My Leads</h3>
            <button onClick={() => router.push('/dashboard/leads')} className="btn-primary" style={{ fontSize: '13px', padding: '8px 16px' }}>Manage Leads →</button>
          </div>
          {leads.length > 0 ? (
            <div className="table-container">
              <table className="data-table">
                <thead><tr><th>Name</th><th>Property</th><th>Budget</th><th>Priority</th><th>Status</th><th>Score</th></tr></thead>
                <tbody>
                  {leads.slice(0, 10).map(lead => (
                    <tr key={lead._id} style={{ cursor: 'pointer' }} onClick={() => router.push(`/dashboard/leads/${lead._id}`)}>
                      <td style={{ fontWeight: '600', color: '#e2e8f0' }}>{lead.name}</td>
                      <td>{lead.propertyInterest}</td>
                      <td>PKR {(lead.budget / 1000000).toFixed(1)}M</td>
                      <td><span className={`badge badge-${lead.priority.toLowerCase()}`}>{lead.priority}</span></td>
                      <td><span className={`badge badge-${lead.status.toLowerCase().replace(/\s+/g, '-')}`}>{lead.status}</span></td>
                      <td>{lead.score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p style={{ color: '#475569', fontSize: '14px' }}>No leads assigned to you yet.</p>}
        </div>
      </main>
    </div>
  );
}
