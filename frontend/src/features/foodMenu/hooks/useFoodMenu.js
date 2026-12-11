import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchFoodMenus, removeFoodMenu, saveFoodMenu } from '../foodMenuThunk.js';

export function useFoodMenu() {
  const dispatch = useDispatch();
  const state = useSelector((root) => root.foodMenu);

  const loadMenus = useCallback((params) => dispatch(fetchFoodMenus(params)).unwrap(), [dispatch]);
  const saveMenu = useCallback(
    (menuId, payload) => dispatch(saveFoodMenu({ menuId, payload })).unwrap(),
    [dispatch],
  );
  const deleteMenu = useCallback((menuId) => dispatch(removeFoodMenu(menuId)).unwrap(), [dispatch]);

  return { ...state, loadMenus, saveMenu, deleteMenu };
}
