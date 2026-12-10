import mongoose from 'mongoose';
import ManagerAssignment from './managerAssignment.model.js';
import User from '../user/user.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const populateAssignment = (query) =>
  query
    .populate('managerId', 'name email phone role isActive')
    .populate('assignedBy', 'name email role');

const verifyAssignmentAccess = (assignment, requester) => {
  const assignedById = assignment.assignedBy?._id || assignment.assignedBy;
  if (
    requester?.role !== ROLES.SUPER_ADMIN &&
    (requester?.role !== ROLES.PG_OWNER || String(assignedById) !== String(requester._id))
  ) {
    throw new ApiError(403, 'Only the assigning owner can manage manager assignments');
  }
};

export const createManagerAssignmentService = async (requester, payload) => {
  if (requester?.role !== ROLES.SUPER_ADMIN && requester?.role !== ROLES.PG_OWNER) {
    throw new ApiError(403, 'Only owners or super admins can assign managers');
  }
  if (!mongoose.isValidObjectId(payload.managerId)) throw new ApiError(400, 'Invalid manager ID');
  const manager = await User.findById(payload.managerId).select('role isActive isBlocked');
  if (!manager || manager.role !== ROLES.PG_MANAGER || !manager.isActive || manager.isBlocked) {
    throw new ApiError(400, 'An active manager account is required');
  }
  if (payload.endDate && new Date(payload.endDate) < new Date(payload.startDate)) {
    throw new ApiError(400, 'End date cannot be before start date');
  }
  if (!payload.endDate || new Date(payload.endDate) >= new Date()) {
    const activeAssignment = await ManagerAssignment.exists({
      assignedBy: requester._id,
      managerId: manager._id,
      status: 'active',
    });
    if (activeAssignment) throw new ApiError(409, 'Manager is already assigned');
  }

  return ManagerAssignment.create({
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
    filter.assignedBy = requester._id;
    if (query.managerId) filter.managerId = query.managerId;
  } else if (requester?.role === ROLES.PG_MANAGER) {
    filter.managerId = requester._id;
  } else if (requester?.role === ROLES.SUPER_ADMIN) {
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
    verifyAssignmentAccess(assignment, requester);
  }
  return assignment;
};

export const updateManagerAssignmentService = async (assignmentId, requester, payload) => {
  if (!mongoose.isValidObjectId(assignmentId))
    throw new ApiError(400, 'Invalid manager assignment ID');
  const assignment = await ManagerAssignment.findById(assignmentId);
  if (!assignment) throw new ApiError(404, 'Manager assignment not found');
  verifyAssignmentAccess(assignment, requester);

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
      assignedBy: assignment.assignedBy,
      managerId: assignment.managerId,
      status: 'active',
    });
    if (duplicate) throw new ApiError(409, 'Manager already has an active assignment');
  }
  assignment.status = nextStatus;
  assignment.startDate = nextStartDate;
  assignment.endDate = nextEndDate;
  if (payload.notes !== undefined) assignment.notes = payload.notes;
  await assignment.save();
  return populateAssignment(ManagerAssignment.findById(assignment._id));
};
