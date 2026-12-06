import { useCallback, useEffect, useMemo, useState } from "react";
import AuthContext from "./AuthContext";
import {
  clearTokens,
  getCurrentTeacher,
  hasAccessToken,
  loginTeacher,
  logoutTeacher,
  registerTeacher,
  saveTokens,
} from "../api/auth";

function AuthProvider({ children }) {
  const [teacher, setTeacher] = useState(null);
  const [isLoading, setIsLoading] = useState(() => hasAccessToken());
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;
    if (!hasAccessToken()) {
      return () => {
        active = false;
      };
    }

    getCurrentTeacher()
      .then((currentTeacher) => {
        if (active) setTeacher(currentTeacher);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401) clearTokens();
        setAuthError(error.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const authenticate = useCallback(async (action) => {
    const session = await action();
    saveTokens(session);
    setTeacher(session.teacher);
    setAuthError("");
    return session.teacher;
  }, []);

  const signIn = useCallback(
    (credentials) => authenticate(() => loginTeacher(credentials)),
    [authenticate],
  );
  const createAccount = useCallback(
    (details) => authenticate(() => registerTeacher(details)),
    [authenticate],
  );
  const signOut = useCallback(async () => {
    const refresh = window.sessionStorage.getItem("lectureiq-refresh-token");
    try {
      if (refresh) await logoutTeacher();
      setAuthError("");
    } catch (error) {
      setAuthError(`Signed out on this device, but the server could not revoke the session: ${error.message}`);
      throw error;
    } finally {
      clearTokens();
      setTeacher(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      teacher,
      isLoading,
      authError,
      signIn,
      createAccount,
      signOut,
    }),
    [teacher, isLoading, authError, signIn, createAccount, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
