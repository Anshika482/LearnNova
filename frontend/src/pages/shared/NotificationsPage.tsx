import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, EmptyState, PageHeader, Skeleton } from '../../components/ui';
import { api, getApiErrorMessage } from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { NotificationItem } from '../../types';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get('/notifications')
      .then((r) => setItems(r.data.items || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const markRead = async (n: NotificationItem) => {
    try {
      await api.patch(`/notifications/${n.id}/read`);
      setItems((prev) => prev.map((x) => x.id === n.id ? { ...x, read: true } : x));
      if (n.linkUrl) navigate(n.linkUrl);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  const markAll = async () => {
    try {
      await api.post('/notifications/read-all');
      setItems((prev) => prev.map((x) => ({ ...x, read: true })));
      toast.success('All notifications marked as read.');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <AppShellLayout>
      <PageHeader
        title="Notifications"
        subtitle="Stay up to date with enrollments, assessments, document processing, and approvals."
        action={
          items.some((i) => !i.read) && (
            <Button variant="outline" size="sm" onClick={markAll}>
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </Button>
          )
        }
      />
      {loading ? (
        <Skeleton className="h-56 rounded-2xl" />
      ) : items.length === 0 ? (
        <EmptyState icon={<Bell className="w-6 h-6" />} title="No notifications yet" description="You'll receive alerts here when important events happen." />
      ) : (
        <div className="space-y-3 max-w-3xl">
          {items.map((n) => (
            <Card
              key={n.id}
              className={`p-4 cursor-pointer transition hover:border-indigo-300 ${!n.read ? 'bg-indigo-50/40 border-indigo-200' : ''}`}
            >
              <button type="button" onClick={() => markRead(n)} className="w-full text-left flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-navy">{n.title}</span>
                    {!n.read && <Badge tone="indigo">New</Badge>}
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{n.message}</p>
                  <p className="text-[11px] text-slate-400 mt-1.5">{new Date(n.createdAt).toLocaleString()}</p>
                </div>
              </button>
            </Card>
          ))}
        </div>
      )}
    </AppShellLayout>
  );
};
