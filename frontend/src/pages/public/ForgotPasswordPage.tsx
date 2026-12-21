import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, CheckCircle2, ArrowLeft, Inbox } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { Badge, Button, Card, Input, PasswordStrength } from '../../components/ui';
import { api, getApiErrorMessage } from '../../api/client';
import { useToast } from '../../contexts/ToastContext';

type Step = 'EMAIL' | 'CODE' | 'NEW_PASSWORD' | 'DONE';

export const ForgotPasswordPage: React.FC = () => {
  const toast = useToast();
  const [step, setStep] = useState<Step>('EMAIL');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');
  const [devPreview, setDevPreview] = useState<string | null>(null);

  const requestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/password/forgot', { email });
      setInfoMsg(data.message);
      setStep('CODE');
      api.get('/dev/mailbox', { params: { email } })
        .then((r) => setDevPreview(r.data.messages?.[0]?.textBody || null))
        .catch(() => setDevPreview(null));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/password/verify-code', { email, code });
      setResetToken(data.resetToken);
      setStep('NEW_PASSWORD');
      toast.success('Reset code verified.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await api.post('/auth/password/reset', { resetToken, newPassword, confirmPassword });
      setStep('DONE');
      toast.success('Password reset successfully.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14">
        <Card className="p-8 shadow-soft">
          {step === 'DONE' ? (
            <div className="text-center py-4">
              <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h1 className="text-2xl font-bold text-navy">Password Reset Successful</h1>
              <p className="text-sm text-slate-600 mt-2">Your password has been updated and all prior sessions were signed out.</p>
              <Link to="/login" className="block mt-6">
                <Button className="w-full" size="lg">Back to Login</Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                <KeyRound className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold text-navy">
                {step === 'EMAIL' ? 'Forgot Password' : step === 'CODE' ? 'Enter Reset Code' : 'Set New Password'}
              </h1>

              {step === 'EMAIL' && (
                <form onSubmit={requestCode} className="mt-4 space-y-4">
                  <p className="text-sm text-slate-600">Enter your registered email address and we&apos;ll send a single-use reset code.</p>
                  <Input label="Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@institution.edu" />
                  <Button type="submit" loading={busy} className="w-full" size="lg">Send Reset Code</Button>
                </form>
              )}

              {step === 'CODE' && (
                <form onSubmit={verifyCode} className="mt-4 space-y-4">
                  <p className="text-sm text-slate-600">{infoMsg || 'If an account exists for this email, a reset code has been sent.'}</p>
                  <Input
                    label="6-Digit Reset Code"
                    maxLength={6}
                    inputMode="numeric"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    className="text-center tracking-[0.45em] text-lg font-bold"
                    required
                  />
                  <Button type="submit" loading={busy} className="w-full" size="lg">Verify Code</Button>
                  {devPreview && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-amber-900 inline-flex items-center gap-1"><Inbox className="w-3.5 h-3.5" /> Local Dev Mailbox</span>
                        <Badge tone="amber">Dev Only</Badge>
                      </div>
                      <pre className="whitespace-pre-wrap text-[11px] font-mono text-amber-900">{devPreview}</pre>
                    </div>
                  )}
                </form>
              )}

              {step === 'NEW_PASSWORD' && (
                <form onSubmit={submitReset} className="mt-4 space-y-4">
                  <div>
                    <Input label="New Password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
                    <PasswordStrength password={newPassword} />
                  </div>
                  <Input label="Confirm New Password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                  <Button type="submit" loading={busy} className="w-full" size="lg">Reset Password</Button>
                </form>
              )}

              <Link to="/login" className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
              </Link>
            </>
          )}
        </Card>
      </div>
    </PublicLayout>
  );
};
