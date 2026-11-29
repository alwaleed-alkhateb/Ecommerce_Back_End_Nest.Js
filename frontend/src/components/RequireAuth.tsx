import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface Props {
  children: ReactNode;
  /** When set, signed-in users with a different role are sent home. */
  role?: string;
}

/** Sends signed-out visitors to /login and brings them back afterwards. */
export default function RequireAuth({ children, role }: Props) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}
