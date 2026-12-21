import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, ShieldCheck, BookOpen, FileText, ClipboardCheck, CheckCircle2, XCircle, RotateCcw,
} from 'lucide-react';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Select, Skeleton, StatCard, Textarea } from '../../components/ui';
import { api, getApiErrorMessage } from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { AuditLogEntry, InstructorApprovalRequest, User } from '../../types';

export const AdminDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);

  const load = () => {
    setLoading(true);
    api.get('/admin/stats')
      .then((r) => setStats(r.data))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const resetDemo = async () => {
    setResetting(true);
    try {
      await api.post('/demo/reset');
      toast.success('Demo dataset reset to its clean initial state.');
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setResetting(false);
    }
  };

  return (
    <AppShellLayout>
      <PageHeader
        title="Admin Dashboard"
        subtitle="Platform-level statistics, instructor approvals, user management, and audit logs."
        action={
          <div className="flex gap-2">
            <Link to="/admin/instructor-requests"><Button size="sm"><ShieldCheck className="w-4 h-4" /> Review Approvals</Button></Link>
            {user?.demo && (
              <Button variant="outline" size="sm" loading={resetting} onClick={resetDemo}>
                <RotateCcw className="w-4 h-4" /> Reset Demo Data
              </Button>
            )}
          </div>
        }
      />

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4"><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /></div>
      ) : !stats ? (
        <Card className="p-8 text-center text-slate-500">Unable to load admin statistics.</Card>
      ) : (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard label="Students" value={stats.students} icon={<Users className="w-5 h-5" />} accent="indigo" />
            <StatCard label="Instructors" value={stats.instructors} icon={<ShieldCheck className="w-5 h-5" />} accent="teal" />
            <StatCard label="Pending Approvals" value={stats.pendingApprovals} icon={<ShieldCheck className="w-5 h-5" />} accent="amber" />
            <StatCard label="Published Courses" value={stats.publishedCourses} icon={<BookOpen className="w-5 h-5" />} accent="violet" />
            <StatCard label="Attempts" value={stats.totalAttempts} icon={<ClipboardCheck className="w-5 h-5" />} accent="cyan" />
          </div>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-navy">Recent Audit Activity</h2>
              <Link to="/admin/audit-logs" className="text-xs font-semibold text-indigo-600 hover:underline">View all →</Link>
            </div>
            <div className="space-y-2.5">
              {(stats.recentActivity || []).slice(0, 8).map((log: AuditLogEntry) => (
                <div key={log.id} className="p-3 rounded-xl bg-surface border border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <Badge tone="indigo">{log.action}</Badge>
                    <span className="ml-2 text-navy font-medium">{log.details}</span>
                  </div>
                  <span className="text-slate-400">{log.actorEmail || 'system'} · {new Date(log.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </AppShellLayout>
  );
};

export const AdminInstructorRequestsPage: React.FC = () => {
  const toast = useToast();
  const [list, setList] = useState<InstructorApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState<{ item: InstructorApprovalRequest; action: 'approve' | 'reject' } | null>(null);
  const [note, setNote] = useState('');

  const load = () => {
    setLoading(true);
    api.get<InstructorApprovalRequest[]>('/admin/instructor-requests')
      .then((r) => setList(r.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const submitReview = async () => {
    if (!reviewing) return;
    try {
      await api.post(`/admin/instructor-requests/${reviewing.item.id}/${reviewing.action}`, { note });
      toast.success(`Instructor request ${reviewing.action}d.`);
      setReviewing(null);
      setNote('');
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <AppShellLayout>
      <PageHeader title="Instructor Approval Requests" subtitle="Verify and approve or reject faculty applications before granting authoring access." />
      {loading ? (
        <Skeleton className="h-56 rounded-2xl" />
      ) : list.length === 0 ? (
        <EmptyState icon={<ShieldCheck className="w-6 h-6" />} title="No instructor applications" description="Pending requests will appear here after instructors verify their email." />
      ) : (
        <div className="space-y-4">
          {list.map((r) => (
            <Card key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-navy">{r.fullName}</h3>
                  <Badge tone={r.status === 'APPROVED' ? 'emerald' : r.status === 'REJECTED' ? 'red' : 'amber'}>{r.status}</Badge>
                </div>
                <p className="text-sm text-slate-600 mt-0.5">{r.email}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {r.institution || 'No institution'} {r.instructorCode ? `· ID: ${r.instructorCode}` : ''}
                </p>
                {r.reviewNote && <p className="text-xs text-slate-600 mt-1.5 italic">Note: {r.reviewNote}</p>}
              </div>
              {r.status === 'PENDING' && (
                <div className="flex gap-2 shrink-0">
                  <Button variant="teal" size="sm" onClick={() => { setReviewing({ item: r, action: 'approve' }); setNote(''); }}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => { setReviewing({ item: r, action: 'reject' }); setNote(''); }}>
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!reviewing} onClose={() => setReviewing(null)} title={`${reviewing?.action === 'approve' ? 'Approve' : 'Reject'} Instructor Application`}>
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            {reviewing?.action === 'approve'
              ? `Grant instructor access to ${reviewing.item.fullName} (${reviewing.item.email})?`
              : `Provide a reason for rejecting ${reviewing?.item.fullName}'s application:`}
          </p>
          <Textarea label="Reviewer Note / Reason" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReviewing(null)}>Cancel</Button>
            <Button variant={reviewing?.action === 'approve' ? 'teal' : 'danger'} onClick={submitReview}>
              Confirm {reviewing?.action === 'approve' ? 'Approval' : 'Rejection'}
            </Button>
          </div>
        </div>
      </Modal>
    </AppShellLayout>
  );
};

export const AdminUsersPage: React.FC = () => {
  const toast = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (q.trim()) params.q = q.trim();
    if (role) params.role = role;
    api.get('/admin/users', { params })
      .then((r) => setUsers(r.data.content || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [q, role]);

  const toggleStatus = async (u: User) => {
    const next = u.status === 'DISABLED' ? 'ACTIVE' : 'DISABLED';
    try {
      await api.patch(`/admin/users/${u.id}/status`, { status: next });
      toast.success(`Updated ${u.fullName} to ${next}.`);
      load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <AppShellLayout>
      <PageHeader title="User Management" subtitle="Inspect accounts and manage status within your isolated environment." />
      <div className="grid sm:grid-cols-2 gap-3 mb-6">
        <Input placeholder="Search by name or email..." value={q} onChange={(e) => setQ(e.target.value)} />
        <Select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All Roles</option>
          <option value="STUDENT">Student</option>
          <option value="INSTRUCTOR">Instructor</option>
          <option value="ADMIN">Admin</option>
        </Select>
      </div>
      {loading ? <Skeleton className="h-56 rounded-2xl" /> : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3.5 font-semibold text-navy">{u.fullName}</td>
                  <td className="px-5 py-3.5 text-slate-600">{u.email}</td>
                  <td className="px-5 py-3.5"><Badge tone={u.role === 'ADMIN' ? 'amber' : u.role === 'INSTRUCTOR' ? 'teal' : 'indigo'}>{u.role}</Badge></td>
                  <td className="px-5 py-3.5"><Badge tone={u.status === 'ACTIVE' ? 'emerald' : u.status === 'DISABLED' ? 'red' : 'amber'}>{u.status}</Badge></td>
                  <td className="px-5 py-3.5 text-right">
                    {u.role !== 'ADMIN' && (
                      <Button variant="outline" size="sm" onClick={() => toggleStatus(u)}>
                        {u.status === 'DISABLED' ? 'Re-enable' : 'Disable'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </AppShellLayout>
  );
};

export const AdminAuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/audit-logs')
      .then((r) => setLogs(r.data.content || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShellLayout>
      <PageHeader title="Audit Activity" subtitle="Chronological log of authentication, authoring, and administrative actions." />
      {loading ? <Skeleton className="h-64 rounded-2xl" /> : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Actor</th>
                <th className="px-5 py-3">Details</th>
                <th className="px-5 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-5 py-3"><Badge tone="indigo">{l.action}</Badge></td>
                  <td className="px-5 py-3 text-xs text-slate-600">{l.actorEmail || 'system'} ({l.actorRole || '—'})</td>
                  <td className="px-5 py-3 text-slate-700">{l.details}</td>
                  <td className="px-5 py-3 text-xs text-slate-500 whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </AppShellLayout>
  );
};

export const AdminSettingsPage: React.FC = () => {
  const toast = useToast();
  const [settings, setSettings] = useState<{ key: string; value: string; description: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/settings').then((r) => setSettings(r.data)).finally(() => setLoading(false));
  }, []);

  const save = async (key: string, value: string) => {
    try {
      await api.put(`/admin/settings/${key}`, { value });
      toast.success(`Saved setting "${key}".`);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  return (
    <AppShellLayout>
      <PageHeader title="Platform Settings" subtitle="Manage global defaults for Learnova." />
      {loading ? <Skeleton className="h-56 rounded-2xl" /> : (
        <div className="space-y-4 max-w-2xl">
          {settings.map((s, idx) => (
            <Card key={s.key} className="p-5 flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <Input
                  label={s.key}
                  hint={s.description}
                  value={s.value}
                  onChange={(e) => {
                    const copy = [...settings];
                    copy[idx] = { ...s, value: e.target.value };
                    setSettings(copy);
                  }}
                />
              </div>
              <Button size="sm" onClick={() => save(s.key, s.value)}>Save</Button>
            </Card>
          ))}
        </div>
      )}
    </AppShellLayout>
  );
};
