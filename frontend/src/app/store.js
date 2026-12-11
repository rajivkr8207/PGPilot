import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice.js';
import billingReducer from '../features/billing/billingSlice.js';
import complaintsReducer from '../features/complaints/complaintsSlice.js';
import foodMenuReducer from '../features/foodMenu/foodMenuSlice.js';
import ownerReducer from '../features/owner/ownerSlice.js';
import roomsReducer from '../features/rooms/roomsSlice.js';
import superadminReducer from '../features/superadmin/superadminSlice.js';
import tenantsReducer from '../features/tenants/tenantsSlice.js';
import themeReducer from '../features/theme/themeSlice.js';
import { bindAuthStore } from '../lib/api.js';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    owner: ownerReducer,
    rooms: roomsReducer,
    tenants: tenantsReducer,
    billing: billingReducer,
    complaints: complaintsReducer,
    foodMenu: foodMenuReducer,
    superadmin: superadminReducer,
    theme: themeReducer,
  },
});

bindAuthStore(store);
