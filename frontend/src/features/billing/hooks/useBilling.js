import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  createElectricBillRecord,
  createMeterReadingRecord,
  createRentRecord,
  fetchBillingData,
  payRentRecord,
  recordManualPayment,
} from '../billingThunk.js';

export function useBilling() {
  const dispatch = useDispatch();
  const state = useSelector((root) => root.billing);

  const loadBilling = useCallback((params) => dispatch(fetchBillingData(params)).unwrap(), [dispatch]);
  const addRent = useCallback((payload) => dispatch(createRentRecord(payload)).unwrap(), [dispatch]);
  const payRent = useCallback(
    (rentId, payload) => dispatch(payRentRecord({ rentId, payload })).unwrap(),
    [dispatch],
  );
  const addMeterReading = useCallback(
    (payload) => dispatch(createMeterReadingRecord(payload)).unwrap(),
    [dispatch],
  );
  const addElectricBill = useCallback(
    (payload) => dispatch(createElectricBillRecord(payload)).unwrap(),
    [dispatch],
  );
  const addPayment = useCallback(
    (payload) => dispatch(recordManualPayment(payload)).unwrap(),
    [dispatch],
  );

  return { ...state, loadBilling, addRent, payRent, addMeterReading, addElectricBill, addPayment };
}
