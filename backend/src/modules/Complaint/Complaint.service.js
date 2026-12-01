import mongoose from 'mongoose';
import Complaint from './Complaint.model.js';
import Property from '../property/property.model.js';
import Room from '../room/room.model.js';
import Rent from '../rent/rent.model.js';
import User from '../user/user.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const populateComplaint = (query) =>
  query
    .populate('propertyId', 'name city')
    .populate('roomId', 'roomNumber floorNumber')
    .populate('assignedTo', 'name email role')
    .populate('resolvedBy', 'name email role');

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
    if (manager?.organizationId && String(manager.organizationId) === String(property.organizationId)) {
      return property;
    }
  }
  throw new ApiError(403, 'Access denied');
};

export const createComplaintService = async (requester, payload) => {
  const property = await Property.findById(payload.propertyId);
  if (!property) throw new ApiError(404, 'Property not found');
  const room = await Room.findById(payload.roomId);
  if (!room) throw new ApiError(404, 'Room not found');
  if (String(room.propertyId) !== String(property._id)) {
    throw new ApiError(400, 'Room does not belong to the specified property');
  }
  const tenancy = await Rent.exists({
    tenantId: requester._id,
    propertyId: property._id,
    roomId: room._id,
    status: { $ne: 'cancelled' },
  });
  if (!tenancy) throw new ApiError(403, 'You can only submit complaints for a room you rent');

  return Complaint.create({
    organizationId: property.organizationId,
    propertyId: property._id,
    tenantId: requester._id,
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
    filter.tenantId = requester._id;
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
        return { complaints: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
      }
      filter.organizationId = manager.organizationId;
    }
  } else if (requester?.role === ROLES.SUPER_ADMIN) {
    if (query.propertyId) filter.propertyId = query.propertyId;
    if (query.organizationId) filter.organizationId = query.organizationId;
  } else {
    throw new ApiError(403, 'Access denied');
  }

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
    if (String(complaint.tenantId) !== String(requester._id)) throw new ApiError(403, 'Access denied');
  } else {
    await verifyPropertyAccess(complaint.propertyId?._id || complaint.propertyId, requester);
  }
  return complaint;
};

export const updateComplaintService = async (complaintId, requester, payload) => {
  if (!mongoose.isValidObjectId(complaintId)) throw new ApiError(400, 'Invalid complaint ID');
  const complaint = await Complaint.findById(complaintId);
  if (!complaint) throw new ApiError(404, 'Complaint not found');
  const property = await verifyPropertyAccess(complaint.propertyId, requester);
  const updateData = {};

  if (payload.status !== undefined) updateData.status = payload.status;
  if (payload.resolutionNote !== undefined) updateData.resolutionNote = payload.resolutionNote;
  if (payload.assignedTo !== undefined) {
    if (payload.assignedTo === null) {
      updateData.assignedTo = null;
    } else {
      if (!mongoose.isValidObjectId(payload.assignedTo)) throw new ApiError(400, 'Invalid assignee ID');
      const assignee = await User.findById(payload.assignedTo).select('role organizationId');
      if (!assignee || ![ROLES.PG_OWNER, ROLES.PG_MANAGER].includes(assignee.role)) {
        throw new ApiError(400, 'Assignee must be a property owner or manager');
      }
      if (
        assignee.role === ROLES.PG_MANAGER &&
        String(assignee.organizationId) !== String(property.organizationId)
      ) {
        throw new ApiError(400, 'Assignee does not belong to this property organization');
      }
      if (
        assignee.role === ROLES.PG_OWNER &&
        String(property.ownerId) !== String(assignee._id)
      ) {
        throw new ApiError(400, 'Assignee does not own this property');
      }
      updateData.assignedTo = assignee._id;
    }
  }

  if (Object.keys(updateData).length === 0) throw new ApiError(400, 'No valid fields provided for update');
  if (payload.status === 'resolved') {
    updateData.resolvedBy = requester._id;
    updateData.resolvedAt = new Date();
  } else if (payload.status && payload.status !== 'resolved') {
    updateData.resolvedBy = null;
    updateData.resolvedAt = null;
  }
  return populateComplaint(
    Complaint.findByIdAndUpdate(complaintId, { $set: updateData }, { new: true, runValidators: true }),
  );
};