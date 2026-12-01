import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createRentService,
  deleteRentService,
  getRentByIdService,
  getRentsService,
  recordRentPaymentService,
  updateRentService,
  updateRentStatusService,
} from './rent.service.js';

const createRent = asyncHandler(async (req, res) => {
  const rent = await createRentService(req.user, req.body);

  return res.status(201).json(new ApiResponse(201, rent, 'Rent record created successfully'));
});

const getRents = asyncHandler(async (req, res) => {
  const result = await getRentsService(req.user, req.query);

  return res.status(200).json(new ApiResponse(200, result, 'Rent records fetched successfully'));
});

const getRentById = asyncHandler(async (req, res) => {
  const rent = await getRentByIdService(req.params.id, req.user);

  return res.status(200).json(new ApiResponse(200, rent, 'Rent record fetched successfully'));
});

const updateRent = asyncHandler(async (req, res) => {
  const rent = await updateRentService(req.params.id, req.user, req.body);

  return res.status(200).json(new ApiResponse(200, rent, 'Rent record updated successfully'));
});

const recordRentPayment = asyncHandler(async (req, res) => {
  const rent = await recordRentPaymentService(req.params.id, req.user, req.body);

  return res.status(200).json(new ApiResponse(200, rent, 'Rent payment recorded successfully'));
});

const updateRentStatus = asyncHandler(async (req, res) => {
  const rent = await updateRentStatusService(req.params.id, req.body.status, req.user);

  return res.status(200).json(new ApiResponse(200, rent, 'Rent status updated successfully'));
});

const deleteRent = asyncHandler(async (req, res) => {
  await deleteRentService(req.params.id, req.user);

  return res.status(200).json(new ApiResponse(200, null, 'Rent record deleted successfully'));
});

export {
  createRent,
  getRents,
  getRentById,
  updateRent,
  recordRentPayment,
  updateRentStatus,
  deleteRent,
};
