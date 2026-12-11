import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice.js';
import themeReducer from '../features/theme/themeSlice.js';
import { bindAuthStore } from '../lib/api.js';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    theme: themeReducer,
  },
});

bindAuthStore(store);
