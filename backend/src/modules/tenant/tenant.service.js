import mongoose from 'mongoose';
import Tenant from './tenant.model.js';
import Bed from '../bed/bed.model.js';
import Property from '../property/property.model.js';
import Room from '../room/room.model.js';
import User from '../user/user.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  assertManagerAssignedToProperty,
  getAssignedPropertyIds,
} from '../../utils/propertyAccess.js';

const populateTenant = (query) =>
  query
    .populate('userId', 'name email phone avatar isActive')
    .populate('propertyId', 'name city')
    .populate('roomId', 'roomNumber floorNumber')
    .populate('bedId', 'bedNumber bedType monthlyRent status')
    .populate('assignmentHistory.propertyId', 'name city')
    .populate('assignmentHistory.roomId', 'roomNumber floorNumber')
    .populate('assignmentHistory.bedId', 'bedNumber bedType monthlyRent');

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

export const createTenantService = async (requester, payload) => {
  const property = await verifyPropertyAccess(payload.propertyId, requester);
  if (!payload.userId && !payload.user)
    throw new ApiError(400, 'Tenant account details are required');
  if (payload.userId && payload.user) {
    throw new ApiError(400, 'Provide either an existing tenant user ID or new account details');
  }
  const session = await mongoose.startSession();
  try {
    let tenant;
    await session.withTransaction(async () => {
      const [room, bed] = await Promise.all([
        Room.findById(payload.roomId).session(session),
        Bed.findById(payload.bedId).session(session),
      ]);
      if (!room) throw new ApiError(404, 'Room not found');
      if (String(room.propertyId) !== String(property._id)) {
        throw new ApiError(400, 'Room does not belong to the specified property');
      }
      if (!bed) throw new ApiError(404, 'Bed not found');
      if (
        String(bed.propertyId) !== String(property._id) ||
        String(bed.roomId) !== String(room._id)
      ) {
        throw new ApiError(400, 'Bed does not belong to the specified room and property');
      }
      if (room.status !== 'active') {
        throw new ApiError(400, 'Cannot check in a tenant to an inactive room');
      }

      let user;
      if (payload.user) {
        [user] = await User.create(
          [
            {
              name: payload.user.name,
              username: payload.user.username,
              email: payload.user.email,
              phone: payload.user.phone,
              password: payload.user.password,
              role: ROLES.TENANT,
              organizationId: property.organizationId,
            },
          ],
          { session },
        );
      } else {
        user = await User.findById(payload.userId)
          .select('role isActive isBlocked organizationId')
          .session(session);
        if (
          !user ||
          user.role !== ROLES.TENANT ||
          !user.isActive ||
          user.isBlocked ||
          (user.organizationId && String(user.organizationId) !== String(property.organizationId))
        ) {
          throw new ApiError(400, 'A valid, active tenant user account is required');
        }
      }
      if (await Tenant.exists({ userId: user._id }).session(session)) {
        throw new ApiError(
          409,
          'This user already has a tenant profile; update that profile instead',
        );
      }

      const reservedBed = await Bed.findOneAndUpdate(
        {
          _id: bed._id,
          propertyId: property._id,
          roomId: room._id,
          status: 'available',
        },
        { $set: { status: 'occupied' } },
        { new: true, session },
      );
      if (!reservedBed) throw new ApiError(409, 'Bed is no longer available');

      [tenant] = await Tenant.create(
        [
          {
            organizationId: property.organizationId,
            propertyId: property._id,
            userId: user._id,
            roomId: room._id,
            bedId: reservedBed._id,
            tenantCode: payload.tenantCode,
            fatherName: payload.fatherName,
            emergencyContact: payload.emergencyContact,
            permanentAddress: payload.permanentAddress,
            occupation: payload.occupation,
            checkInDate: payload.checkInDate,
            expectedCheckOutDate: payload.expectedCheckOutDate,
            monthlyRent: payload.monthlyRent ?? reservedBed.monthlyRent,
            notes: payload.notes,
          },
        ],
        { session },
      );
    });
    return tenant;
  } catch (error) {
    if (error?.code === 11000) throw new ApiError(409, 'Tenant account or bed is already assigned');
    throw error;
  } finally {
    await session.endSession();
  }
};

