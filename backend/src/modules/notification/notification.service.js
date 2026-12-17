import mongoose from 'mongoose';
import Notification from './notification.model.js';
import { ApiError } from '../../utils/ApiError.js';

const formatBillingMonth = (month, year) =>
  new Intl.DateTimeFormat('en-IN', { month: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );

export const createBillNotification = async ({
  userId,
  tenantId,
  billType,
  billId,
  amount,
  billingMonth,
  billingYear,
  dueDate,
}) => {
  const isRent = billType === 'rent';
  const month = formatBillingMonth(billingMonth, billingYear);
  const amountText = `₹${Number(amount).toFixed(2)}`;
  const formattedDueDate = new Date(dueDate).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return Notification.create({
    userId,
    tenantId,
    type: isRent ? 'rent_due' : 'electricity_bill_due',
    title: isRent ? 'Rent payment due' : 'Electricity bill due',
    message: `Your ${isRent ? 'rent' : 'electricity bill'} of ${amountText} for ${month} ${billingYear} is due by ${formattedDueDate}.`,
    relatedType: isRent ? 'Rent' : 'ElectricityBill',
    relatedId: billId,
  });
};

export const getNotificationsService = async (requester, query = {}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const filter = { userId: requester._id };
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, readAt: null }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const markNotificationAsReadService = async (notificationId, requester) => {
  if (!mongoose.isValidObjectId(notificationId)) {
    throw new ApiError(400, 'Invalid notification ID');
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, userId: requester._id },
    { $set: { readAt: new Date() } },
    { new: true, runValidators: true },
  );
  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }

  return notification;
};

export const markAllNotificationsAsReadService = async (requester) => {
  const result = await Notification.updateMany(
    { userId: requester._id, readAt: null },
    { $set: { readAt: new Date() } },
  );

  return { updatedCount: result.modifiedCount };
};
