import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { clearOwnerPgs, clearSuperadminError } from '../superadminSlice.js';
import {
  createOwnerAccount,
  fetchAdminOverview,
  fetchManagers,
  fetchOwnerPgs,
  fetchOwners,
  fetchTenants,
  toggleAccountStatus,
} from '../superadminThunk.js';

export function useSuperAdmin() {
  const dispatch = useDispatch();
  const state = useSelector((root) => root.superadmin);

  const loadOverview = useCallback(() => dispatch(fetchAdminOverview()).unwrap(), [dispatch]);
  const loadOwners = useCallback((params) => dispatch(fetchOwners(params)).unwrap(), [dispatch]);
  const addOwner = useCallback(
    (payload) => dispatch(createOwnerAccount(payload)).unwrap(),
    [dispatch],
  );
  const updateAccountStatus = useCallback(
    (userId, payload) => dispatch(toggleAccountStatus({ userId, payload })).unwrap(),
    [dispatch],
  );
  const loadOwnerPgs = useCallback(
    (ownerId) => dispatch(fetchOwnerPgs(ownerId)).unwrap(),
    [dispatch],
  );
  const resetOwnerPgs = useCallback(() => dispatch(clearOwnerPgs()), [dispatch]);
  const loadManagers = useCallback(
    (params) => dispatch(fetchManagers(params)).unwrap(),
    [dispatch],
  );
  const loadTenants = useCallback((params) => dispatch(fetchTenants(params)).unwrap(), [dispatch]);
  const clearError = useCallback(() => dispatch(clearSuperadminError()), [dispatch]);

  return {
    ...state,
    loadOverview,
    loadOwners,
    addOwner,
    updateAccountStatus,
    loadOwnerPgs,
    resetOwnerPgs,
    loadManagers,
    loadTenants,
    clearError,
  };
}