export const getTenantsService = async (requester, query = {}) => {
  const filter = {};
  if (requester?.role === ROLES.TENANT) {
    filter.userId = requester._id;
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
        return { tenants: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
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

  if (query.roomId) filter.roomId = query.roomId;
  if (query.bedId) filter.bedId = query.bedId;
  if (query.status && requester?.role !== ROLES.TENANT) filter.status = query.status;
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const [tenants, total] = await Promise.all([
    populateTenant(Tenant.find(filter))
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Tenant.countDocuments(filter),
  ]);
  return { tenants, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const getTenantByIdService = async (tenantId, requester) => {
  if (!mongoose.isValidObjectId(tenantId)) throw new ApiError(400, 'Invalid tenant ID');
  const tenant = await populateTenant(Tenant.findById(tenantId));
  if (!tenant) throw new ApiError(404, 'Tenant not found');
  if (requester?.role === ROLES.TENANT) {
    if (String(tenant.userId?._id || tenant.userId) !== String(requester._id)) {
      throw new ApiError(403, 'Access denied');
    }
  } else {
    await verifyPropertyAccess(tenant.propertyId?._id || tenant.propertyId, requester);
  }
  return tenant;
};

export const getMyTenantProfileService = async (requester) => {
  const tenant = await populateTenant(Tenant.findOne({ userId: requester._id }));
  if (!tenant) throw new ApiError(404, 'Tenant profile not found');
  return tenant;
};

export const updateTenantService = async (tenantId, requester, payload) => {
  if (!mongoose.isValidObjectId(tenantId)) throw new ApiError(400, 'Invalid tenant ID');
  const existing = await Tenant.findById(tenantId);
  if (!existing) throw new ApiError(404, 'Tenant not found');
  await verifyPropertyAccess(existing.propertyId, requester);
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const tenant = await Tenant.findById(tenantId).session(session);
      if (!tenant) throw new ApiError(404, 'Tenant not found');

      const editableFields = [
        'tenantCode',
        'fatherName',
        'emergencyContact',
        'permanentAddress',
        'occupation',
        'expectedCheckOutDate',
        'monthlyRent',
        'notes',
      ];
      let changed = false;
      for (const field of editableFields) {
        if (payload[field] !== undefined) {
          tenant[field] = payload[field];
          changed = true;
        }
      }

      if (payload.status !== undefined && payload.status !== tenant.status) {
        const isCurrentlyActive = tenant.status !== 'vacated';
        const willBeActive = payload.status !== 'vacated';
        if (isCurrentlyActive && !willBeActive) {
          const checkoutDate = payload.actualCheckOutDate || new Date();
          if (checkoutDate < tenant.checkInDate || checkoutDate > new Date()) {
            throw new ApiError(400, 'Actual check-out date must be between check-in and today');
          }
          const otherOccupant = await Tenant.exists({
            _id: { $ne: tenant._id },
            bedId: tenant.bedId,
            status: { $in: ['active', 'notice_period'] },
          }).session(session);
          if (otherOccupant) throw new ApiError(409, 'Bed has another active tenant');
          const releasedBed = await Bed.findOneAndUpdate(
            { _id: tenant.bedId, status: 'occupied' },
            { $set: { status: 'available' } },
            { new: true, session },
          );
          if (!releasedBed) throw new ApiError(409, 'Tenant bed is not marked as occupied');
          tenant.actualCheckOutDate = checkoutDate;
        } else if (!isCurrentlyActive && willBeActive) {
          const reservedBed = await Bed.findOneAndUpdate(
            { _id: tenant.bedId, status: 'available' },
            { $set: { status: 'occupied' } },
            { new: true, session },
          );
          if (!reservedBed) throw new ApiError(409, 'Tenant bed is no longer available');
          tenant.actualCheckOutDate = null;
        }
        tenant.status = payload.status;
        changed = true;
      } else if (payload.actualCheckOutDate !== undefined) {
        if (tenant.status !== 'vacated' && payload.actualCheckOutDate) {
          throw new ApiError(400, 'Actual check-out date is only valid for a vacated tenant');
        }
        if (
          payload.actualCheckOutDate &&
          (payload.actualCheckOutDate < tenant.checkInDate || payload.actualCheckOutDate > new Date())
        ) {
          throw new ApiError(400, 'Actual check-out date must be between check-in and today');
        }
        tenant.actualCheckOutDate = payload.actualCheckOutDate;
        changed = true;
      }

      if (!changed) throw new ApiError(400, 'No valid fields provided for update');
      await tenant.save({ session });
    });
  } finally {
    await session.endSession();
  }
  return populateTenant(Tenant.findById(tenantId));
};

export const transferTenantService = async (tenantId, requester, payload) => {
  if (!mongoose.isValidObjectId(tenantId)) throw new ApiError(400, 'Invalid tenant ID');
  const session = await mongoose.startSession();
  let updatedTenantId;
  try {
    await session.withTransaction(async () => {
      const tenant = await Tenant.findById(tenantId).session(session);
      if (!tenant) throw new ApiError(404, 'Tenant not found');
      if (!['active', 'notice_period'].includes(tenant.status)) {
        throw new ApiError(409, 'Only current tenants can be transferred');
      }

      const sourceProperty = await verifyPropertyAccess(tenant.propertyId, requester);
      const currentBed = await Bed.findById(tenant.bedId).session(session);
      if (
        !currentBed ||
        String(currentBed.propertyId) !== String(sourceProperty._id) ||
        String(currentBed.roomId) !== String(tenant.roomId)
      ) {
        throw new ApiError(409, 'Current tenant bed has an invalid room or property assignment');
      }

      const destinationBed = await Bed.findById(payload.bedId).session(session);
      if (!destinationBed) throw new ApiError(404, 'Destination bed not found');
      if (String(destinationBed._id) === String(tenant.bedId)) {
        throw new ApiError(400, 'Choose a different destination bed');
      }

      const destinationProperty = await verifyPropertyAccess(destinationBed.propertyId, requester);
      if (
        String(destinationProperty.organizationId) !== String(tenant.organizationId) ||
        String(destinationBed.organizationId) !== String(destinationProperty.organizationId)
      ) {
        throw new ApiError(403, 'Tenant transfers must stay within the same organization');
      }
      const destinationRoom = await Room.findById(destinationBed.roomId).session(session);
      if (
        !destinationRoom ||
        String(destinationRoom.propertyId) !== String(destinationProperty._id) ||
        String(destinationRoom.organizationId) !== String(destinationProperty.organizationId)
      ) {
        throw new ApiError(400, 'Destination bed has an invalid room assignment');
      }
      if (destinationRoom.status !== 'active') {
        throw new ApiError(409, 'Destination room is not available for tenant assignments');
      }

      const existingOccupant = await Tenant.exists({
        _id: { $ne: tenant._id },
        bedId: destinationBed._id,
        status: { $in: ['active', 'notice_period'] },
      }).session(session);
      if (existingOccupant) throw new ApiError(409, 'Destination bed already has an active tenant');

      const transferDate = payload.transferDate || new Date();
      if (transferDate < tenant.checkInDate || transferDate > new Date()) {
        throw new ApiError(400, 'Transfer date must be between check-in and today');
      }
      const reservedBed = await Bed.findOneAndUpdate(
        {
          _id: destinationBed._id,
          propertyId: destinationProperty._id,
          roomId: destinationRoom._id,
          status: 'available',
        },
        { $set: { status: 'occupied' } },
        { new: true, session },
      );
      if (!reservedBed) throw new ApiError(409, 'Destination bed is no longer available');

      const releasedBed = await Bed.findOneAndUpdate(
        {
          _id: tenant.bedId,
          propertyId: tenant.propertyId,
          roomId: tenant.roomId,
          status: 'occupied',
        },
        { $set: { status: 'available' } },
        { new: true, session },
      );
      if (!releasedBed) throw new ApiError(409, 'Current tenant bed is not marked as occupied');

      tenant.assignmentHistory.push({
        propertyId: sourceProperty._id,
        roomId: tenant.roomId,
        bedId: tenant.bedId,
        checkInDate: tenant.checkInDate,
        checkOutDate: transferDate,
        monthlyRent: tenant.monthlyRent,
      });
      tenant.propertyId = destinationProperty._id;
      tenant.roomId = destinationRoom._id;
      tenant.bedId = reservedBed._id;
      tenant.checkInDate = transferDate;
      tenant.monthlyRent = payload.monthlyRent ?? reservedBed.monthlyRent;
      await tenant.save({ session });
      updatedTenantId = tenant._id;
    });
  } catch (error) {
    if (error?.code === 11000) throw new ApiError(409, 'Destination bed is already assigned');
    throw error;
  } finally {
    await session.endSession();
  }
  return populateTenant(Tenant.findById(updatedTenantId));
};
