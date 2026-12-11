import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { checkInTenant, fetchTenantsList, transferTenant, updateTenantStatus } from '../tenantsThunk.js';

export function useTenants() {
  const dispatch = useDispatch();
  const state = useSelector((root) => root.tenants);

  const loadTenants = useCallback((params) => dispatch(fetchTenantsList(params)).unwrap(), [dispatch]);
  const addTenant = useCallback((payload) => dispatch(checkInTenant(payload)).unwrap(), [dispatch]);
  const editTenant = useCallback(
    (tenantId, payload) => dispatch(updateTenantStatus({ tenantId, payload })).unwrap(),
    [dispatch],
  );
  const moveTenant = useCallback(
    (tenantId, payload) => dispatch(transferTenant({ tenantId, payload })).unwrap(),
    [dispatch],
  );

  return { ...state, loadTenants, addTenant, editTenant, moveTenant };
}
