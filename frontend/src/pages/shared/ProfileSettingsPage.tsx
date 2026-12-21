import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { AppShellLayout } from '../../layouts/AppShellLayout';
import { Badge, Button, Card, Input, PageHeader, PasswordStrength } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api, getApiErrorMessage } from '../../api/client';

export const ProfileSettingsPage: React.FC = () => {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [institution, setInstitution] = useState(user?.institution || '');
  const [notifEnabled, setNotifEnabled] = useState(user?.notificationsEnabled ?? true);
  const [emailNotif, setEmailNotif] = useState(user?.emailNotificationsEnabled ?? true);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.put('/users/me', {
        fullName, institution, notificationsEnabled: notifEnabled, emailNotificationsEnabled: emailNotif,
      });
      await refreshUser();
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setChangingPass(true);
    try {
      await api.post('/auth/password/change', { currentPassword, newPassword, confirmPassword });
      toast.success('Password updated. Please log in again.');
      await logout();
      navigate('/login');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <AppShellLayout>
      <PageHeader title="Profile & Settings" subtitle="Manage your account details, notification preferences, and password." />
      <div className="grid lg:grid-cols-2 gap-6 max-w-4xl">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-navy">Account Profile</h2>
            <div className="flex items-center gap-2">
              <Badge tone={user?.role === 'ADMIN' ? 'amber' : user?.role === 'INSTRUCTOR' ? 'teal' : 'indigo'}>{user?.role}</Badge>
              {user?.emailVerified && <Badge tone="emerald"><ShieldCheck className="w-3 h-3" /> Verified</Badge>}
            </div>
          </div>
          <form onSubmit={saveProfile} className="space-y-4">
            <Input label="Email Address" value={user?.email || ''} disabled />
            <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            <Input label="Institution" value={institution} onChange={(e) => setInstitution(e.target.value)} />
            <div className="space-y-2 pt-1 text-sm text-slate-700">
              <label className="flex items-center gap-2.5">
                <input type="checkbox" checked={notifEnabled} onChange={(e) => setNotifEnabled(e.target.checked)} />
                In-app notifications
              </label>
              <label className="flex items-center gap-2.5">
                <input type="checkbox" checked={emailNotif} onChange={(e) => setEmailNotif(e.target.checked)} />
                Email notifications
              </label>
            </div>
            <Button type="submit" loading={savingProfile}>Save Profile</Button>
          </form>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-bold text-navy mb-4">Change Password</h2>
          <form onSubmit={changePassword} className="space-y-4">
            <Input label="Current Password" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
            <div>
              <Input label="New Password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
              <PasswordStrength password={newPassword} />
            </div>
            <Input label="Confirm New Password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
            <Button type="submit" variant="secondary" loading={changingPass}>Update Password</Button>
          </form>
        </Card>
      </div>
    </AppShellLayout>
  );
};
