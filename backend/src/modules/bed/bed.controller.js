import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createBedService,
  deleteBedService,
  getBedByIdService,
  getBedsService,
  updateBedService,
} from './bed.service.js';

export const createBed = asyncHandler(async (req, res) => {
  const bed = await createBedService(req.user, req.body);
  return res.status(201).json(new ApiResponse(201, bed, 'Bed created successfully'));
});

export const getBeds = asyncHandler(async (req, res) => {
  const result = await getBedsService(req.user, req.query);
  return res.status(200).json(new ApiResponse(200, result, 'Beds fetched successfully'));
});

export const getBedById = asyncHandler(async (req, res) => {
  const bed = await getBedByIdService(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, bed, 'Bed fetched successfully'));
});

export const updateBed = asyncHandler(async (req, res) => {
  const bed = await updateBedService(req.params.id, req.user, req.body);
  return res.status(200).json(new ApiResponse(200, bed, 'Bed updated successfully'));
});

export const deleteBed = asyncHandler(async (req, res) => {
  await deleteBedService(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, null, 'Bed deleted successfully'));
});
