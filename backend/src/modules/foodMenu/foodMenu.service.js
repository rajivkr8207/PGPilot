import mongoose from 'mongoose';
import FoodMenu from './foodMenu.model.js';
import { pgmodel as PG } from '../pg/pg.model.js';
import Tenant from '../tenant/tenant.model.js';
import ManagerAssignment from '../managerAssignment/managerAssignment.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const populateMenu = (query) =>
  query
    .populate('ownerId', 'name email phone')
    .populate('pgId', 'name pgCode')
    .populate('createdBy', 'name email')
    .populate('updatedBy', 'name email');

const getAssignedOwnerIds = async (managerId) => {
  const assignments = await ManagerAssignment.find({
    managerId,
    status: 'active',
  }).select('assignedBy');
  return assignments.map((a) => a.assignedBy);
};

const verifyOwnerOrManagerAccess = async (ownerId, requester) => {
  const targetOwnerId = ownerId?._id || ownerId;
  if (requester?.role === ROLES.SUPER_ADMIN) return;
  if (requester?.role === ROLES.PG_OWNER && String(targetOwnerId) === String(requester._id)) {
    return;
  }
  if (requester?.role === ROLES.PG_MANAGER) {
    const assigned = await ManagerAssignment.exists({
      assignedBy: targetOwnerId,
      managerId: requester._id,
      status: 'active',
    });
    if (assigned) return;
  }
  throw new ApiError(403, 'Access denied');
};

const getTenantPgIds = async (requester) =>
  Tenant.distinct('pgId', {
    userId: requester._id,
    status: { $in: ['active', 'notice_period'] },
  });

export const createFoodMenuService = async (requester, payload) => {
  const pg = await PG.findById(payload.pgId);
  if (!pg) throw new ApiError(404, 'PG not found');
  await verifyOwnerOrManagerAccess(pg.ownerId, requester);
  const existing = await FoodMenu.findOne({ pgId: pg._id, day: payload.day });
  if (existing) throw new ApiError(409, 'A menu already exists for this day in this PG');
  return FoodMenu.create({
    ownerId: pg.ownerId,
    pgId: pg._id,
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
    const pgIds = await getTenantPgIds(requester);
    if (query.pgId && !pgIds.some((id) => String(id) === String(query.pgId))) {
      throw new ApiError(403, 'You can only view menus for your assigned PG');
    }
    filter.pgId = query.pgId || { $in: pgIds };
    filter.isActive = true;
  } else if (requester?.role === ROLES.PG_OWNER) {
    filter.ownerId = requester._id;
    if (query.pgId) filter.pgId = query.pgId;
  } else if (requester?.role === ROLES.PG_MANAGER) {
    const ownerIds = await getAssignedOwnerIds(requester._id);
    if (ownerIds.length === 0) {
      return { menus: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
    }
    filter.ownerId = { $in: ownerIds };
    if (query.pgId) filter.pgId = query.pgId;
  } else if (requester?.role === ROLES.SUPER_ADMIN) {
    if (query.ownerId) filter.ownerId = query.ownerId;
    if (query.pgId) filter.pgId = query.pgId;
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
      .sort({ day: 1 })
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
  const ownerId = menu.ownerId?._id || menu.ownerId;
  const pgId = menu.pgId?._id || menu.pgId;
  if (requester?.role === ROLES.TENANT) {
    if (!menu.isActive) throw new ApiError(404, 'Food menu not found');
    const isTenant = await Tenant.exists({
      userId: requester._id,
      pgId,
      status: { $in: ['active', 'notice_period'] },
    });
    if (!isTenant) throw new ApiError(403, 'Access denied');
  } else {
    await verifyOwnerOrManagerAccess(ownerId, requester);
  }
  return menu;
};

export const updateFoodMenuService = async (menuId, requester, payload) => {
  if (!mongoose.isValidObjectId(menuId)) throw new ApiError(400, 'Invalid food menu ID');
  const menu = await FoodMenu.findById(menuId);
  if (!menu) throw new ApiError(404, 'Food menu not found');
  await verifyOwnerOrManagerAccess(menu.ownerId, requester);
  if (payload.day && payload.day !== menu.day) {
    const duplicate = await FoodMenu.exists({
      _id: { $ne: menu._id },
      pgId: menu.pgId,
      day: payload.day,
    });
    if (duplicate) throw new ApiError(409, 'A menu already exists for this day in this PG');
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
  await verifyOwnerOrManagerAccess(menu.ownerId, requester);
  await menu.deleteOne();
};
