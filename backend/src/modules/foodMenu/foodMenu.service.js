import mongoose from 'mongoose';
import FoodMenu from './foodMenu.model.js';
import Property from '../property/property.model.js';
import Tenant from '../tenant/tenant.model.js';
import User from '../user/user.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  assertManagerAssignedToProperty,
  getAssignedPropertyIds,
} from '../../utils/propertyAccess.js';

const populateMenu = (query) =>
  query
    .populate('propertyId', 'name city')
    .populate('createdBy', 'name email')
    .populate('updatedBy', 'name email');

const verifyPropertyAccess = async (propertyId, requester) => {
  if (!mongoose.isValidObjectId(propertyId)) throw new ApiError(400, 'Invalid property ID');
  const property = await Property.findById(propertyId);
  if (!property) throw new ApiError(404, 'Property not found');
  if (requester?.role === ROLES.SUPER_ADMIN) return property;
  if (requester?.role === ROLES.PG_OWNER && String(property.ownerId) === String(requester._id)) {
    return property;
  }
  if (requester?.role === ROLES.PG_MANAGER) {
    const manager = await User.findById(requester._id).select('organizationId');
    if (
      manager?.organizationId &&
      String(manager.organizationId) === String(property.organizationId)
    ) {
      await assertManagerAssignedToProperty(property._id, requester._id);
      return property;
    }
  }
  throw new ApiError(403, 'Access denied');
};

const getTenantPropertyIds = async (requester) =>
  Tenant.distinct('propertyId', {
    userId: requester._id,
    status: { $in: ['active', 'notice_period'] },
  });

export const createFoodMenuService = async (requester, payload) => {
  const property = await verifyPropertyAccess(payload.propertyId, requester);
  const existing = await FoodMenu.findOne({ propertyId: property._id, day: payload.day });
  if (existing) throw new ApiError(409, 'A menu already exists for this day at this property');
  return FoodMenu.create({
    organizationId: property.organizationId,
    propertyId: property._id,
    day: payload.day,
    meals: payload.meals,
    isActive: payload.isActive,
    notes: payload.notes,
    createdBy: requester._id,
  });
};

export const getFoodMenusService = async (requester, query = {}) => {
  const filter = {};
  if (requester?.role === ROLES.TENANT) {
    const propertyIds = await getTenantPropertyIds(requester);
    if (query.propertyId && !propertyIds.some((id) => String(id) === String(query.propertyId))) {
      throw new ApiError(403, 'You can only view menus for a property where you are a tenant');
    }
    filter.propertyId = query.propertyId || { $in: propertyIds };
    filter.isActive = true;
  } else if (requester?.role === ROLES.PG_OWNER) {
    if (query.propertyId) {
      await verifyPropertyAccess(query.propertyId, requester);
      filter.propertyId = query.propertyId;
    } else {
      const properties = await Property.find({ ownerId: requester._id }).select('_id');
      filter.propertyId = { $in: properties.map(({ _id }) => _id) };
    }
  } else if (requester?.role === ROLES.PG_MANAGER) {
    if (query.propertyId) {
      await verifyPropertyAccess(query.propertyId, requester);
      filter.propertyId = query.propertyId;
    } else {
      const manager = await User.findById(requester._id).select('organizationId');
      if (!manager?.organizationId) {
        return { menus: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
      }
      filter.organizationId = manager.organizationId;
      filter.propertyId = { $in: await getAssignedPropertyIds(requester._id) };
    }
  } else if (requester?.role === ROLES.SUPER_ADMIN) {
    if (query.propertyId) filter.propertyId = query.propertyId;
    if (query.organizationId) filter.organizationId = query.organizationId;
  } else {
    throw new ApiError(403, 'Access denied');
  }

  if (query.day) filter.day = query.day;
  if (query.isActive !== undefined && requester?.role !== ROLES.TENANT) {
    filter.isActive = query.isActive === 'true';
  }
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const [menus, total] = await Promise.all([
    populateMenu(FoodMenu.find(filter))
      .sort({ propertyId: 1, day: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    FoodMenu.countDocuments(filter),
  ]);
  return { menus, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const getFoodMenuByIdService = async (menuId, requester) => {
  if (!mongoose.isValidObjectId(menuId)) throw new ApiError(400, 'Invalid food menu ID');
  const menu = await populateMenu(FoodMenu.findById(menuId));
  if (!menu) throw new ApiError(404, 'Food menu not found');
  const propertyId = menu.propertyId?._id || menu.propertyId;
  if (requester?.role === ROLES.TENANT) {
    if (!menu.isActive) throw new ApiError(404, 'Food menu not found');
    const isTenant = await Tenant.exists({
      userId: requester._id,
      propertyId,
      status: { $in: ['active', 'notice_period'] },
    });
    if (!isTenant) throw new ApiError(403, 'Access denied');
  } else {
    await verifyPropertyAccess(propertyId, requester);
  }
  return menu;
};

export const updateFoodMenuService = async (menuId, requester, payload) => {
  if (!mongoose.isValidObjectId(menuId)) throw new ApiError(400, 'Invalid food menu ID');
  const menu = await FoodMenu.findById(menuId);
  if (!menu) throw new ApiError(404, 'Food menu not found');
  await verifyPropertyAccess(menu.propertyId, requester);
  if (payload.day && payload.day !== menu.day) {
    const duplicate = await FoodMenu.exists({
      _id: { $ne: menu._id },
      propertyId: menu.propertyId,
      day: payload.day,
    });
    if (duplicate) throw new ApiError(409, 'A menu already exists for this day at this property');
    menu.day = payload.day;
  }
  if (payload.meals !== undefined) menu.meals = payload.meals;
  if (payload.isActive !== undefined) menu.isActive = payload.isActive;
  if (payload.notes !== undefined) menu.notes = payload.notes;
  menu.updatedBy = requester._id;
  await menu.save();
  return populateMenu(FoodMenu.findById(menu._id));
};

export const deleteFoodMenuService = async (menuId, requester) => {
  if (!mongoose.isValidObjectId(menuId)) throw new ApiError(400, 'Invalid food menu ID');
  const menu = await FoodMenu.findById(menuId);
  if (!menu) throw new ApiError(404, 'Food menu not found');
  await verifyPropertyAccess(menu.propertyId, requester);
  await menu.deleteOne();
};
