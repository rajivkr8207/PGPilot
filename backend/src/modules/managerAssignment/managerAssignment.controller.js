import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createManagerAssignmentService,
  getManagerAssignmentByIdService,
  getManagerAssignmentsService,
  updateManagerAssignmentService,
} from './managerAssignment.service.js';

export const createManagerAssignment = asyncHandler(async (req, res) => {
  const assignment = await createManagerAssignmentService(req.user, req.body);
  return res.status(201).json(new ApiResponse(201, assignment, 'Manager assigned successfully'));
});

export const getManagerAssignments = asyncHandler(async (req, res) => {
  const result = await getManagerAssignmentsService(req.user, req.query);
  return res
    .status(200)
    .json(new ApiResponse(200, result, 'Manager assignments fetched successfully'));
});

export const getManagerAssignmentById = asyncHandler(async (req, res) => {
  const assignment = await getManagerAssignmentByIdService(req.params.id, req.user);
  return res
    .status(200)
    .json(new ApiResponse(200, assignment, 'Manager assignment fetched successfully'));
});

export const updateManagerAssignment = asyncHandler(async (req, res) => {
  const assignment = await updateManagerAssignmentService(req.params.id, req.user, req.body);
  return res
    .status(200)
    .json(new ApiResponse(200, assignment, 'Manager assignment updated successfully'));
});
