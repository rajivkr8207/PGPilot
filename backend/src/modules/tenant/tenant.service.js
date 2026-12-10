import mongoose from 'mongoose';
import Tenant from './tenant.model.js';
import Bed from '../bed/bed.model.js';
import Room from '../room/room.model.js';
import User from '../user/user.model.js';
import ManagerAssignment from '../managerAssignment/managerAssignment.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const populateTenant = (query) =>
  query
    .populate('userId', 'name username email phone avatar gender dateOfBirth isActive')
    .populate('ownerId', 'name email phone')
    .populate('pgId', 'name pgCode address.city')
    .populate('roomId', 'roomNumber floorNumber status')
    .populate('bedId', 'bedNumber bedType capacity occupiedCount monthlyRent status')
    .populate('assignmentHistory.pgId', 'name pgCode')
    .populate('assignmentHistory.roomId', 'roomNumber floorNumber')
    .populate('assignmentHistory.bedId', 'bedNumber bedType monthlyRent');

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

const reserveBedSlot = async (bedId, roomId, session) => {
  const reservedBed = await Bed.findOneAndUpdate(
    {
      _id: bedId,
      roomId,
      status: 'available',
      $expr: { $lt: ['$occupiedCount', '$capacity'] },
    },
    { $inc: { occupiedCount: 1 } },
    { new: true, session },
  );
  if (!reservedBed) throw new ApiError(409, 'Bed is no longer available');
  if (reservedBed.occupiedCount >= reservedBed.capacity) {
    reservedBed.status = 'occupied';
    await reservedBed.save({ session });
  }
  return reservedBed;
};

const releaseBedSlot = async (bedId, roomId, session) => {
  const releasedBed = await Bed.findOneAndUpdate(
    {
      _id: bedId,
      roomId,
      occupiedCount: { $gt: 0 },
    },
    { $inc: { occupiedCount: -1 } },
    { new: true, session },
  );
  if (!releasedBed) throw new ApiError(409, 'Tenant bed has no occupied slots to release');
  if (releasedBed.status === 'occupied' && releasedBed.occupiedCount < releasedBed.capacity) {
    releasedBed.status = 'available';
    await releasedBed.save({ session });
  }
  return releasedBed;
};

export const createTenantService = async (requester, payload) => {
  if (!payload.userId && !payload.user)
    throw new ApiError(400, 'Tenant account details are required');
  if (payload.userId && payload.user) {
    throw new ApiError(400, 'Provide either an existing tenant user ID or new account details');
  }
  const session = await mongoose.startSession();
  try {
    let createdTenantId;
    await session.withTransaction(async () => {
      const [room, bed] = await Promise.all([
        Room.findById(payload.roomId).session(session),
        Bed.findById(payload.bedId).session(session),
      ]);
      if (!room) throw new ApiError(404, 'Room not found');
      await verifyOwnerOrManagerAccess(room.ownerId, requester);
      if (!bed) throw new ApiError(404, 'Bed not found');
      if (String(bed.roomId) !== String(room._id)) {
        throw new ApiError(400, 'Bed does not belong to the specified room');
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
            },
          ],
          { session },
        );
      } else {
        user = await User.findById(payload.userId)
          .select('role isActive isBlocked')
          .session(session);
        if (!user || user.role !== ROLES.TENANT || !user.isActive || user.isBlocked) {
          throw new ApiError(400, 'A valid, active tenant user account is required');
        }
      }
      if (await Tenant.exists({ userId: user._id }).session(session)) {
        throw new ApiError(
          409,
          'This user already has a tenant profile; update that profile instead',
        );
      }

      const reservedBed = await reserveBedSlot(bed._id, room._id, session);

      const [tenant] = await Tenant.create(
        [
          {
            ownerId: room.ownerId,
            pgId: room.pgId,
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
      createdTenantId = tenant._id;
    });
    return populateTenant(Tenant.findById(createdTenantId));
  } catch (error) {
    if (error?.code === 11000) throw new ApiError(409, 'Tenant account is already assigned');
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
    filter.ownerId = requester._id;
  } else if (requester?.role === ROLES.PG_MANAGER) {
    const ownerIds = await getAssignedOwnerIds(requester._id);
    if (ownerIds.length === 0) {
      return { tenants: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
    }
    filter.ownerId = { $in: ownerIds };
  } else if (requester?.role === ROLES.SUPER_ADMIN) {
    if (query.ownerId) filter.ownerId = query.ownerId;
  } else {
    throw new ApiError(403, 'Access denied');
  }

  if (query.pgId) filter.pgId = query.pgId;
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
    await verifyOwnerOrManagerAccess(tenant.ownerId?._id || tenant.ownerId, requester);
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
  await verifyOwnerOrManagerAccess(existing.ownerId, requester);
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
          await releaseBedSlot(tenant.bedId, tenant.roomId, session);
          tenant.actualCheckOutDate = checkoutDate;
        } else if (!isCurrentlyActive && willBeActive) {
          await reserveBedSlot(tenant.bedId, tenant.roomId, session);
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

      await verifyOwnerOrManagerAccess(tenant.ownerId, requester);
      const currentBed = await Bed.findById(tenant.bedId).session(session);
      if (!currentBed || String(currentBed.roomId) !== String(tenant.roomId)) {
        throw new ApiError(409, 'Current tenant bed has an invalid room assignment');
      }

      const destinationBed = await Bed.findById(payload.bedId).session(session);
      if (!destinationBed) throw new ApiError(404, 'Destination bed not found');
      if (String(destinationBed._id) === String(tenant.bedId)) {
        throw new ApiError(400, 'Choose a different destination bed');
      }

      await verifyOwnerOrManagerAccess(destinationBed.ownerId, requester);
      const destinationRoom = await Room.findById(destinationBed.roomId).session(session);
      if (!destinationRoom) {
        throw new ApiError(400, 'Destination bed has an invalid room assignment');
      }
      if (destinationRoom.status !== 'active') {
        throw new ApiError(409, 'Destination room is not available for tenant assignments');
      }

      const transferDate = payload.transferDate || new Date();
      if (transferDate < tenant.checkInDate || transferDate > new Date()) {
        throw new ApiError(400, 'Transfer date must be between check-in and today');
      }

      const reservedBed = await reserveBedSlot(destinationBed._id, destinationRoom._id, session);
      await releaseBedSlot(tenant.bedId, tenant.roomId, session);

      tenant.assignmentHistory.push({
        pgId: tenant.pgId,
        roomId: tenant.roomId,
        bedId: tenant.bedId,
        checkInDate: tenant.checkInDate,
        checkOutDate: transferDate,
        monthlyRent: tenant.monthlyRent,
      });
      tenant.ownerId = destinationRoom.ownerId;
      tenant.pgId = destinationRoom.pgId;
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
