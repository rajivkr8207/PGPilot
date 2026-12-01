import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createComplaintService,
  getComplaintByIdService,
  getComplaintsService,
  updateComplaintService,
} from './Complaint.service.js';

export const createComplaint = asyncHandler(async (req, res) => {
  const complaint = await createComplaintService(req.user, req.body);
  return res.status(201).json(new ApiResponse(201, complaint, 'Complaint submitted successfully'));
});

export const getComplaints = asyncHandler(async (req, res) => {
  const result = await getComplaintsService(req.user, req.query);
  return res.status(200).json(new ApiResponse(200, result, 'Complaints fetched successfully'));
});

export const getComplaintById = asyncHandler(async (req, res) => {
  const complaint = await getComplaintByIdService(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, complaint, 'Complaint fetched successfully'));
});

export const updateComplaint = asyncHandler(async (req, res) => {
  const complaint = await updateComplaintService(req.params.id, req.user, req.body);
  return res.status(200).json(new ApiResponse(200, complaint, 'Complaint updated successfully'));
});
