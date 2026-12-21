import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth, getHomePathForUser } from '../contexts/AuthContext';
import { Role } from '../types';
import { Skeleton } from '../components/ui';

export const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  roles?: Role[];
  allowUnverified?: boolean;
  allowPendingApproval?: boolean;
}> = ({ children, roles, allowUnverified = false, allowPendingApproval = false }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="p-10 max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (!allowUnverified && (!user.emailVerified || user.status === 'PENDING_EMAIL_VERIFICATION')) {
    return <Navigate to="/verify-email" replace />;
  }

  if (!allowPendingApproval && (user.status === 'PENDING_INSTRUCTOR_APPROVAL' || user.status === 'REJECTED')) {
    return <Navigate to="/pending-approval" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={getHomePathForUser(user)} replace />;
  }

  return <>{children}</>;
};
