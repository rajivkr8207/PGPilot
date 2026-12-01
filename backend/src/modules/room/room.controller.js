import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  createRoomService,
  deleteRoomService,
  getRoomByIdService,
  getRoomsService,
  updateRoomService,
  updateRoomStatusService,
} from './room.service.js';

const createRoom = asyncHandler(async (req, res) => {
  const room = await createRoomService(req.user, req.body);

  return res.status(201).json(new ApiResponse(201, room, 'Room created successfully'));
});

const getRooms = asyncHandler(async (req, res) => {
  const result = await getRoomsService(req.user, req.query);

  return res.status(200).json(new ApiResponse(200, result, 'Rooms fetched successfully'));
});

const getRoomById = asyncHandler(async (req, res) => {
  const room = await getRoomByIdService(req.params.id, req.user);

  return res.status(200).json(new ApiResponse(200, room, 'Room fetched successfully'));
});

const updateRoom = asyncHandler(async (req, res) => {
  const room = await updateRoomService(req.params.id, req.user, req.body);

  return res.status(200).json(new ApiResponse(200, room, 'Room updated successfully'));
});

const updateRoomStatus = asyncHandler(async (req, res) => {
  const room = await updateRoomStatusService(req.params.id, req.body.status, req.user);

  return res.status(200).json(new ApiResponse(200, room, 'Room status updated successfully'));
});

const deleteRoom = asyncHandler(async (req, res) => {
  await deleteRoomService(req.params.id, req.user);

  return res.status(200).json(new ApiResponse(200, null, 'Room deleted successfully'));
});

export { createRoom, getRooms, getRoomById, updateRoom, updateRoomStatus, deleteRoom };
