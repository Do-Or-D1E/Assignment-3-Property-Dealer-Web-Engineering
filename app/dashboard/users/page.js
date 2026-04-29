'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

export default function UsersPage() {
  const { user, loading, authFetch } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) { router.push('/auth/login'); return; }
    if (!loading && user?.role !== 'admin') { router.push('/dashboard/agent'); return; }
    if (user?.role === 'admin') fetchUsers();
  }, [user, loading]);

  const fetchUsers = async () => {
    try {
      const res = await authFetch('/api/users');
      if (res.ok) { const d = await res.json(); setUsers(d.users || []); }
    } catch (err) { console.error(err); }
    finally { setFetching(false); }
  };

  const toggleActive = async (id, currentState) => {
    try {
      await authFetch(`/api/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !currentState }),
      });
      fetchUsers();
    } catch (err) { console.error(err); }
  };

  const deleteUser = async (id, name) => {
    if (!confirm(`Delete user "${name}"? This cannot be undone.`)) return;
    try {
      await authFetch(`/api/users/${id}`, { method: 'DELETE' });
      fetchUsers();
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
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#f1f5f9', marginBottom: '4px' }}>User Management</h1>
          <p style={{ color: '#64748b', fontSize: '14px' }}>{users.length} registered users</p>
        </div>

        <div className="glass-card" style={{ padding: '0' }}>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: u.role === 'admin' ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'linear-gradient(135deg, #3b82f6, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '700', fontSize: '12px', flexShrink: 0 }}>
                          {u.name?.charAt(0)?.toUpperCase()}
                        </div>
                        <span style={{ fontWeight: '600', color: '#e2e8f0', fontSize: '13px' }}>{u.name}</span>
                      </div>
                    </td>
                    <td style={{ fontSize: '13px' }}>{u.email}</td>
                    <td>
                      <span className={`badge ${u.role === 'admin' ? 'badge-negotiation' : 'badge-new'}`} style={{ fontSize: '11px' }}>
                        {u.role === 'admin' ? '👑 Admin' : '👤 Agent'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${u.isActive ? 'badge-closed-won' : 'badge-closed-lost'}`} style={{ fontSize: '11px' }}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ fontSize: '13px', color: '#94a3b8' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {u._id !== user?.id && (
                          <>
                            <button onClick={() => toggleActive(u._id, u.isActive)} className={u.isActive ? 'btn-secondary' : 'btn-success'} style={{ fontSize: '11px', padding: '5px 10px' }}>
                              {u.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                            <button onClick={() => deleteUser(u._id, u.name)} className="btn-danger" style={{ fontSize: '11px', padding: '5px 10px' }}>Delete</button>
                          </>
                        )}
                        {u._id === user?.id && <span style={{ color: '#64748b', fontSize: '12px' }}>You</span>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
