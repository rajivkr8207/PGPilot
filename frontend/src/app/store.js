import { configureStore } from "@reduxjs/toolkit";
import themeReducer from "../features/theme/themeSlice.js";
import authReducer from "../features/auth/authSlice.js";
import superadminReducer from "../features/superadmin/superadminSlice.js";
import ownerReducer from "../features/owner/ownerSlice.js";
import managerReducer from "../features/manager/managerSlice.js";
import managementReducer from "../features/management/managementSlice.js";
import { bindAuthStore } from "../lib/api.js";

export const store = configureStore({
  reducer: {
    theme: themeReducer,
    auth: authReducer,
    superadmin: superadminReducer,
    owner: ownerReducer,
    manager: managerReducer,
    management: managementReducer,
  },
});

bindAuthStore(store);