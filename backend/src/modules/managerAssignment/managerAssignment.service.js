import mongoose from 'mongoose';
import ManagerAssignment from './managerAssignment.model.js';
import Property from '../property/property.model.js';
import User from '../user/user.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const populateAssignment = (query) =>
  query
    .populate('propertyId', 'name city ownerId')
    .populate('managerId', 'name email phone role isActive')
    .populate('assignedBy', 'name email role');

const verifyOwnerAccess = async (propertyId, requester) => {
  if (!mongoose.isValidObjectId(propertyId)) throw new ApiError(400, 'Invalid property ID');
  const property = await Property.findById(propertyId);
  if (!property) throw new ApiError(404, 'Property not found');
  if (
    requester?.role !== ROLES.SUPER_ADMIN &&
    (requester?.role !== ROLES.PG_OWNER || String(property.ownerId) !== String(requester._id))
  ) {
    throw new ApiError(403, 'Only the property owner can manage manager assignments');
  }
  return property;
};

export const createManagerAssignmentService = async (requester, payload) => {
  const property = await verifyOwnerAccess(payload.propertyId, requester);
  if (!mongoose.isValidObjectId(payload.managerId)) throw new ApiError(400, 'Invalid manager ID');
  const manager = await User.findById(payload.managerId).select(
    'role organizationId isActive isBlocked',
  );
  if (!manager || manager.role !== ROLES.PG_MANAGER || !manager.isActive || manager.isBlocked) {
    throw new ApiError(400, 'An active property manager account is required');
  }
  if (String(manager.organizationId) !== String(property.organizationId)) {
    throw new ApiError(400, 'Manager must belong to the property organization');
  }
  if (payload.endDate && new Date(payload.endDate) < new Date(payload.startDate)) {
    throw new ApiError(400, 'End date cannot be before start date');
  }
  if (!payload.endDate || new Date(payload.endDate) >= new Date()) {
    const activeAssignment = await ManagerAssignment.exists({
      propertyId: property._id,
      managerId: manager._id,
      status: 'active',
    });
    if (activeAssignment) throw new ApiError(409, 'Manager is already assigned to this property');
  }

  return ManagerAssignment.create({
    organizationId: property.organizationId,
    propertyId: property._id,
    managerId: manager._id,
    assignedBy: requester._id,
    startDate: payload.startDate,
    endDate: payload.endDate || null,
    status: payload.endDate && new Date(payload.endDate) < new Date() ? 'inactive' : 'active',
    notes: payload.notes,
  });
};

export const getManagerAssignmentsService = async (requester, query = {}) => {
  const filter = {};
  if (requester?.role === ROLES.PG_OWNER) {
    if (query.propertyId) {
      await verifyOwnerAccess(query.propertyId, requester);
      filter.propertyId = query.propertyId;
    } else {
      const properties = await Property.find({ ownerId: requester._id }).select('_id');
      filter.propertyId = { $in: properties.map(({ _id }) => _id) };
    }
  } else if (requester?.role === ROLES.PG_MANAGER) {
    filter.managerId = requester._id;
    if (query.propertyId) filter.propertyId = query.propertyId;
  } else if (requester?.role === ROLES.SUPER_ADMIN) {
    if (query.propertyId) filter.propertyId = query.propertyId;
    if (query.organizationId) filter.organizationId = query.organizationId;
    if (query.managerId) filter.managerId = query.managerId;
  } else {
    throw new ApiError(403, 'Access denied');
  }
  if (query.status) filter.status = query.status;
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const [assignments, total] = await Promise.all([
    populateAssignment(ManagerAssignment.find(filter))
      .sort({ assignedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ManagerAssignment.countDocuments(filter),
  ]);
  return { assignments, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const getManagerAssignmentByIdService = async (assignmentId, requester) => {
  if (!mongoose.isValidObjectId(assignmentId))
    throw new ApiError(400, 'Invalid manager assignment ID');
  const assignment = await populateAssignment(ManagerAssignment.findById(assignmentId));
  if (!assignment) throw new ApiError(404, 'Manager assignment not found');
  if (requester?.role === ROLES.PG_MANAGER) {
    if (String(assignment.managerId?._id || assignment.managerId) !== String(requester._id)) {
      throw new ApiError(403, 'Access denied');
    }
  } else {
    await verifyOwnerAccess(assignment.propertyId?._id || assignment.propertyId, requester);
  }
  return assignment;
};

export const updateManagerAssignmentService = async (assignmentId, requester, payload) => {
  if (!mongoose.isValidObjectId(assignmentId))
    throw new ApiError(400, 'Invalid manager assignment ID');
  const assignment = await ManagerAssignment.findById(assignmentId);
  if (!assignment) throw new ApiError(404, 'Manager assignment not found');
  await verifyOwnerAccess(assignment.propertyId, requester);

  const nextStatus = payload.status ?? assignment.status;
  const nextStartDate = payload.startDate ?? assignment.startDate;
  let nextEndDate = payload.endDate !== undefined ? payload.endDate : assignment.endDate;
  if (nextStatus === 'inactive' && !nextEndDate) nextEndDate = new Date();
  if (nextStatus === 'active' && nextEndDate && nextEndDate < new Date()) {
    throw new ApiError(400, 'An active assignment cannot have an end date in the past');
  }
  if (nextEndDate && nextEndDate < nextStartDate) {
    throw new ApiError(400, 'End date cannot be before start date');
  }

  if (nextStatus === 'active' && assignment.status !== 'active') {
    const duplicate = await ManagerAssignment.exists({
      _id: { $ne: assignment._id },
      propertyId: assignment.propertyId,
      managerId: assignment.managerId,
      status: 'active',
    });
    if (duplicate)
      throw new ApiError(409, 'Manager already has an active assignment to this property');
  }
  assignment.status = nextStatus;
  assignment.startDate = nextStartDate;
  assignment.endDate = nextEndDate;
  if (payload.notes !== undefined) assignment.notes = payload.notes;
  await assignment.save();
  return populateAssignment(ManagerAssignment.findById(assignment._id));
};
