import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ROLES } from '../../../constants/roles.js';
import { clearAuthError } from '../authSlice.js';
import { changePassword, loginUser, logoutUser, updateAvatar } from '../authThunk.js';

const ROLE_DASHBOARDS = {
  [ROLES.SUPER_ADMIN]: '/superadmin/dashboard',
  [ROLES.PG_OWNER]: '/owner/dashboard',
  [ROLES.PG_MANAGER]: '/manager/dashboard',
  [ROLES.TENANT]: '/tenant/dashboard',
};

export function useAuth() {
  const dispatch = useDispatch();
  const { user, status, actionLoading, error } = useSelector((state) => state.auth);

  const login = useCallback(
    (credentials) => dispatch(loginUser(credentials)).unwrap(),
    [dispatch],
  );

  const logout = useCallback(() => dispatch(logoutUser()).unwrap(), [dispatch]);

  const updatePassword = useCallback(
    (payload) => dispatch(changePassword(payload)).unwrap(),
    [dispatch],
  );

  const uploadAvatar = useCallback(
    (file) => dispatch(updateAvatar(file)).unwrap(),
    [dispatch],
  );

  const clearError = useCallback(() => dispatch(clearAuthError()), [dispatch]);

  return {
    user,
    status,
    actionLoading,
    error,
    isAuthenticated: Boolean(user) && status === 'authenticated',
    isChecking: status === 'checking',
    roleDashboardPath: user?.role ? ROLE_DASHBOARDS[user.role] || '/profile' : '/login',
    login,
    logout,
    updatePassword,
    uploadAvatar,
    clearError,
  };
}
