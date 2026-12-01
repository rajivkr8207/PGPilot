import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  cancelElectricBillService,
  createElectricBillService,
  deleteElectricBillService,
  getElectricBillByIdService,
  getElectricBillsService,
  updateElectricBillService,
} from './electricBill.service.js';

export const createElectricBill = asyncHandler(async (req, res) => {
  const bill = await createElectricBillService(req.user, req.body);
  return res.status(201).json(new ApiResponse(201, bill, 'Electricity bill created successfully'));
});

export const getElectricBills = asyncHandler(async (req, res) => {
  const result = await getElectricBillsService(req.user, req.query);
  return res
    .status(200)
    .json(new ApiResponse(200, result, 'Electricity bills fetched successfully'));
});

export const getElectricBillById = asyncHandler(async (req, res) => {
  const bill = await getElectricBillByIdService(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, bill, 'Electricity bill fetched successfully'));
});

export const updateElectricBill = asyncHandler(async (req, res) => {
  const bill = await updateElectricBillService(req.params.id, req.user, req.body);
  return res.status(200).json(new ApiResponse(200, bill, 'Electricity bill updated successfully'));
});

export const cancelElectricBill = asyncHandler(async (req, res) => {
  const bill = await cancelElectricBillService(req.params.id, req.user);
  return res
    .status(200)
    .json(new ApiResponse(200, bill, 'Electricity bill cancelled successfully'));
});

export const deleteElectricBill = asyncHandler(async (req, res) => {
  await deleteElectricBillService(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, null, 'Electricity bill deleted successfully'));
});
