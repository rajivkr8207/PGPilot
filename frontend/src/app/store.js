import { configureStore } from "@reduxjs/toolkit";
import themeReducer from "../features/theme/themeSlice.js";

import { bindAuthStore } from "../lib/api.js";

export const store = configureStore({
  reducer: {
    theme: themeReducer,

  },
});

bindAuthStore(store);