'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

export default function AdminDashboard() {
  const { user, loading, authFetch } = useAuth();
  const router = useRouter();
  const [analytics, setAnalytics] = useState(null);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) { router.push('/auth/login'); return; }
    if (!loading && user?.role !== 'admin') { router.push('/dashboard/agent'); return; }
    if (user?.role === 'admin') fetchAnalytics();
  }, [user, loading]);

  const fetchAnalytics = async () => {
    try {
      const res = await authFetch('/api/analytics');
      if (res.ok) { const data = await res.json(); setAnalytics(data.analytics); }
    } catch (err) { console.error(err); }
    finally { setFetching(false); }
  };

  const handleExport = async (format) => {
    try {
      const res = await authFetch('/api/export');
      if (!res.ok) return;
      const { data } = await res.json();
      if (format === 'excel') {
        const XLSX = (await import('xlsx')).default;
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Leads');
        XLSX.writeFile(wb, 'leads_export.xlsx');
      } else {
        const { jsPDF } = await import('jspdf');
        const { default: autoTable } = await import('jspdf-autotable');
        const doc = new jsPDF('l', 'mm', 'a4');
        doc.setFontSize(18);
        doc.text('Property Dealer CRM - Leads Report', 14, 20);
        doc.setFontSize(10);
        doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);
        const headers = Object.keys(data[0] || {});
        const rows = data.map(d => headers.map(h => String(d[h] || '')));
        autoTable(doc, { head: [headers], body: rows, startY: 35, styles: { fontSize: 7 }, headStyles: { fillColor: [30, 58, 95] } });
        doc.save('leads_report.pdf');
      }
    } catch (err) { console.error('Export error:', err); }
  };

  if (loading || fetching) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a' }}>
        <div className="animate-spin" style={{ width: '40px', height: '40px', border: '3px solid rgba(59,130,246,0.2)', borderTopColor: '#3b82f6', borderRadius: '50%' }} />
      </div>
    );
  }

  const a = analytics || {};
  const statusColors = { 'New': '#3b82f6', 'Contacted': '#8b5cf6', 'Qualified': '#06b6d4', 'Negotiation': '#f59e0b', 'Closed Won': '#10b981', 'Closed Lost': '#ef4444' };
  const priorityColors = { 'High': '#ef4444', 'Medium': '#f59e0b', 'Low': '#22c55e' };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0f172a' }}>
      <Sidebar />
      <main className="main-content">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#f1f5f9', marginBottom: '4px' }}>Admin Dashboard</h1>
            <p style={{ color: '#64748b', fontSize: '14px' }}>Welcome back, {user?.name}. Here&apos;s your CRM overview.</p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={() => handleExport('excel')} className="btn-secondary" style={{ fontSize: '13px', padding: '8px 16px' }}>📥 Export Excel</button>
            <button onClick={() => handleExport('pdf')} className="btn-secondary" style={{ fontSize: '13px', padding: '8px 16px' }}>📄 Export PDF</button>
          </div>
        </div>

        {/* Stat cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '32px' }}>
          {[
            { label: 'Total Leads', value: a.totalLeads || 0, icon: '👥', gradient: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(59,130,246,0.05))' },
            { label: 'Total Budget', value: `PKR ${((a.totalBudget || 0) / 1000000).toFixed(1)}M`, icon: '💰', gradient: 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(16,185,129,0.05))' },
            { label: 'Unassigned', value: a.unassignedLeads || 0, icon: '⚠️', gradient: 'linear-gradient(135deg, rgba(245,158,11,0.15), rgba(245,158,11,0.05))' },
            { label: 'High Priority Unassigned', value: a.highPriorityUnassigned || 0, icon: '🔥', gradient: 'linear-gradient(135deg, rgba(239,68,68,0.15), rgba(239,68,68,0.05))' },
          ].map((stat, i) => (
            <div key={i} className="stat-card" style={{ background: stat.gradient }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ color: '#94a3b8', fontSize: '13px', fontWeight: '500', marginBottom: '8px' }}>{stat.label}</p>
                  <p style={{ color: '#f1f5f9', fontSize: '28px', fontWeight: '800' }}>{stat.value}</p>
                </div>
                <span style={{ fontSize: '32px', opacity: 0.8 }}>{stat.icon}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Charts row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px', marginBottom: '32px' }}>
          {/* Status Distribution */}
          <div className="glass-card">
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9', marginBottom: '20px' }}>Lead Status Distribution</h3>
            {(a.statusDistribution || []).map((s) => {
              const pct = a.totalLeads ? ((s.count / a.totalLeads) * 100).toFixed(1) : 0;
              return (
                <div key={s._id} style={{ marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '13px', color: '#cbd5e1' }}>{s._id}</span>
                    <span style={{ fontSize: '13px', color: '#94a3b8' }}>{s.count} ({pct}%)</span>
                  </div>
                  <div className="score-bar">
                    <div className="score-bar-fill" style={{ width: `${pct}%`, background: statusColors[s._id] || '#64748b' }} />
                  </div>
                </div>
              );
            })}
            {(!a.statusDistribution || a.statusDistribution.length === 0) && <p style={{ color: '#475569', fontSize: '14px' }}>No lead data yet</p>}
          </div>

          {/* Priority Distribution */}
          <div className="glass-card">
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9', marginBottom: '20px' }}>Priority Distribution</h3>
            {(a.priorityDistribution || []).map((p) => {
              const pct = a.totalLeads ? ((p.count / a.totalLeads) * 100).toFixed(1) : 0;
              return (
                <div key={p._id} style={{ marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '13px', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: priorityColors[p._id] || '#64748b', display: 'inline-block' }} />
                      {p._id} Priority
                    </span>
                    <span style={{ fontSize: '13px', color: '#94a3b8' }}>{p.count}</span>
                  </div>
                  <div className="score-bar">
                    <div className="score-bar-fill" style={{ width: `${pct}%`, background: priorityColors[p._id] || '#64748b' }} />
                  </div>
                </div>
              );
            })}
            {(!a.priorityDistribution || a.priorityDistribution.length === 0) && <p style={{ color: '#475569', fontSize: '14px' }}>No lead data yet</p>}
          </div>

          {/* Source Distribution */}
          <div className="glass-card">
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9', marginBottom: '20px' }}>Lead Sources</h3>
            {(a.sourceDistribution || []).map((s) => {
              const pct = a.totalLeads ? ((s.count / a.totalLeads) * 100).toFixed(1) : 0;
              const sourceIcons = { 'Facebook Ads': '📱', 'Walk-in': '🚶', 'Website': '🌐', 'Referral': '🤝', 'Phone Call': '📞', 'Other': '📌' };
              return (
                <div key={s._id} style={{ marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '13px', color: '#cbd5e1' }}>{sourceIcons[s._id] || '📌'} {s._id}</span>
                    <span style={{ fontSize: '13px', color: '#94a3b8' }}>{s.count} ({pct}%)</span>
                  </div>
                  <div className="score-bar">
                    <div className="score-bar-fill" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)' }} />
                  </div>
                </div>
              );
            })}
            {(!a.sourceDistribution || a.sourceDistribution.length === 0) && <p style={{ color: '#475569', fontSize: '14px' }}>No lead data yet</p>}
          </div>
        </div>

        {/* Agent Performance */}
        <div className="glass-card" style={{ marginBottom: '32px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9', marginBottom: '20px' }}>Agent Performance</h3>
          {(a.agentPerformance || []).length > 0 ? (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>Total Leads</th>
                    <th>Won</th>
                    <th>Lost</th>
                    <th>In Progress</th>
                    <th>Conversion Rate</th>
                    <th>Avg Score</th>
                  </tr>
                </thead>
                <tbody>
                  {(a.agentPerformance || []).map((agent) => (
                    <tr key={agent._id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '700', fontSize: '12px' }}>
                            {agent.agentName?.charAt(0)?.toUpperCase()}
                          </div>
                          <div>
                            <p style={{ fontWeight: '600', color: '#e2e8f0', fontSize: '13px' }}>{agent.agentName}</p>
                            <p style={{ fontSize: '11px', color: '#64748b' }}>{agent.agentEmail}</p>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontWeight: '600' }}>{agent.totalLeads}</td>
                      <td><span style={{ color: '#6ee7b7' }}>{agent.closedWon}</span></td>
                      <td><span style={{ color: '#fca5a5' }}>{agent.closedLost}</span></td>
                      <td>{agent.inProgress}</td>
                      <td>
                        <span className={`badge ${agent.conversionRate >= 50 ? 'badge-closed-won' : agent.conversionRate >= 25 ? 'badge-negotiation' : 'badge-closed-lost'}`}>
                          {agent.conversionRate}%
                        </span>
                      </td>
                      <td>{agent.avgScore}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: '#475569', fontSize: '14px' }}>No agent data yet. Assign leads to agents to see performance metrics.</p>
          )}
        </div>

        {/* Recent Leads */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9' }}>Recent Leads</h3>
            <button onClick={() => router.push('/dashboard/leads')} className="btn-secondary" style={{ fontSize: '13px', padding: '6px 14px' }}>View All →</button>
          </div>
          {(a.recentLeads || []).length > 0 ? (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Budget</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Assigned To</th>
                  </tr>
                </thead>
                <tbody>
                  {(a.recentLeads || []).map((lead) => (
                    <tr key={lead._id} style={{ cursor: 'pointer' }} onClick={() => router.push(`/dashboard/leads/${lead._id}`)}>
                      <td style={{ fontWeight: '600', color: '#e2e8f0' }}>{lead.name}</td>
                      <td>PKR {(lead.budget / 1000000).toFixed(1)}M</td>
                      <td><span className={`badge badge-${lead.priority.toLowerCase()}`}>{lead.priority}</span></td>
                      <td><span className={`badge badge-${lead.status.toLowerCase().replace(/\s+/g, '-')}`}>{lead.status}</span></td>
                      <td>{lead.assignedTo?.name || <span style={{ color: '#64748b' }}>Unassigned</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: '#475569', fontSize: '14px' }}>No leads yet. Create your first lead to get started.</p>
          )}
        </div>
      </main>
    </div>
  );
}
