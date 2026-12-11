import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchComplaints, updateComplaint } from '../complaintsThunk.js';

export function useComplaints() {
  const dispatch = useDispatch();
  const state = useSelector((root) => root.complaints);

  const loadComplaints = useCallback(
    (params) => dispatch(fetchComplaints(params)).unwrap(),
    [dispatch],
  );
  const editComplaint = useCallback(
    (complaintId, payload) => dispatch(updateComplaint({ complaintId, payload })).unwrap(),
    [dispatch],
  );

  return { ...state, loadComplaints, editComplaint };
}
