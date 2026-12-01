import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createOrganizationService,
  getAllOrganizationsService,
  getMyOrganizationService,
  getOrganizationByIdService,
  updateMyOrganizationService,
  updateOrganizationStatusService,
} from './organization.service.js';

const getMyOrganization = asyncHandler(async (req, res) => {
  const organization = await getMyOrganizationService(req.user._id);

  return res
    .status(200)
    .json(new ApiResponse(200, organization, 'Organization fetched successfully'));
});

const updateMyOrganization = asyncHandler(async (req, res) => {
  const organization = await updateMyOrganizationService(req.user._id, req.body);

  return res
    .status(200)
    .json(new ApiResponse(200, organization, 'Organization updated successfully'));
});

const createOrganization = asyncHandler(async (req, res) => {
  const organization = await createOrganizationService(req.body);

  return res
    .status(201)
    .json(new ApiResponse(201, organization, 'Organization created successfully'));
});

const getAllOrganizations = asyncHandler(async (req, res) => {
  const result = await getAllOrganizationsService(req.query);

  return res.status(200).json(new ApiResponse(200, result, 'Organizations fetched successfully'));
});

const getOrganizationById = asyncHandler(async (req, res) => {
  const organization = await getOrganizationByIdService(req.params.id);

  return res
    .status(200)
    .json(new ApiResponse(200, organization, 'Organization fetched successfully'));
});

const updateOrganizationStatus = asyncHandler(async (req, res) => {
  const organization = await updateOrganizationStatusService(req.params.id, req.body.status);

  return res
    .status(200)
    .json(new ApiResponse(200, organization, 'Organization status updated successfully'));
});

export {
  getMyOrganization,
  updateMyOrganization,
  createOrganization,
  getAllOrganizations,
  getOrganizationById,
  updateOrganizationStatus,
};
