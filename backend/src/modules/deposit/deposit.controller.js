import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createDepositService,
  getDepositByIdService,
  getDepositsService,
  getDepositTransactionsService,
  recordDepositPaymentService,
  settleDepositService,
} from './deposit.service.js';

export const createDeposit = asyncHandler(async (req, res) => {
  const deposit = await createDepositService(req.user, req.body);
  return res.status(201).json(new ApiResponse(201, deposit, 'Deposit created successfully'));
});

export const getDeposits = asyncHandler(async (req, res) => {
  const result = await getDepositsService(req.user, req.query);
  return res.status(200).json(new ApiResponse(200, result, 'Deposits fetched successfully'));
});

export const getDepositById = asyncHandler(async (req, res) => {
  const deposit = await getDepositByIdService(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, deposit, 'Deposit fetched successfully'));
});

export const recordDepositPayment = asyncHandler(async (req, res) => {
  const deposit = await recordDepositPaymentService(req.params.id, req.user, req.body);
  return res
    .status(200)
    .json(new ApiResponse(200, deposit, 'Deposit payment recorded successfully'));
});

export const getDepositTransactions = asyncHandler(async (req, res) => {
  const transactions = await getDepositTransactionsService(req.params.id, req.user);
  return res
    .status(200)
    .json(new ApiResponse(200, transactions, 'Deposit transactions fetched successfully'));
});

export const settleDeposit = asyncHandler(async (req, res) => {
  const deposit = await settleDepositService(req.params.id, req.user, req.body);
  return res.status(200).json(new ApiResponse(200, deposit, 'Deposit settled successfully'));
});
