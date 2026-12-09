import { createSlice } from "@reduxjs/toolkit";
import {
  login,
  logout,
  registerAccount,
  restoreSession,
} from "./authThunk.js";

const initialState = {
  user: null,
  status: "checking",
  error: null,
  registrationStatus: "idle",
  registrationError: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuth(state) {
      state.user = null;
      state.status = "unauthenticated";
      state.error = null;
    },
    clearAuthError(state) {
      state.error = null;
    },
    clearRegistrationError(state) {
      state.registrationError = null;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(restoreSession.pending, (state) => {
        state.status = "checking";
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        if (state.status !== "checking") return;
        state.user = action.payload;
        state.status = "authenticated";
        state.error = null;
      })
      .addCase(restoreSession.rejected, (state) => {
        if (state.status !== "checking") return;
        state.user = null;
        state.status = "unauthenticated";
      })
      .addCase(login.pending, (state) => {
        state.status = "authenticating";
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = "authenticated";
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.user = null;
        state.status = "unauthenticated";
        state.error = action.payload || action.error.message;
      })
      .addCase(logout.pending, (state) => {
        state.status = "loggingOut";
        state.error = null;
      })
      .addCase(logout.fulfilled, () => ({
        ...initialState,
        status: "unauthenticated",
      }))
      .addCase(logout.rejected, (state, action) => {
        state.status = "authenticated";
        state.error = action.payload || action.error.message;
      })
      .addCase(registerAccount.pending, (state) => {
        state.registrationStatus = "loading";
        state.registrationError = null;
      })
      .addCase(registerAccount.fulfilled, (state) => {
        state.registrationStatus = "succeeded";
        state.registrationError = null;
      })
      .addCase(registerAccount.rejected, (state, action) => {
        state.registrationStatus = "failed";
        state.registrationError = action.payload || action.error.message;
      });
  },
});

export const { clearAuth, clearAuthError, clearRegistrationError } = authSlice.actions;
export default authSlice.reducer;
