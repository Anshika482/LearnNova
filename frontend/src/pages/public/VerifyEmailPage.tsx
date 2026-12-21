import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MailCheck, RefreshCw, Edit3, Inbox } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { Button, Card, Input, Badge } from '../../components/ui';
import { useAuth, getHomePathForUser } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, getApiErrorMessage } from '../../api/client';

export const VerifyEmailPage: React.FC = () => {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [sentOnce, setSentOnce] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [expMinutes, setExpMinutes] = useState(10);
  const [editingEmail, setEditingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [devMessages, setDevMessages] = useState<{ subject: string; textBody: string; sentAt: string }[] | null>(null);

  const targetEmail = user?.pendingEmail || user?.email || '';

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  useEffect(() => {
    if (user?.emailVerified && !user.pendingEmail) {
      navigate(getHomePathForUser(user), { replace: true });
    }
  }, [user, navigate]);

  const sendCode = async () => {
    setSending(true);
    try {
      const { data } = await api.post('/auth/email/send-code');
      setSentOnce(true);
      setCooldown(data.resendCooldownSeconds || 60);
      setExpMinutes(data.expirationMinutes || 10);
      toast.success(data.message);
      // Optionally check local dev mailbox (only exists when explicitly enabled outside prod)
      api.get('/dev/mailbox', { params: { email: data.email } })
        .then((r) => setDevMessages(r.data.messages || []))
        .catch(() => setDevMessages(null));
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) {
      toast.error('Please enter the 6-digit verification code.');
      return;
    }
    setVerifying(true);
    try {
      await api.post('/auth/email/verify', { code: code.trim() });
      const updated = await refreshUser();
      toast.success('Email verified successfully!');
      if (updated) navigate(getHomePathForUser(updated), { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setVerifying(false);
    }
  };

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/auth/email/change', { newEmail });
      await refreshUser();
      setEditingEmail(false);
      setNewEmail('');
      setSentOnce(false);
      setCooldown(0);
      toast.success('Email updated. Please request a new verification code.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14">
        <Card className="p-8 shadow-soft">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
            <MailCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-navy">Verify your Email</h1>
          <p className="text-sm text-slate-600 mt-1.5">
            We&apos;ll send a single-use 6-digit code to:
          </p>
          <div className="mt-2 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-sm font-semibold text-navy truncate">{targetEmail}</span>
            <button
              type="button"
              onClick={() => setEditingEmail((v) => !v)}
              className="text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5" /> Change
            </button>
          </div>

          {editingEmail && (
            <form onSubmit={handleChangeEmail} className="mt-3 p-3 rounded-xl bg-indigo-50/50 border border-indigo-100 space-y-2">
              <Input type="email" placeholder="new-email@example.com" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required />
              <div className="flex gap-2">
                <Button type="submit" size="sm">Update Email</Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setEditingEmail(false)}>Cancel</Button>
              </div>
            </form>
          )}

          <div className="mt-5">
            <Button
              type="button"
              variant={sentOnce ? 'outline' : 'primary'}
              onClick={sendCode}
              loading={sending}
              disabled={cooldown > 0}
              className="w-full"
            >
              <RefreshCw className="w-4 h-4" />
              {cooldown > 0 ? `Resend Code (${cooldown}s)` : sentOnce ? 'Resend Code' : 'Send Verification Code'}
            </Button>
            <p className="text-[11px] text-slate-500 mt-2 text-center">
              Codes expire after {expMinutes} minutes and are invalidated if a new code is issued.
            </p>
          </div>

          <form onSubmit={handleVerify} className="mt-6 pt-6 border-t border-slate-100 space-y-4">
            <Input
              label="6-Digit Verification Code"
              placeholder="000000"
              maxLength={6}
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              className="text-center tracking-[0.45em] text-lg font-bold"
            />
            <Button type="submit" loading={verifying} className="w-full" size="lg">
              Verify Email
            </Button>
          </form>

          {devMessages && devMessages.length > 0 && (
            <div className="mt-6 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-amber-900 inline-flex items-center gap-1.5">
                  <Inbox className="w-3.5 h-3.5" /> Local Dev Mailbox
                </span>
                <Badge tone="amber">Dev Only</Badge>
              </div>
              <pre className="whitespace-pre-wrap text-[11px] text-amber-900 font-mono leading-relaxed">
                {devMessages[0].textBody}
              </pre>
            </div>
          )}

          <button
            type="button"
            onClick={async () => { await logout(); navigate('/login'); }}
            className="mt-5 w-full text-xs text-slate-500 hover:text-navy"
          >
            Sign out and use another account
          </button>
        </Card>
      </div>
    </PublicLayout>
  );
};
