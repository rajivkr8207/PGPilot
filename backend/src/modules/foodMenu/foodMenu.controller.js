import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createFoodMenuService,
  deleteFoodMenuService,
  getFoodMenuByIdService,
  getFoodMenusService,
  updateFoodMenuService,
} from './foodMenu.service.js';

export const createFoodMenu = asyncHandler(async (req, res) => {
  const menu = await createFoodMenuService(req.user, req.body);
  return res.status(201).json(new ApiResponse(201, menu, 'Food menu created successfully'));
});

export const getFoodMenus = asyncHandler(async (req, res) => {
  const result = await getFoodMenusService(req.user, req.query);
  return res.status(200).json(new ApiResponse(200, result, 'Food menus fetched successfully'));
});

export const getFoodMenuById = asyncHandler(async (req, res) => {
  const menu = await getFoodMenuByIdService(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, menu, 'Food menu fetched successfully'));
});

export const updateFoodMenu = asyncHandler(async (req, res) => {
  const menu = await updateFoodMenuService(req.params.id, req.user, req.body);
  return res.status(200).json(new ApiResponse(200, menu, 'Food menu updated successfully'));
});

export const deleteFoodMenu = asyncHandler(async (req, res) => {
  await deleteFoodMenuService(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, null, 'Food menu deleted successfully'));
});
