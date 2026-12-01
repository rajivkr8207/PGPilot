import mongoose from 'mongoose';
import Organization from './organization.model.js';
import User from '../user/user.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const EDITABLE_ORGANIZATION_FIELDS = [
  'name',
  'email',
  'phone',
  'logo',
  'address',
  'city',
  'state',
  'pincode',
];

export const getMyOrganizationService = async (ownerId) => {
  const organization = await Organization.findOne({ ownerId }).populate(
    'ownerId',
    'name email phone',
  );

  if (!organization) {
    throw new ApiError(404, 'Organization not found');
  }

  return organization;
};

export const updateMyOrganizationService = async (ownerId, payload) => {
  const updateData = {};

  for (const field of EDITABLE_ORGANIZATION_FIELDS) {
    if (payload?.[field] !== undefined) {
      updateData[field] = payload[field];
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw new ApiError(400, 'No valid fields provided for update');
  }

  const organization = await Organization.findOneAndUpdate(
    { ownerId },
    { $set: updateData },
    { new: true, runValidators: true },
  );

  if (!organization) {
    throw new ApiError(404, 'Organization not found');
  }

  return organization;
};

export const createOrganizationService = async ({
  name,
  ownerId,
  email,
  phone,
  logo,
  address,
  city,
  state,
  pincode,
}) => {
  if (!mongoose.isValidObjectId(ownerId)) {
    throw new ApiError(400, 'Invalid owner ID');
  }

  const owner = await User.findOne({
    _id: ownerId,
    role: ROLES.PG_OWNER,
    isActive: true,
  });

  if (!owner) {
    throw new ApiError(404, 'Active PG Owner not found');
  }

  if (owner.organizationId) {
    throw new ApiError(409, 'Owner already has an organization');
  }

  const existingOrganization = await Organization.findOne({ ownerId });
  if (existingOrganization) {
    throw new ApiError(409, 'Organization already exists for this owner');
  }

  const organization = await Organization.create({
    name,
    ownerId,
    email,
    phone,
    logo,
    address,
    city,
    state,
    pincode,
  });

  try {
    owner.organizationId = organization._id;
    await owner.save();
  } catch (error) {
    await Organization.findByIdAndDelete(organization._id);
    throw error;
  }

  return organization;
};

export const getAllOrganizationsService = async (query = {}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const [organizations, total] = await Promise.all([
    Organization.find()
      .populate('ownerId', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Organization.countDocuments(),
  ]);

  return {
    organizations,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getOrganizationByIdService = async (organizationId) => {
  if (!mongoose.isValidObjectId(organizationId)) {
    throw new ApiError(400, 'Invalid organization ID');
  }

  const organization = await Organization.findById(organizationId).populate(
    'ownerId',
    'name email phone',
  );

  if (!organization) {
    throw new ApiError(404, 'Organization not found');
  }

  return organization;
};

export const updateOrganizationStatusService = async (organizationId, status) => {
  if (!mongoose.isValidObjectId(organizationId)) {
    throw new ApiError(400, 'Invalid organization ID');
  }

  const organization = await Organization.findByIdAndUpdate(
    organizationId,
    { $set: { status } },
    { new: true, runValidators: true },
  );

  if (!organization) {
    throw new ApiError(404, 'Organization not found');
  }

  return organization;
};
