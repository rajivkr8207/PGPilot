import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createPgService,
  deletePgService,
  getPgByIdService,
  getPgsService,
  updatePgService,
} from './pg.service.js';

export const createPg = asyncHandler(async (req, res) => {
  const pg = await createPgService(req.user, req.body);
  return res.status(201).json(new ApiResponse(201, pg, 'PG created successfully'));
});

export const getPgs = asyncHandler(async (req, res) => {
  const result = await getPgsService(req.user, req.query);
  return res.status(200).json(new ApiResponse(200, result, 'PGs fetched successfully'));
});

export const getPgById = asyncHandler(async (req, res) => {
  const pg = await getPgByIdService(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, pg, 'PG fetched successfully'));
});

export const updatePg = asyncHandler(async (req, res) => {
  const pg = await updatePgService(req.params.id, req.user, req.body);
  return res.status(200).json(new ApiResponse(200, pg, 'PG updated successfully'));
});

export const deletePg = asyncHandler(async (req, res) => {
  await deletePgService(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, null, 'PG deleted successfully'));
});
