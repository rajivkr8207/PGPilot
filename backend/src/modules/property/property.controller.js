import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createPropertyService,
  deletePropertyService,
  getAllPropertiesService,
  getMyPropertiesService,
  getPropertyByIdService,
  updatePropertyService,
  updatePropertyStatusService,
} from './property.service.js';

const createProperty = asyncHandler(async (req, res) => {
  const property = await createPropertyService(req.user._id, req.body);

  return res.status(201).json(new ApiResponse(201, property, 'Property created successfully'));
});

const getMyProperties = asyncHandler(async (req, res) => {
  const result = await getMyPropertiesService(req.user._id, req.query);

  return res.status(200).json(new ApiResponse(200, result, 'Properties fetched successfully'));
});

const getAllProperties = asyncHandler(async (req, res) => {
  const result = await getAllPropertiesService(req.query);

  return res.status(200).json(new ApiResponse(200, result, 'Properties fetched successfully'));
});

const getPropertyById = asyncHandler(async (req, res) => {
  const property = await getPropertyByIdService(req.params.id, req.user);

  return res.status(200).json(new ApiResponse(200, property, 'Property fetched successfully'));
});

const updateProperty = asyncHandler(async (req, res) => {
  const property = await updatePropertyService(req.params.id, req.user._id, req.body);

  return res.status(200).json(new ApiResponse(200, property, 'Property updated successfully'));
});

const updatePropertyStatus = asyncHandler(async (req, res) => {
  const property = await updatePropertyStatusService(req.params.id, req.body.status, req.user);

  return res
    .status(200)
    .json(new ApiResponse(200, property, 'Property status updated successfully'));
});

const deleteProperty = asyncHandler(async (req, res) => {
  await deletePropertyService(req.params.id, req.user._id);

  return res.status(200).json(new ApiResponse(200, null, 'Property deleted successfully'));
});

export {
  createProperty,
  getMyProperties,
  getAllProperties,
  getPropertyById,
  updateProperty,
  updatePropertyStatus,
  deleteProperty,
};
