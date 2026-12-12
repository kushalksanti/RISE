import React from 'react';
import {
  Bell,
  CheckCheck,
  X,
  Info,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Video,
} from 'lucide-react';
import { NotificationItem } from '../../types/database';
import { db } from '../../lib/supabase';
import { formatDate } from '../../lib/utils';

interface NotificationDropdownProps {
  notifications: NotificationItem[];
  onClose: () => void;
  currentUserId?: string;
  onNavigate: (tab: any, connectionId?: string) => void;
}

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({
  notifications,
  onClose,
  currentUserId,
  onNavigate,
}) => {
  const handleMarkAllRead = () => {
    db.markAllNotificationsAsRead(currentUserId);
  };

  const handleNotificationClick = (item: NotificationItem) => {
    db.markNotificationAsRead(item.id);
    const user = db.getCurrentUser();
    const role = user?.profile?.role;
    const targetDashboard =
      role === 'student'
        ? 'student-dashboard'
        : role === 'alumni'
        ? 'alumni-dashboard'
        : role === 'admin' || role === 'faculty'
        ? 'admin-dashboard'
        : null;

    if (targetDashboard) {
      onNavigate(targetDashboard, item.connection_id);
    }
  };

  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'message':
        return <MessageSquare className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />;
      case 'call':
        return <Video className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />;
      case 'approval':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />;
      case 'request':
        return <Bell className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />;
      case 'rejection':
      case 'system':
        return <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />;
      default:
        return <Info className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />;
    }
  };

  return (
    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 animate-in fade-in zoom-in-95">
      <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-blue-600" />
          <span className="font-semibold text-slate-900 text-sm">Notifications</span>
          <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
            {notifications.filter((n) => !n.is_read).length} new
          </span>
        </div>
        <div className="flex items-center gap-2">
          {notifications.length > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium transition"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all read
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-200 rounded-md text-slate-500 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
        {notifications.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-sm">
            <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p>No notifications yet</p>
          </div>
        ) : (
          notifications.map((item) => (
            <div
              key={item.id}
              onClick={() => handleNotificationClick(item)}
              className={`p-3.5 flex items-start gap-3 transition cursor-pointer hover:bg-slate-50 ${
                !item.is_read ? 'bg-blue-50/60' : ''
              }`}
            >
              {getIcon(item.type)}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <h4 className="text-xs font-semibold text-slate-900 truncate">{item.title}</h4>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap">
                    {formatDate(item.created_at)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{item.message}</p>
                {item.connection_id && (
                  <span className="mt-1 inline-block text-[10px] font-bold text-indigo-600">
                    Click to open conversation →
                  </span>
                )}
              </div>
              {!item.is_read && (
                <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 self-center" />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
