import ManagerAssignment from '../modules/managerAssignment/managerAssignment.model.js';
import { ApiError } from './ApiError.js';

export const assertManagerAssignedToProperty = async (propertyId, managerId) => {
  const now = new Date();
  const assignment = await ManagerAssignment.exists({
    propertyId,
    managerId,
    status: 'active',
    startDate: { $lte: now },
    $or: [{ endDate: null }, { endDate: { $gte: now } }],
  });
  if (!assignment) {
    throw new ApiError(403, 'Access denied: No active manager assignment for this property');
  }
};

export const getAssignedPropertyIds = async (managerId) => {
  const now = new Date();
  return ManagerAssignment.distinct('propertyId', {
    managerId,
    status: 'active',
    startDate: { $lte: now },
    $or: [{ endDate: null }, { endDate: { $gte: now } }],
  });
};
