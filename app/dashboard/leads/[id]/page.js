'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter, useParams } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

export default function LeadDetailPage() {
  const { user, loading, authFetch } = useAuth();
  const router = useRouter();
  const params = useParams();
  const [lead, setLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [agents, setAgents] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [showFollowUp, setShowFollowUp] = useState(false);
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpNotes, setFollowUpNotes] = useState('');

  useEffect(() => {
    if (!loading && !user) router.push('/auth/login');
    if (user && params.id) { fetchLead(); if (user.role === 'admin') fetchAgents(); }
  }, [user, loading, params.id]);

  const fetchLead = async () => {
    try {
      const res = await authFetch(`/api/leads/${params.id}`);
      if (res.ok) {
        const d = await res.json();
        setLead(d.lead);
        setActivities(d.activities || []);
        setForm({
          name: d.lead.name, email: d.lead.email, phone: d.lead.phone,
          propertyInterest: d.lead.propertyInterest, budget: d.lead.budget,
          status: d.lead.status, source: d.lead.source, notes: d.lead.notes || '',
        });
      } else { router.push('/dashboard/leads'); }
    } catch (err) { console.error(err); }
    finally { setFetching(false); }
  };

  const fetchAgents = async () => {
    try {
      const res = await authFetch('/api/agents');
      if (res.ok) { const d = await res.json(); setAgents(d.agents || []); }
    } catch (err) { console.error(err); }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await authFetch(`/api/leads/${params.id}`, {
        method: 'PUT', body: JSON.stringify({ ...form, budget: Number(form.budget) }),
      });
      if (res.ok) { setEditing(false); fetchLead(); }
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const handleAssign = async (agentId) => {
    try {
      await authFetch(`/api/leads/${params.id}`, {
        method: 'PUT', body: JSON.stringify({ assignedTo: agentId || null }),
      });
      fetchLead();
    } catch (err) { console.error(err); }
  };

  const handleFollowUp = async () => {
    if (!followUpDate) return;
    try {
      await authFetch('/api/followups', {
        method: 'POST',
        body: JSON.stringify({ leadId: params.id, dueDate: followUpDate, notes: followUpNotes }),
      });
      setShowFollowUp(false);
      setFollowUpDate('');
      setFollowUpNotes('');
      fetchLead();
    } catch (err) { console.error(err); }
  };

  if (loading || fetching) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a' }}>
        <div className="animate-spin" style={{ width: '40px', height: '40px', border: '3px solid rgba(59,130,246,0.2)', borderTopColor: '#3b82f6', borderRadius: '50%' }} />
      </div>
    );
  }
  if (!lead) return null;

  const actionIcons = {
    lead_created: '✨', status_updated: '🔄', assigned: '👤', reassigned: '🔀',
    notes_updated: '📝', priority_changed: '⚡', follow_up_set: '📅', lead_updated: '✏️', lead_deleted: '🗑️',
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0f172a' }}>
      <Sidebar />
      <main className="main-content">
        {/* Back + Header */}
        <button onClick={() => router.push('/dashboard/leads')} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '14px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px' }}>← Back to Leads</button>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#f1f5f9', marginBottom: '8px' }}>{lead.name}</h1>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <span className={`badge badge-${lead.priority.toLowerCase()}`}>{lead.priority} Priority</span>
              <span className={`badge badge-${lead.status.toLowerCase().replace(/\s+/g, '-')}`}>{lead.status}</span>
              <span className="badge" style={{ background: 'rgba(59,130,246,0.2)', color: '#93c5fd', border: '1px solid rgba(59,130,246,0.3)' }}>Score: {lead.score}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {lead.phone && (
              <a href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="whatsapp-btn">💬 WhatsApp</a>
            )}
            <button onClick={() => setShowFollowUp(true)} className="btn-secondary">📅 Follow-up</button>
            <button onClick={() => setEditing(!editing)} className="btn-primary">{editing ? 'Cancel' : '✏️ Edit'}</button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '24px' }}>
          {/* Lead Details */}
          <div>
            <div className="glass-card" style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9', marginBottom: '20px' }}>Lead Details</h3>
              {editing ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  {[
                    { label: 'Name', key: 'name', type: 'text' },
                    { label: 'Email', key: 'email', type: 'email' },
                    { label: 'Phone', key: 'phone', type: 'text' },
                    { label: 'Budget (PKR)', key: 'budget', type: 'number' },
                    { label: 'Property Interest', key: 'propertyInterest', type: 'text' },
                  ].map(f => (
                    <div key={f.key}>
                      <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase' }}>{f.label}</label>
                      <input type={f.type} className="input-field" value={form[f.key] || ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                    </div>
                  ))}
                  <div>
                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase' }}>Status</label>
                    <select className="select-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      {['New', 'Contacted', 'Qualified', 'Negotiation', 'Closed Won', 'Closed Lost'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase' }}>Source</label>
                    <select className="select-field" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                      {['Facebook Ads', 'Walk-in', 'Website', 'Referral', 'Phone Call', 'Other'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase' }}>Notes</label>
                    <textarea className="input-field" rows="3" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} style={{ resize: 'vertical' }} />
                  </div>
                  <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button onClick={() => setEditing(false)} className="btn-secondary">Cancel</button>
                    <button onClick={handleSave} className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  {[
                    { label: 'Email', value: lead.email },
                    { label: 'Phone', value: lead.phone },
                    { label: 'Property Interest', value: lead.propertyInterest },
                    { label: 'Budget', value: `PKR ${(lead.budget / 1000000).toFixed(1)}M` },
                    { label: 'Source', value: lead.source },
                    { label: 'Created', value: new Date(lead.createdAt).toLocaleDateString() },
                    { label: 'Last Activity', value: new Date(lead.lastActivityDate).toLocaleDateString() },
                    { label: 'Follow-up', value: lead.followUpDate ? new Date(lead.followUpDate).toLocaleDateString() : 'Not set' },
                  ].map((item, i) => (
                    <div key={i}>
                      <p style={{ color: '#64748b', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', marginBottom: '4px' }}>{item.label}</p>
                      <p style={{ color: '#e2e8f0', fontSize: '14px', fontWeight: '500' }}>{item.value}</p>
                    </div>
                  ))}
                  {lead.notes && (
                    <div style={{ gridColumn: '1 / -1' }}>
                      <p style={{ color: '#64748b', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', marginBottom: '4px' }}>Notes</p>
                      <p style={{ color: '#cbd5e1', fontSize: '14px', lineHeight: '1.6' }}>{lead.notes}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Assignment (Admin only) */}
            {user?.role === 'admin' && (
              <div className="glass-card" style={{ marginBottom: '24px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9', marginBottom: '16px' }}>Lead Assignment</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <p style={{ color: '#94a3b8', fontSize: '14px' }}>Assigned to:</p>
                  <select className="select-field" style={{ maxWidth: '240px' }} value={lead.assignedTo?._id || ''} onChange={(e) => handleAssign(e.target.value)}>
                    <option value="">Unassigned</option>
                    {agents.map(a => <option key={a._id} value={a._id}>{a.name}</option>)}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Activity Timeline */}
          <div className="glass-card" style={{ maxHeight: '700px', overflowY: 'auto' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9', marginBottom: '24px' }}>Activity Timeline</h3>
            {activities.length > 0 ? (
              <div>
                {activities.map((act, i) => (
                  <div key={act._id || i} className="timeline-item">
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '16px' }}>{actionIcons[act.action] || '📌'}</span>
                      <div style={{ flex: 1 }}>
                        <p style={{ fontSize: '13px', color: '#e2e8f0', fontWeight: '500' }}>{act.description}</p>
                        <p style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                          by {act.performedBy?.name || 'System'} • {new Date(act.createdAt).toLocaleString()}
                        </p>
                        {act.previousValue && act.newValue && act.action !== 'lead_created' && (
                          <div style={{ marginTop: '6px', fontSize: '12px', color: '#94a3b8' }}>
                            <span style={{ color: '#fca5a5', textDecoration: 'line-through' }}>{act.previousValue}</span>
                            <span style={{ margin: '0 6px' }}>→</span>
                            <span style={{ color: '#6ee7b7' }}>{act.newValue}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: '#475569', fontSize: '14px', textAlign: 'center', padding: '32px 0' }}>No activities recorded yet.</p>
            )}
          </div>
        </div>

        {/* Follow-up Modal */}
        {showFollowUp && (
          <div className="modal-overlay" onClick={() => setShowFollowUp(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#f1f5f9', marginBottom: '20px' }}>Schedule Follow-up</h2>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase' }}>Due Date *</label>
                <input type="datetime-local" className="input-field" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
              </div>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', fontWeight: '600', marginBottom: '6px', textTransform: 'uppercase' }}>Notes</label>
                <textarea className="input-field" rows="3" placeholder="Follow-up notes..." value={followUpNotes} onChange={(e) => setFollowUpNotes(e.target.value)} style={{ resize: 'vertical' }} />
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button onClick={() => setShowFollowUp(false)} className="btn-secondary">Cancel</button>
                <button onClick={handleFollowUp} className="btn-primary">Schedule</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
