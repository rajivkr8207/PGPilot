import crypto from 'crypto';
import mongoose from 'mongoose';
import { pgmodel as PG } from './pg.model.js';
import ManagerAssignment from '../managerAssignment/managerAssignment.model.js';
import User from '../user/user.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const EDITABLE_PG_FIELDS = [
  'name',
  'description',
  'pgType',
  'contactNumber',
  'alternateNumber',
  'email',
  'address',
  'ownerBankDetails',
  'amenities',
  'rules',
  'totalFloors',
  'images',
  'isActive',
];

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const populatePg = (query) => query.populate('ownerId', 'name email phone');

const getAssignedOwnerIds = async (managerId) => {
  const assignments = await ManagerAssignment.find({
    managerId,
    status: 'active',
  }).select('assignedBy');
  return assignments.map((a) => a.assignedBy);
};

const verifyPgAccess = async (pg, requester, { ownerOnly = false } = {}) => {
  const ownerId = pg.ownerId?._id || pg.ownerId;
  if (requester?.role === ROLES.SUPER_ADMIN) return;
  if (requester?.role === ROLES.PG_OWNER && String(ownerId) === String(requester._id)) return;
  if (!ownerOnly && requester?.role === ROLES.PG_MANAGER) {
    const assigned = await ManagerAssignment.exists({
      assignedBy: ownerId,
      managerId: requester._id,
      status: 'active',
    });
    if (assigned) return;
  }
  throw new ApiError(403, 'Access denied');
};

const generateUniquePgCode = async () => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = `PG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const exists = await PG.exists({ pgCode: code });
    if (!exists) return code;
  }
  return `PG-${Date.now().toString(36).toUpperCase()}`;
};

const generateSlug = (name) => {
  const base = String(name || 'pg')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'pg'}-${suffix}`;
};

export const createPgService = async (requester, payload) => {
  if (![ROLES.PG_OWNER, ROLES.SUPER_ADMIN].includes(requester?.role)) {
    throw new ApiError(403, 'Only PG owners or super admins can create PG details');
  }

  const ownerId =
    requester.role === ROLES.PG_OWNER ? requester._id : payload.ownerId || requester._id;

  if (requester.role === ROLES.PG_OWNER) {
    const [owner, pgCount] = await Promise.all([
      User.findById(ownerId).select('pgLimit'),
      PG.countDocuments({ ownerId }),
    ]);
    const pgLimit = owner?.pgLimit ?? 1;
    if (pgCount >= pgLimit) {
      throw new ApiError(
        403,
        `You have reached your approved limit of ${pgLimit} PG${pgLimit === 1 ? '' : 's'}. Contact the admin to request approval for another PG.`,
      );
    }
  }

  const pgData = {
    ownerId,
    pgCode: await generateUniquePgCode(),
    slug: generateSlug(payload.name),
  };

  for (const field of EDITABLE_PG_FIELDS) {
    if (payload?.[field] !== undefined) {
      pgData[field] = payload[field];
    }
  }

  const pg = await PG.create(pgData);
  return populatePg(PG.findById(pg._id));
};

export const getPgsService = async (requester, query = {}) => {
  const filter = {};
  let pgLimit;

  if (requester?.role === ROLES.PG_OWNER) {
    filter.ownerId = requester._id;
    const owner = await User.findById(requester._id).select('pgLimit');
    pgLimit = owner?.pgLimit ?? 1;
  } else if (requester?.role === ROLES.PG_MANAGER) {
    const ownerIds = await getAssignedOwnerIds(requester._id);
    if (ownerIds.length === 0) {
      return {
        pgs: [],
        pagination: { total: 0, page: 1, limit: Number(query.limit) || 10, totalPages: 0 },
      };
    }
    filter.ownerId = { $in: ownerIds };
  } else if (requester?.role === ROLES.TENANT) {
    filter.isActive = true;
  } else if (requester?.role === ROLES.SUPER_ADMIN) {
    if (query.ownerId) filter.ownerId = query.ownerId;
  } else {
    throw new ApiError(403, 'Access denied');
  }

  if (query.pgType) filter.pgType = query.pgType;
  if (query.city) filter['address.city'] = new RegExp(`^${escapeRegex(query.city.trim())}$`, 'i');
  if (query.isActive !== undefined && requester?.role !== ROLES.TENANT) {
    filter.isActive = query.isActive === true || query.isActive === 'true';
  }
  if (query.search && query.search.trim()) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { name: regex },
      { pgCode: regex },
      { 'address.city': regex },
      { 'address.area': regex },
    ];
  }

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const [pgs, total] = await Promise.all([
    populatePg(PG.find(filter)).sort({ createdAt: -1 }).skip(skip).limit(limit),
    PG.countDocuments(filter),
  ]);

  return {
    pgs,
    ...(pgLimit === undefined ? {} : { pgLimit }),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getPgByIdService = async (pgId, requester) => {
  if (!mongoose.isValidObjectId(pgId)) throw new ApiError(400, 'Invalid PG ID');
  const pg = await populatePg(PG.findById(pgId));
  if (!pg) throw new ApiError(404, 'PG not found');

  if (requester?.role === ROLES.TENANT) {
    if (!pg.isActive) throw new ApiError(404, 'PG not found');
  } else {
    await verifyPgAccess(pg, requester);
  }
  return pg;
};

export const updatePgService = async (pgId, requester, payload) => {
  if (!mongoose.isValidObjectId(pgId)) throw new ApiError(400, 'Invalid PG ID');
  const pg = await PG.findById(pgId);
  if (!pg) throw new ApiError(404, 'PG not found');

  await verifyPgAccess(pg, requester, { ownerOnly: true });

  const updateData = {};
  for (const field of EDITABLE_PG_FIELDS) {
    if (payload?.[field] !== undefined) {
      updateData[field] = payload[field];
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw new ApiError(400, 'No valid fields provided for update');
  }

  return populatePg(
    PG.findByIdAndUpdate(pgId, { $set: updateData }, { new: true, runValidators: true }),
  );
};

export const deletePgService = async (pgId, requester) => {
  if (!mongoose.isValidObjectId(pgId)) throw new ApiError(400, 'Invalid PG ID');
  const pg = await PG.findById(pgId);
  if (!pg) throw new ApiError(404, 'PG not found');

  await verifyPgAccess(pg, requester, { ownerOnly: true });

  await PG.findByIdAndDelete(pgId);
  return null;
};
