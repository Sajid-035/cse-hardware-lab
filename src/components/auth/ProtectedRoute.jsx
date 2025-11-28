import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function ProtectedRoute({ children, allowedRoles }) {
  const { currentUser, userRole } = useAuth();

  if (!currentUser) {
    return <Navigate to="/login" />;
  }

  if (allowedRoles && userRole && !allowedRoles.includes(userRole.role)) {
    return <Navigate to="/" />;
  }

  return children;
}

export default ProtectedRoute;