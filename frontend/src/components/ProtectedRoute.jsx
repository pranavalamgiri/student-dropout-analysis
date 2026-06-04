import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, token } = useAuth();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // If user is a student, redirect to student dashboard
    if (user.role === 'student') {
      return <Navigate to="/student/dashboard" replace />;
    }
    // If user is a teacher, redirect to admin dashboard
    if (user.role === 'teacher') {
      return <Navigate to="/dashboard" replace />;
    }
    // Fallback
    return <Navigate to="/login" replace />;
  }

  return children;
}
