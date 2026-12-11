import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { clearOwnerError } from '../ownerSlice.js';
import {
  assignExistingManager,
  createAndAssignManager,
  createPg,
  fetchMyPgs,
  fetchOwnerManagers,
  fetchOwnerOverview,
  updateAssignmentStatus,
  updatePg,
} from '../ownerThunk.js';

export function useOwner() {
  const dispatch = useDispatch();
  const state = useSelector((root) => root.owner);

  const loadOverview = useCallback(() => dispatch(fetchOwnerOverview()).unwrap(), [dispatch]);
  const loadMyPgs = useCallback((params) => dispatch(fetchMyPgs(params)).unwrap(), [dispatch]);
  const addPg = useCallback((payload) => dispatch(createPg(payload)).unwrap(), [dispatch]);
  const editPg = useCallback(
    (pgId, payload) => dispatch(updatePg({ pgId, payload })).unwrap(),
    [dispatch],
  );
  const loadManagers = useCallback(
    (params) => dispatch(fetchOwnerManagers(params)).unwrap(),
    [dispatch],
  );
  const createManager = useCallback(
    (payload) => dispatch(createAndAssignManager(payload)).unwrap(),
    [dispatch],
  );
  const assignManager = useCallback(
    (payload) => dispatch(assignExistingManager(payload)).unwrap(),
    [dispatch],
  );
  const toggleAssignment = useCallback(
    (assignmentId, payload) =>
      dispatch(updateAssignmentStatus({ assignmentId, payload })).unwrap(),
    [dispatch],
  );
  const clearError = useCallback(() => dispatch(clearOwnerError()), [dispatch]);

  return {
    ...state,
    loadOverview,
    loadMyPgs,
    addPg,
    editPg,
    loadManagers,
    createManager,
    assignManager,
    toggleAssignment,
    clearError,
  };
}
