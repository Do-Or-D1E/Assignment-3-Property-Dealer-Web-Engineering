'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';

export function usePolling(interval = 10000) {
  const { authFetch, user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const lastPoll = useRef(new Date().toISOString());

  const poll = useCallback(async () => {
    if (!user) return;
    try {
      const res = await authFetch(`/api/polling?since=${lastPoll.current}`);
      if (res.ok) {
        const data = await res.json();
        if (data.notifications && data.notifications.length > 0) {
          setNotifications(prev => [...data.notifications, ...prev].slice(0, 20));
        }
        setUnreadCount(data.unreadCount || 0);
        lastPoll.current = data.timestamp;
      }
    } catch (err) {
      console.error('Polling error:', err);
    }
  }, [authFetch, user]);

  useEffect(() => {
    if (!user) return;
    poll();
    const id = setInterval(poll, interval);
    return () => clearInterval(id);
  }, [poll, interval, user]);

  const markAsRead = async () => {
    await authFetch('/api/notifications', { method: 'PUT' });
    setUnreadCount(0);
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  return { notifications, unreadCount, markAsRead, refresh: poll };
}
