import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createBed, createRoom, fetchRoomsBoard, updateBed, updateRoomStatus } from '../roomsThunk.js';

export function useRooms() {
  const dispatch = useDispatch();
  const state = useSelector((root) => root.rooms);

  const loadRooms = useCallback((params) => dispatch(fetchRoomsBoard(params)).unwrap(), [dispatch]);
  const addRoom = useCallback((payload) => dispatch(createRoom(payload)).unwrap(), [dispatch]);
  const changeRoomStatus = useCallback(
    (roomId, status) => dispatch(updateRoomStatus({ roomId, status })).unwrap(),
    [dispatch],
  );
  const addBed = useCallback((payload) => dispatch(createBed(payload)).unwrap(), [dispatch]);
  const editBed = useCallback(
    (bedId, payload) => dispatch(updateBed({ bedId, payload })).unwrap(),
    [dispatch],
  );

  return { ...state, loadRooms, addRoom, changeRoomStatus, addBed, editBed };
}
