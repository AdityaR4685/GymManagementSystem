import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { LoadingState } from '@/components/feedback/StateViews';
import { AccessDeniedState } from '@/components/feedback/StateViews';
import type { UserRole } from '@/types/enums';

export const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}> = ({ children, allowedRoles }) => {
  const { isAuthenticated, isInitializing, user } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <LoadingState label="Verifying staff session…" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <AccessDeniedState
        title="Owner Access Required"
        description={`This module requires ${allowedRoles.join(' or ')} permissions. Your active account role is ${user.role}.`}
      />
    );
  }

  return <>{children}</>;
};
