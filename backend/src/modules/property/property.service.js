import mongoose from 'mongoose';
import Property from './property.model.js';
import Organization from '../organization/organization.model.js';
import Room from '../room/room.model.js';
import Bed from '../bed/bed.model.js';
import Tenant from '../tenant/tenant.model.js';
import Rent from '../rent/rent.model.js';
import Payment from '../payment/payment.model.js';
import Deposit from '../deposit/deposit.model.js';
import MeterReading from '../meterReading/meterReading.model.js';
import ElectricityBill from '../electricBill/electricBill.model.js';
import Complaint from '../Complaint/Complaint.model.js';
import FoodMenu from '../foodMenu/foodMenu.model.js';
import ManagerAssignment from '../managerAssignment/managerAssignment.model.js';
import { ROLES } from '../../constants/roles.js';
import { ApiError } from '../../utils/ApiError.js';

const EDITABLE_PROPERTY_FIELDS = [
  'name',
  'address',
  'city',
  'state',
  'pincode',
  'description',
  'genderType',
  'totalFloors',
  'contactNumber',
];

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildPropertyFilters = (query = {}, baseFilter = {}) => {
  const filter = { ...baseFilter };

  if (query.status) {
    filter.status = query.status;
  }

  if (query.genderType) {
    filter.genderType = query.genderType;
  }

  if (query.city) {
    filter.city = { $regex: new RegExp(`^${escapeRegex(query.city.trim())}$`, 'i') };
  }

  if (query.organizationId && mongoose.isValidObjectId(query.organizationId)) {
    filter.organizationId = query.organizationId;
  }

  if (query.ownerId && mongoose.isValidObjectId(query.ownerId)) {
    filter.ownerId = query.ownerId;
  }

  if (query.search && query.search.trim()) {
    const searchRegex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ name: searchRegex }, { city: searchRegex }, { address: searchRegex }];
  }

  return filter;
};

const fetchPaginatedProperties = async (filter, query = {}, populateOwner = false) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  let findQuery = Property.find(filter).populate('organizationId', 'name status');

  if (populateOwner) {
    findQuery = findQuery.populate('ownerId', 'name email phone');
  }

  findQuery = findQuery.sort({ createdAt: -1 }).skip(skip).limit(limit);

  const [properties, total] = await Promise.all([findQuery, Property.countDocuments(filter)]);

  return {
    properties,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const createPropertyService = async (ownerId, payload) => {
  const organization = await Organization.findOne({ ownerId });
  if (!organization) {
    throw new ApiError(
      404,
      'Organization not found. Please ask admin to create your organization first.',
    );
  }

  if (organization.status !== 'active') {
    throw new ApiError(403, 'Your organization is not active');
  }

  const existingProperty = await Property.findOne({
    organizationId: organization._id,
    name: { $regex: new RegExp(`^${escapeRegex(payload.name.trim())}$`, 'i') },
  });

  if (existingProperty) {
    throw new ApiError(409, 'A property with this name already exists in your organization');
  }

  const propertyData = {
    organizationId: organization._id,
    ownerId,
  };

  for (const field of EDITABLE_PROPERTY_FIELDS) {
    if (payload?.[field] !== undefined) {
      propertyData[field] = payload[field];
    }
  }

  return Property.create(propertyData);
};

export const getMyPropertiesService = async (ownerId, query = {}) => {
  const filter = buildPropertyFilters(query, { ownerId });
  return fetchPaginatedProperties(filter, query, false);
};

export const getAllPropertiesService = async (query = {}) => {
  const filter = buildPropertyFilters(query);
  return fetchPaginatedProperties(filter, query, true);
};

export const getPropertyByIdService = async (propertyId, requester) => {
  if (!mongoose.isValidObjectId(propertyId)) {
    throw new ApiError(400, 'Invalid property ID');
  }

  const property = await Property.findById(propertyId)
    .populate('organizationId', 'name status')
    .populate('ownerId', 'name email phone');

  if (!property) {
    throw new ApiError(404, 'Property not found');
  }

  const propertyOwnerId = property.ownerId?._id || property.ownerId;
  if (requester?.role === ROLES.PG_OWNER && String(propertyOwnerId) !== String(requester._id)) {
    throw new ApiError(403, 'Access denied: You do not own this property');
  }

  return property;
};

export const updatePropertyService = async (propertyId, ownerId, payload) => {
  if (!mongoose.isValidObjectId(propertyId)) {
    throw new ApiError(400, 'Invalid property ID');
  }

  const updateData = {};
  for (const field of EDITABLE_PROPERTY_FIELDS) {
    if (payload?.[field] !== undefined) {
      updateData[field] = payload[field];
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw new ApiError(400, 'No valid fields provided for update');
  }

  const property = await Property.findById(propertyId);
  if (!property) {
    throw new ApiError(404, 'Property not found');
  }

  if (String(property.ownerId) !== String(ownerId)) {
    throw new ApiError(403, 'Access denied: You do not own this property');
  }

  if (updateData.name) {
    const duplicate = await Property.findOne({
      _id: { $ne: property._id },
      organizationId: property.organizationId,
      name: { $regex: new RegExp(`^${escapeRegex(updateData.name.trim())}$`, 'i') },
    });

    if (duplicate) {
      throw new ApiError(409, 'A property with this name already exists in your organization');
    }
  }

  return Property.findByIdAndUpdate(
    propertyId,
    { $set: updateData },
    { new: true, runValidators: true },
  );
};

export const updatePropertyStatusService = async (propertyId, status, requester) => {
  if (!mongoose.isValidObjectId(propertyId)) {
    throw new ApiError(400, 'Invalid property ID');
  }

  const property = await Property.findById(propertyId);
  if (!property) {
    throw new ApiError(404, 'Property not found');
  }

  if (requester?.role === ROLES.PG_OWNER && String(property.ownerId) !== String(requester._id)) {
    throw new ApiError(403, 'Access denied: You do not own this property');
  }

  return Property.findByIdAndUpdate(
    propertyId,
    { $set: { status } },
    { new: true, runValidators: true },
  );
};

export const deletePropertyService = async (propertyId, ownerId) => {
  if (!mongoose.isValidObjectId(propertyId)) {
    throw new ApiError(400, 'Invalid property ID');
  }

  const property = await Property.findById(propertyId);
  if (!property) {
    throw new ApiError(404, 'Property not found');
  }

  if (String(property.ownerId) !== String(ownerId)) {
    throw new ApiError(403, 'Access denied: You do not own this property');
  }

  const hasDependencies = await Promise.all(
    [
      Room,
      Bed,
      Tenant,
      Rent,
      Payment,
      Deposit,
      MeterReading,
      ElectricityBill,
      Complaint,
      FoodMenu,
      ManagerAssignment,
    ].map((Model) => Model.exists({ propertyId: property._id })),
  );
  if (hasDependencies.some(Boolean)) {
    throw new ApiError(
      409,
      'Cannot delete a property with dependent business records; deactivate it instead',
    );
  }

  await Property.findByIdAndDelete(propertyId);
  return null;
};
