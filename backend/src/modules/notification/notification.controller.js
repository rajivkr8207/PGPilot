import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  getNotificationsService,
  markAllNotificationsAsReadService,
  markNotificationAsReadService,
} from './notification.service.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const result = await getNotificationsService(req.user, req.query);
  return res.status(200).json(new ApiResponse(200, result, 'Notifications fetched successfully'));
});

export const markNotificationAsRead = asyncHandler(async (req, res) => {
  const notification = await markNotificationAsReadService(req.params.id, req.user);
  return res
    .status(200)
    .json(new ApiResponse(200, notification, 'Notification marked as read successfully'));
});

export const markAllNotificationsAsRead = asyncHandler(async (req, res) => {
  const result = await markAllNotificationsAsReadService(req.user);
  return res
    .status(200)
    .json(new ApiResponse(200, result, 'Notifications marked as read successfully'));
});
