import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  createTenantComplaint,
  createTenantPaymentOrder,
  fetchTenantPortal,
  verifyTenantPayment,
} from '../tenantsThunk.js';

export function useTenantPortal() {
  const dispatch = useDispatch();
  const state = useSelector((root) => root.tenants);

  const loadPortal = useCallback(
    (force = false) => dispatch(fetchTenantPortal({ force })),
    [dispatch],
  );
  const submitComplaint = useCallback(
    (payload) => dispatch(createTenantComplaint(payload)).unwrap(),
    [dispatch],
  );
  const createPaymentOrder = useCallback(
    (payload) => dispatch(createTenantPaymentOrder(payload)).unwrap(),
    [dispatch],
  );
  const verifyPayment = useCallback(
    (payload) => dispatch(verifyTenantPayment(payload)).unwrap(),
    [dispatch],
  );

  return { ...state, loadPortal, submitComplaint, createPaymentOrder, verifyPayment };
}
