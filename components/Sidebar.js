'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { usePolling } from '@/hooks/usePolling';
import { useState } from 'react';

const adminLinks = [
  { href: '/dashboard/admin', label: 'Dashboard', icon: '📊' },
  { href: '/dashboard/leads', label: 'Leads', icon: '👥' },
  { href: '/dashboard/follow-ups', label: 'Follow-ups', icon: '📅' },
  { href: '/dashboard/activities', label: 'Activity Log', icon: '📋' },
  { href: '/dashboard/users', label: 'Users', icon: '🧑‍💼' },
];

const agentLinks = [
  { href: '/dashboard/agent', label: 'Dashboard', icon: '📊' },
  { href: '/dashboard/leads', label: 'My Leads', icon: '👥' },
  { href: '/dashboard/follow-ups', label: 'Follow-ups', icon: '📅' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead } = usePolling(10000);
  const [showNotifs, setShowNotifs] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = user?.role === 'admin' ? adminLinks : agentLinks;

  const handleLogout = async () => {
    await logout();
    window.location.href = '/auth/login';
  };

  return (
    <>
      {/* Mobile toggle */}
      <button onClick={() => setMobileOpen(!mobileOpen)} style={{ display: 'none', position: 'fixed', top: '16px', left: '16px', zIndex: 50, background: 'rgba(30,41,59,0.9)', border: '1px solid rgba(71,85,105,0.5)', borderRadius: '10px', padding: '10px', color: '#e2e8f0', cursor: 'pointer', fontSize: '20px' }} className="mobile-toggle">
        ☰
      </button>

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        {/* Brand */}
        <div style={{ padding: '24px 20px', borderBottom: '1px solid rgba(71,85,105,0.3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>🏠</div>
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9' }}>PropertyCRM</h2>
              <p style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{user?.role} Panel</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1, padding: '16px 0', overflowY: 'auto' }}>
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={`sidebar-link ${pathname === link.href ? 'active' : ''}`} onClick={() => setMobileOpen(false)}>
              <span style={{ fontSize: '18px' }}>{link.icon}</span>
              <span>{link.label}</span>
            </Link>
          ))}
        </nav>

        {/* Notifications */}
        <div style={{ padding: '12px 20px', borderTop: '1px solid rgba(71,85,105,0.3)' }}>
          <button onClick={() => { setShowNotifs(!showNotifs); if (!showNotifs) markAsRead(); }} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px', background: 'rgba(71,85,105,0.2)', border: '1px solid rgba(71,85,105,0.3)', borderRadius: '10px', color: '#94a3b8', cursor: 'pointer', fontSize: '14px', position: 'relative' }}>
            <span style={{ fontSize: '18px' }}>🔔</span>
            <span>Notifications</span>
            {unreadCount > 0 && <span className="notification-dot" style={{ position: 'static', marginLeft: 'auto' }}>{unreadCount}</span>}
          </button>
        </div>

        {/* User info + logout */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(71,85,105,0.3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '700', fontSize: '14px' }}>
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <p style={{ fontSize: '13px', fontWeight: '600', color: '#e2e8f0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.name}</p>
              <p style={{ fontSize: '11px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.email}</p>
            </div>
          </div>
          <button onClick={handleLogout} style={{ width: '100%', padding: '10px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', color: '#fca5a5', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }}>
            Sign Out
          </button>
        </div>
      </aside>

      {/* Notification panel */}
      {showNotifs && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 45 }} onClick={() => setShowNotifs(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ position: 'fixed', bottom: '100px', left: '270px', width: '360px', maxHeight: '400px', overflowY: 'auto', background: '#1e293b', border: '1px solid rgba(71,85,105,0.5)', borderRadius: '12px', boxShadow: '0 20px 60px rgba(0,0,0,0.5)', zIndex: 46, animation: 'slideUp 0.2s ease' }}>
            <div style={{ padding: '16px', borderBottom: '1px solid rgba(71,85,105,0.3)' }}>
              <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#f1f5f9' }}>Notifications</h3>
            </div>
            {notifications.length === 0 ? (
              <div style={{ padding: '32px', textAlign: 'center', color: '#64748b', fontSize: '14px' }}>No notifications yet</div>
            ) : (
              notifications.map((n, i) => (
                <div key={n._id || i} style={{ padding: '12px 16px', borderBottom: '1px solid rgba(71,85,105,0.15)', background: n.isRead ? 'transparent' : 'rgba(59,130,246,0.05)' }}>
                  <p style={{ fontSize: '13px', fontWeight: '600', color: '#e2e8f0', marginBottom: '4px' }}>{n.title}</p>
                  <p style={{ fontSize: '12px', color: '#94a3b8' }}>{n.message}</p>
                  <p style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>{new Date(n.createdAt).toLocaleString()}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </>
  );
}
