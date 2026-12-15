import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthContext } from './authContext';
import { SESSION_EXPIRED_EVENT } from '../services/api';
import { authService } from '../services/authService';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => authService.hasStoredToken());
  const [sessionRestoreError, setSessionRestoreError] = useState('');
  const restoreRequestRef = useRef(null);
  const sessionVersionRef = useRef(0);

  const clearSession = useCallback(() => {
    sessionVersionRef.current += 1;
    authService.clearStoredSession();
    setUser(null);
    setSessionRestoreError('');
    setIsLoading(false);
  }, []);

  const retrySessionRestore = useCallback(() => {
    if (restoreRequestRef.current) return restoreRequestRef.current;
    if (!authService.hasStoredToken()) {
      setUser(null);
      setIsLoading(false);
      return Promise.resolve(null);
    }
    const version = sessionVersionRef.current;
    setIsLoading(true);
    setSessionRestoreError('');
    restoreRequestRef.current = authService.restoreSession()
      .then((currentUser) => {
        if (version === sessionVersionRef.current) setUser(currentUser);
        return currentUser;
      })
      .catch((error) => {
        if (version !== sessionVersionRef.current) return null;
        if (error.response?.status === 401) {
          clearSession();
        } else {
          setUser(null);
          setSessionRestoreError('Your session could not be verified right now. Check your connection and try again.');
        }
        return null;
      })
      .finally(() => {
        restoreRequestRef.current = null;
        if (version === sessionVersionRef.current) setIsLoading(false);
      });
    return restoreRequestRef.current;
  }, [clearSession]);

  useEffect(() => {
    const onSessionExpired = () => clearSession();
    window.addEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);

    if (authService.hasStoredToken()) Promise.resolve().then(retrySessionRestore);

    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
    };
  }, [clearSession, retrySessionRestore]);

  const acceptSession = useCallback((result) => {
    sessionVersionRef.current += 1;
    authService.storeAccessToken(result.token);
    setUser(result.user);
    setSessionRestoreError('');
    setIsLoading(false);
    return result.user;
  }, []);

  const login = useCallback(async (credentials) => acceptSession(await authService.login(credentials)), [acceptSession]);
  const register = useCallback(async (details) => acceptSession(await authService.register(details)), [acceptSession]);

  const value = useMemo(() => ({ user, isLoading, sessionRestoreError, retrySessionRestore, isAuthenticated: Boolean(user), login, register, logout: clearSession }), [
    user, isLoading, sessionRestoreError, retrySessionRestore, login, register, clearSession
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
