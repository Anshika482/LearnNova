import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, XCircle, LogOut, RefreshCw } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { Badge, Button, Card } from '../../components/ui';
import { useAuth, getHomePathForUser } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

export const PendingApprovalPage: React.FC = () => {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const rejected = user?.status === 'REJECTED';

  const checkStatus = async () => {
    const u = await refreshUser();
    if (u && u.status === 'ACTIVE') {
      toast.success('Your instructor account has been approved!');
      navigate(getHomePathForUser(u), { replace: true });
    } else {
      toast.info(rejected ? 'Your application remains rejected.' : 'Still awaiting admin review.');
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-lg mx-auto px-4 py-16">
        <Card className="p-8 text-center shadow-soft">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 ${rejected ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'}`}>
            {rejected ? <XCircle className="w-7 h-7" /> : <Clock className="w-7 h-7" />}
          </div>
          <Badge tone={rejected ? 'red' : 'amber'} className="mb-3">
            {rejected ? 'Application Rejected' : 'Pending Admin Approval'}
          </Badge>
          <h1 className="text-2xl font-bold text-navy">
            {rejected ? 'Instructor Access Not Approved' : 'Email Verified — Awaiting Approval'}
          </h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            {rejected
              ? 'Your instructor access request was not approved by the platform administrator. Please reach out to your institution admin for more details.'
              : `Thank you, ${user?.fullName}. Your email is verified. An administrator will review your instructor request before you can create courses or generate AI quizzes.`}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {!rejected && (
              <Button onClick={checkStatus}>
                <RefreshCw className="w-4 h-4" /> Refresh Status
              </Button>
            )}
            <Button variant="outline" onClick={async () => { await logout(); navigate('/login'); }}>
              <LogOut className="w-4 h-4" /> Log Out
            </Button>
          </div>
        </Card>
      </div>
    </PublicLayout>
  );
};
