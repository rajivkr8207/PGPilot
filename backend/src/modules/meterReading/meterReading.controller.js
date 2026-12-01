import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createMeterReadingService,
  deleteMeterReadingService,
  getMeterReadingByIdService,
  getMeterReadingsService,
  updateMeterReadingService,
} from './meterReading.service.js';

export const createMeterReading = asyncHandler(async (req, res) => {
  const reading = await createMeterReadingService(req.user, req.body);
  return res.status(201).json(new ApiResponse(201, reading, 'Meter reading recorded successfully'));
});

export const getMeterReadings = asyncHandler(async (req, res) => {
  const result = await getMeterReadingsService(req.user, req.query);
  return res.status(200).json(new ApiResponse(200, result, 'Meter readings fetched successfully'));
});

export const getMeterReadingById = asyncHandler(async (req, res) => {
  const reading = await getMeterReadingByIdService(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, reading, 'Meter reading fetched successfully'));
});

export const updateMeterReading = asyncHandler(async (req, res) => {
  const reading = await updateMeterReadingService(req.params.id, req.user, req.body);
  return res.status(200).json(new ApiResponse(200, reading, 'Meter reading updated successfully'));
});

export const deleteMeterReading = asyncHandler(async (req, res) => {
  await deleteMeterReadingService(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, null, 'Meter reading deleted successfully'));
});
