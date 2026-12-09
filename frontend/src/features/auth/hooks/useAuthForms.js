import { useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import { clearAuthError, clearRegistrationError } from "../authSlice.js";
import { login, registerAccount } from "../authThunk.js";

export function useLoginForm(onSuccess) {
  const dispatch = useDispatch();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const submitLogin = async ({ identifier, password }) => {
    dispatch(clearAuthError());
    const result = await dispatch(login({ identifier: identifier.trim(), password }));
    if (login.fulfilled.match(result)) onSuccess?.(result.payload);
  };

  return {
    registerField: register,
    errors,
    isSubmitting,
    handleSubmit: handleSubmit(submitLogin),
  };
}

export function useRegisterForm(accountType) {
  const dispatch = useDispatch();
  const {
    register,
    handleSubmit,
    clearErrors,
    setError,
    formState: { errors, isSubmitting },
  } = useForm();

  const submitRegistration = async (values) => {
    dispatch(clearRegistrationError());
    clearErrors("root.server");
    const result = await dispatch(registerAccount({ ...values, accountType }));

    if (registerAccount.rejected.match(result)) {
      setError("root.server", {
        type: "server",
        message: result.payload || "Unable to create the account.",
      });
    }
  };

  return {
    registerField: register,
    errors,
    isSubmitting,
    handleRegisterSubmit: handleSubmit(submitRegistration),
  };
}
