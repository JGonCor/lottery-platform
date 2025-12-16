import { StateCreator } from 'zustand';
import type { AppStore, NotificationMessage, NotificationSlice as NotificationSliceInterface } from '../types';

// Re-export the interface from types
export type { NotificationSliceInterface as NotificationSlice };

export const createNotificationSlice: StateCreator<
  AppStore,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  NotificationSliceInterface
> = (set, get) => ({
  notifications: [],

  addNotification: (notification) => {
    const newNotification: NotificationMessage = {
      ...notification,
      id: `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      duration: notification.duration || 5000,
    };

    set(
      (state) => ({
        notifications: [...state.notifications, newNotification],
      }),
      false,
      'notifications/addNotification'
    );

    // Auto-remove notification after duration
    if (newNotification.duration && newNotification.duration > 0) {
      setTimeout(() => {
        get().removeNotification(newNotification.id);
      }, newNotification.duration);
    }
  },

  removeNotification: (id) =>
    set(
      (state) => ({
        notifications: state.notifications.filter((n) => n.id !== id),
      }),
      false,
      'notifications/removeNotification'
    ),

  clearNotifications: () =>
    set(
      { notifications: [] },
      false,
      'notifications/clearNotifications'
    ),

  // Helper methods for common notification types
  addSuccessNotification: (message, duration = 5000) => {
    get().addNotification({
      type: 'success',
      title: 'Éxito',
      message,
      duration,
    });
  },

  addErrorNotification: (message, duration = 8000) => {
    get().addNotification({
      type: 'error',
      title: 'Error',
      message,
      duration,
    });
  },

  addWarningNotification: (message, duration = 6000) => {
    get().addNotification({
      type: 'warning',
      title: 'Advertencia',
      message,
      duration,
    });
  },

  addInfoNotification: (message, duration = 4000) => {
    get().addNotification({
      type: 'info',
      title: 'Información',
      message,
      duration,
    });
  },
});
