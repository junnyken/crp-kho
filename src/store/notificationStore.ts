import { create } from 'zustand';
import type { Notification } from '../types';
// @ts-ignore - JS module exports resolved at runtime
import { getNotifications, markAsRead, markAllAsRead, dismissNotification, subscribeToNotifications } from '../services/notification.service.js';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  panelOpen: boolean;
  filterType: string;
  unsubscribeRealtime: (() => void) | null;

  initRealtime: (userRole?: string) => void;
  cleanupRealtime: () => void;
  fetchNotifications: (userRole?: string) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllRead: (userRole?: string) => Promise<void>;
  dismiss: (id: string) => Promise<void>;
  addRealtime: (notification: Notification) => void;
  togglePanel: () => void;
  setFilterType: (type: string) => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loading: false,
  panelOpen: false,
  filterType: 'all',
  unsubscribeRealtime: null,

  initRealtime: (userRole = 'ADMIN') => {
    // Prevent multiple subscriptions
    if (get().unsubscribeRealtime) return;

    const unsub = subscribeToNotifications(userRole, (newNotif: any) => {
      get().addRealtime(newNotif as Notification);
    });
    set({ unsubscribeRealtime: unsub });
  },

  cleanupRealtime: () => {
    const unsub = get().unsubscribeRealtime;
    if (unsub) {
      unsub();
      set({ unsubscribeRealtime: null });
    }
  },

  fetchNotifications: async (userRole = 'ADMIN') => {
    const filters: any = {};
    const { filterType } = get();
    if (filterType !== 'all') filters.type = filterType;

    set({ loading: true });
    try {
      const result = await getNotifications(userRole, filters);
      set({
        notifications: result.notifications as Notification[],
        unreadCount: result.unread_count,
        loading: false
      });
    } catch (error) {
      console.error('Failed to fetch notifications', error);
      set({ loading: false });
    }
  },

  markAsRead: async (id) => {
    // Predict UI update
    set(state => {
      const updated = state.notifications.map(n => n.id === id ? { ...n, is_read: true } : n);
      return { notifications: updated, unreadCount: Math.max(0, state.unreadCount - 1) };
    });
    
    // Background sync
    try {
      await markAsRead(id);
    } catch (err) {
      console.error(err);
      get().fetchNotifications(); // Reload on error
    }
  },

  markAllRead: async (userRole = 'ADMIN') => {
    set(state => ({
      notifications: state.notifications.map(n => ({ ...n, is_read: true })),
      unreadCount: 0,
    }));
    
    try {
      await markAllAsRead(userRole);
    } catch (err) {
      console.error(err);
      get().fetchNotifications(userRole);
    }
  },

  dismiss: async (id) => {
    const target = get().notifications.find(n => n.id === id);
    set(state => ({
      notifications: state.notifications.filter(n => n.id !== id),
      unreadCount: target && !target.is_read ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
    }));

    try {
      await dismissNotification(id);
    } catch (err) {
      console.error(err);
      get().fetchNotifications();
    }
  },

  addRealtime: (notification) => set(state => {
    // Check if correct filter
    if (state.filterType !== 'all' && state.filterType !== notification.type) {
      return { unreadCount: state.unreadCount + 1 };
    }
    
    // Determine where to insert based on severity
    const severityOrder: Record<string, number> = { critical: 0, warning: 1, info: 2, success: 3 };
    const newList = [notification, ...state.notifications].sort((a, b) => {
      const sa = severityOrder[a.severity] ?? 9;
      const sb = severityOrder[b.severity] ?? 9;
      if (sa !== sb) return sa - sb;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    return {
      notifications: newList.slice(0, 50), // keep max 50
      unreadCount: state.unreadCount + 1,
    };
  }),

  togglePanel: () => set(state => ({ panelOpen: !state.panelOpen })),
  
  setFilterType: (type) => {
    set({ filterType: type });
    // Trigger re-fetch for new filter
    get().fetchNotifications();
  },
}));
