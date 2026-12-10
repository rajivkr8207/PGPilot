import mongoose from 'mongoose';
import Complaint from './Complaint.model.js';
import Room from '../room/room.model.js';
import Tenant from '../tenant/tenant.model.js';
import ManagerAssignment from '../managerAssignment/managerAssignment.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const populateComplaint = (query) =>
  query
    .populate('ownerId', 'name email phone')
    .populate('pgId', 'name pgCode')
    .populate('roomId', 'roomNumber floorNumber')
    .populate('resolvedBy', 'name email role')
    .populate({
      path: 'tenantId',
      select: 'userId tenantCode',
      populate: { path: 'userId', select: 'name email phone' },
    });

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

export const createComplaintService = async (requester, payload) => {
  const room = await Room.findById(payload.roomId);
  if (!room) throw new ApiError(404, 'Room not found');
  const tenant = await Tenant.findOne({
    userId: requester._id,
    roomId: room._id,
    status: { $in: ['active', 'notice_period'] },
  }).select('_id ownerId pgId');
  if (!tenant) throw new ApiError(403, 'You can only submit complaints for your assigned room');

  return Complaint.create({
    ownerId: tenant.ownerId || room.ownerId,
    pgId: tenant.pgId || room.pgId,
    tenantId: tenant._id,
    roomId: room._id,
    title: payload.title,
    description: payload.description,
    category: payload.category,
    priority: payload.priority,
  });
};

export const getComplaintsService = async (requester, query = {}) => {
  const filter = {};
  if (requester?.role === ROLES.TENANT) {
    const tenant = await Tenant.findOne({ userId: requester._id }).select('_id');
    if (!tenant) {
      return { complaints: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
    }
    filter.tenantId = tenant._id;
  } else if (requester?.role === ROLES.PG_OWNER) {
    filter.ownerId = requester._id;
  } else if (requester?.role === ROLES.PG_MANAGER) {
    const ownerIds = await getAssignedOwnerIds(requester._id);
    if (ownerIds.length === 0) {
      return { complaints: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
    }
    filter.ownerId = { $in: ownerIds };
  } else if (requester?.role === ROLES.SUPER_ADMIN) {
    if (query.ownerId) filter.ownerId = query.ownerId;
  } else {
    throw new ApiError(403, 'Access denied');
  }

  if (query.pgId) filter.pgId = query.pgId;
  if (query.status) filter.status = query.status;
  if (query.category) filter.category = query.category;
  if (query.priority) filter.priority = query.priority;
  if (query.tenantId && requester?.role !== ROLES.TENANT) filter.tenantId = query.tenantId;

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const [complaints, total] = await Promise.all([
    populateComplaint(Complaint.find(filter))
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Complaint.countDocuments(filter),
  ]);
  return { complaints, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const getComplaintByIdService = async (complaintId, requester) => {
  if (!mongoose.isValidObjectId(complaintId)) throw new ApiError(400, 'Invalid complaint ID');
  const complaint = await populateComplaint(Complaint.findById(complaintId));
  if (!complaint) throw new ApiError(404, 'Complaint not found');
  if (requester?.role === ROLES.TENANT) {
    const tenantId = complaint.tenantId?._id || complaint.tenantId;
    const tenant = await Tenant.findById(tenantId).select('userId');
    if (!tenant || String(tenant.userId) !== String(requester._id))
      throw new ApiError(403, 'Access denied');
  } else {
    await verifyOwnerOrManagerAccess(complaint.ownerId?._id || complaint.ownerId, requester);
  }
  return complaint;
};

export const updateComplaintService = async (complaintId, requester, payload) => {
  if (!mongoose.isValidObjectId(complaintId)) throw new ApiError(400, 'Invalid complaint ID');
  const complaint = await Complaint.findById(complaintId);
  if (!complaint) throw new ApiError(404, 'Complaint not found');
  await verifyOwnerOrManagerAccess(complaint.ownerId, requester);
  const updateData = {};

  if (payload.status !== undefined) updateData.status = payload.status;
  if (payload.resolutionNote !== undefined) updateData.resolutionNote = payload.resolutionNote;

  if (payload.status !== undefined && payload.status !== complaint.status) {
    const allowedTransitions = {
      open: ['in_progress', 'rejected'],
      in_progress: ['open', 'resolved', 'rejected'],
      resolved: ['open'],
      rejected: ['open'],
    };
    if (!allowedTransitions[complaint.status]?.includes(payload.status)) {
      throw new ApiError(
        400,
        `Cannot change complaint status from ${complaint.status} to ${payload.status}`,
      );
    }
    if (
      payload.status === 'resolved' &&
      !(payload.resolutionNote || complaint.resolutionNote)?.trim()
    ) {
      throw new ApiError(400, 'A resolution note is required to resolve a complaint');
    }
  }

  if (Object.keys(updateData).length === 0)
    throw new ApiError(400, 'No valid fields provided for update');
  if (payload.status === 'resolved' && payload.status !== complaint.status) {
    updateData.resolvedBy = requester._id;
    updateData.resolvedAt = new Date();
  } else if (
    payload.status !== undefined &&
    payload.status !== complaint.status &&
    payload.status !== 'resolved'
  ) {
    updateData.resolvedBy = null;
    updateData.resolvedAt = null;
  }
  return populateComplaint(
    Complaint.findByIdAndUpdate(
      complaintId,
      { $set: updateData },
      { new: true, runValidators: true },
    ),
  );
};
