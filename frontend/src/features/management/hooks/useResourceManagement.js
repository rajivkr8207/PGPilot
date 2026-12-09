import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  clearMutationError,
} from "../managementSlice.js";
import {
  createResource,
  deleteResource,
  fetchFormOptions,
  fetchOperationsData,
  fetchResource,
  performResourceAction,
  updateResource,
} from "../managementThunks.js";

function useResourceManagement(resource, role) {
  const dispatch = useDispatch();
  const state = useSelector((store) => store.management);

  const load = useCallback(
    (page = 1) => dispatch(fetchResource({ resource, page })),
    [dispatch, resource],
  );
  const loadOptions = useCallback(
    () => dispatch(fetchFormOptions({ resource, role })),
    [dispatch, resource, role],
  );
  const loadOperations = useCallback(
    () => dispatch(fetchOperationsData({ role })),
    [dispatch, role],
  );
  const create = useCallback(
    (payload) => dispatch(createResource({ resource, payload })),
    [dispatch, resource],
  );
  const update = useCallback(
    (id, payload) => dispatch(updateResource({ resource, id, payload })),
    [dispatch, resource],
  );
  const remove = useCallback(
    (id) => dispatch(deleteResource({ resource, id })),
    [dispatch, resource],
  );
  const action = useCallback(
    (id, actionName, payload) =>
      dispatch(performResourceAction({ resource, id, action: actionName, payload })),
    [dispatch, resource],
  );

  return {
    ...state,
    load,
    loadOptions,
    loadOperations,
    create,
    update,
    remove,
    action,
    clearMutationError: () => dispatch(clearMutationError()),
  };
}

export default useResourceManagement;
