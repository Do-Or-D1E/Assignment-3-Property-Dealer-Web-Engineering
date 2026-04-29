'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

export default function LeadsPage() {
  const { user, loading, authFetch } = useAuth();
  const router = useRouter();
  const [leads, setLeads] = useState([]);
  const [agents, setAgents] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filters, setFilters] = useState({ status: 'all', priority: 'all', search: '', sortBy: 'createdAt', sortOrder: 'desc' });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [form, setForm] = useState({ name: '', email: '', phone: '', propertyInterest: '', budget: '', source: 'Other', notes: '', status: 'New' });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) router.push('/auth/login');
    if (user) { fetchLeads(); if (user.role === 'admin') fetchAgents(); }
  }, [user, loading, filters, pagination.page]);

  const fetchLeads = async () => {
    try {
      const params = new URLSearchParams({
        page: pagination.page, limit: 15,
        sortBy: filters.sortBy, sortOrder: filters.sortOrder,
        ...(filters.status !== 'all' && { status: filters.status }),
        ...(filters.priority !== 'all' && { priority: filters.priority }),
        ...(filters.search && { search: filters.search }),
      });
      const res = await authFetch(`/api/leads?${params}`);
      if (res.ok) { const d = await res.json(); setLeads(d.leads); setPagination(d.pagination); }
    } catch (err) { console.error(err); }
    finally { setFetching(false); }
  };

  const fetchAgents = async () => {
    try {
      const res = await authFetch('/api/agents');
      if (res.ok) { const d = await res.json(); setAgents(d.agents || []); }
    } catch (err) { console.error(err); }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    try {
      const res = await authFetch('/api/leads', {
        method: 'POST',
        body: JSON.stringify({ ...form, budget: Number(form.budget) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create lead');
      setShowCreateModal(false);
      setForm({ name: '', email: '', phone: '', propertyInterest: '', budget: '', source: 'Other', notes: '', status: 'New' });
      fetchLeads();
    } catch (err) { setError(err.message); }
    finally { setCreating(false); }
  };

  const handleAssign = async (leadId, agentId) => {
    try {
      await authFetch(`/api/leads/${leadId}`, {
        method: 'PUT',
        body: JSON.stringify({ assignedTo: agentId || null }),
      });
      fetchLeads();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (leadId) => {
    if (!confirm('Are you sure you want to delete this lead?')) return;
    try {
      await authFetch(`/api/leads/${leadId}`, { method: 'DELETE' });
      fetchLeads();
    } catch (err) { console.error(err); }
  };

  if (loading || fetching) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a' }}>
        <div className="animate-spin" style={{ width: '40px', height: '40px', border: '3px solid rgba(59,130,246,0.2)', borderTopColor: '#3b82f6', borderRadius: '50%' }} />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0f172a' }}>
      <Sidebar />
      <main className="main-content">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#f1f5f9', marginBottom: '4px' }}>
              {user?.role === 'admin' ? 'All Leads' : 'My Leads'}
            </h1>
            <p style={{ color: '#64748b', fontSize: '14px' }}>{pagination.total} total leads</p>
          </div>
          <button onClick={() => setShowCreateModal(true)} className="btn-primary">+ New Lead</button>
        </div>

        {/* Filters */}
        <div className="glass-card" style={{ marginBottom: '24px', padding: '16px 20px' }}>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input type="text" className="input-field" placeholder="🔍 Search leads..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} style={{ maxWidth: '260px' }} />
            <select className="select-field" style={{ maxWidth: '160px' }} value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
              <option value="all">All Status</option>
              <option value="New">New</option>
              <option value="Contacted">Contacted</option>
              <option value="Qualified">Qualified</option>
              <option value="Negotiation">Negotiation</option>
              <option value="Closed Won">Closed Won</option>
              <option value="Closed Lost">Closed Lost</option>
            </select>
            <select className="select-field" style={{ maxWidth: '160px' }} value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })}>
              <option value="all">All Priority</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <select className="select-field" style={{ maxWidth: '160px' }} value={filters.sortBy} onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}>
              <option value="createdAt">Date Created</option>
              <option value="score">Score</option>
              <option value="budget">Budget</option>
              <option value="name">Name</option>
            </select>
            <button onClick={() => setFilters({ ...filters, sortOrder: filters.sortOrder === 'desc' ? 'asc' : 'desc' })} className="btn-secondary" style={{ padding: '10px 14px', fontSize: '14px' }}>
              {filters.sortOrder === 'desc' ? '↓' : '↑'}
            </button>
          </div>
        </div>

        {/* Leads table */}
        <div className="glass-card" style={{ padding: '0' }}>
          {leads.length > 0 ? (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Contact</th>
                    <th>Property</th>
                    <th>Budget</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Score</th>
                    {user?.role === 'admin' && <th>Assigned To</th>}
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => (
                    <tr key={lead._id}>
                      <td>
                        <p style={{ fontWeight: '600', color: '#e2e8f0', cursor: 'pointer' }} onClick={() => router.push(`/dashboard/leads/${lead._id}`)}>{lead.name}</p>
                        <p style={{ fontSize: '12px', color: '#64748b' }}>{lead.source}</p>
                      </td>
                      <td>
                        <p style={{ fontSize: '13px' }}>{lead.email}</p>
                        <p style={{ fontSize: '12px', color: '#64748b' }}>{lead.phone}</p>
                      </td>
                      <td style={{ maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lead.propertyInterest}</td>
                      <td style={{ fontWeight: '600' }}>PKR {(lead.budget / 1000000).toFixed(1)}M</td>
                      <td><span className={`badge badge-${lead.priority.toLowerCase()}`}>{lead.priority}</span></td>
                      <td><span className={`badge badge-${lead.status.toLowerCase().replace(/\s+/g, '-')}`}>{lead.status}</span></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <div className="score-bar" style={{ width: '50px' }}>
                            <div className="score-bar-fill" style={{ width: `${lead.score}%`, background: lead.score >= 70 ? '#ef4444' : lead.score >= 50 ? '#f59e0b' : '#22c55e' }} />
                          </div>
                          <span style={{ fontSize: '11px' }}>{lead.score}</span>
                        </div>
                      </td>
                      {user?.role === 'admin' && (
                        <td>
                          <select className="select-field" style={{ fontSize: '12px', padding: '6px 10px', minWidth: '130px' }} value={lead.assignedTo?._id || ''} onChange={(e) => handleAssign(lead._id, e.target.value)}>
                            <option value="">Unassigned</option>
                            {agents.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
                          </select>
                        </td>
                      )}
                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'nowrap' }}>
                          <button onClick={() => router.push(`/dashboard/leads/${lead._id}`)} className="btn-secondary" style={{ fontSize: '11px', padding: '5px 10px' }}>View</button>
                          {lead.phone && (
                            <a href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="whatsapp-btn" style={{ fontSize: '11px', padding: '5px 10px' }}>💬</a>
                          )}
                          {user?.role === 'admin' && (
                            <button onClick={() => handleDelete(lead._id)} className="btn-danger" style={{ fontSize: '11px', padding: '5px 10px' }}>✕</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ padding: '48px', textAlign: 'center' }}>
              <p style={{ fontSize: '48px', marginBottom: '16px' }}>📭</p>
              <p style={{ color: '#94a3b8', fontSize: '16px', marginBottom: '8px' }}>No leads found</p>
              <p style={{ color: '#475569', fontSize: '14px' }}>Try adjusting your filters or create a new lead.</p>
            </div>
          )}
        </div>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '24px' }}>
            <button onClick={() => setPagination(p => ({ ...p, page: Math.max(1, p.page - 1) }))} disabled={pagination.page === 1} className="btn-secondary" style={{ padding: '8px 14px', fontSize: '13px' }}>← Prev</button>
            <span style={{ padding: '8px 16px', color: '#94a3b8', fontSize: '14px', display: 'flex', alignItems: 'center' }}>Page {pagination.page} of {pagination.pages}</span>
            <button onClick={() => setPagination(p => ({ ...p, page: Math.min(p.pages, p.page + 1) }))} disabled={pagination.page === pagination.pages} className="btn-secondary" style={{ padding: '8px 14px', fontSize: '13px' }}>Next →</button>
          </div>
        )}

        {/* Create Lead Modal */}
        {showCreateModal && (
          <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#f1f5f9' }}>Create New Lead</h2>
                <button onClick={() => setShowCreateModal(false)} style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '24px', cursor: 'pointer' }}>×</button>
              </div>
              {error && <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', padding: '12px', marginBottom: '16px', color: '#fca5a5', fontSize: '14px' }}>{error}</div>}
              <form onSubmit={handleCreate}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase' }}>Full Name *</label>
                    <input className="input-field" placeholder="Ahmed Khan" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                  </div>
                  <div>
                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase' }}>Email *</label>
                    <input type="email" className="input-field" placeholder="ahmed@email.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                  </div>
                  <div>
                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase' }}>Phone *</label>
                    <input className="input-field" placeholder="923001234567" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
                  </div>
                  <div>
                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase' }}>Budget (PKR) *</label>
                    <input type="number" className="input-field" placeholder="15000000" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} required />
                  </div>
                  <div>
                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase' }}>Property Interest *</label>
                    <input className="input-field" placeholder="3 Bed Apartment, DHA Phase 5" value={form.propertyInterest} onChange={(e) => setForm({ ...form, propertyInterest: e.target.value })} required />
                  </div>
                  <div>
                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase' }}>Source</label>
                    <select className="select-field" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                      <option value="Facebook Ads">Facebook Ads</option>
                      <option value="Walk-in">Walk-in</option>
                      <option value="Website">Website</option>
                      <option value="Referral">Referral</option>
                      <option value="Phone Call">Phone Call</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <div style={{ marginTop: '16px' }}>
                  <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase' }}>Notes</label>
                  <textarea className="input-field" rows="3" placeholder="Additional notes about this lead..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} style={{ resize: 'vertical' }} />
                </div>
                <div style={{ display: 'flex', gap: '12px', marginTop: '24px', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" className="btn-primary" disabled={creating}>
                    {creating ? 'Creating...' : 'Create Lead'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
