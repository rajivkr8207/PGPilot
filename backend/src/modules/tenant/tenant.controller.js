import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createTenantService,
  getMyTenantProfileService,
  getTenantByIdService,
  getTenantsService,
  transferTenantService,
  updateTenantService,
} from './tenant.service.js';

export const createTenant = asyncHandler(async (req, res) => {
  console.log(req.body);
  const tenant = await createTenantService(req.user, req.body);
  return res.status(201).json(new ApiResponse(201, tenant, 'Tenant checked in successfully'));
});

export const getTenants = asyncHandler(async (req, res) => {
  const result = await getTenantsService(req.user, req.query);
  return res.status(200).json(new ApiResponse(200, result, 'Tenants fetched successfully'));
});

export const getTenantById = asyncHandler(async (req, res) => {
  const tenant = await getTenantByIdService(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, tenant, 'Tenant fetched successfully'));
});

export const getMyTenantProfile = asyncHandler(async (req, res) => {
  const tenant = await getMyTenantProfileService(req.user);
  return res.status(200).json(new ApiResponse(200, tenant, 'Tenant profile fetched successfully'));
});

export const updateTenant = asyncHandler(async (req, res) => {
  const tenant = await updateTenantService(req.params.id, req.user, req.body);
  return res.status(200).json(new ApiResponse(200, tenant, 'Tenant updated successfully'));
});

export const transferTenant = asyncHandler(async (req, res) => {
  const tenant = await transferTenantService(req.params.id, req.user, req.body);
  return res.status(200).json(new ApiResponse(200, tenant, 'Tenant transferred successfully'));
});
