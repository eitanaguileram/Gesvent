import { createContext, useContext, useEffect, useState } from 'react';
import { getStoredToken, getStoredUser, logout as doLogout } from '../services/auth.service';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [token,   setToken]   = useState(null);
  const [loading, setLoading] = useState(true); // true mientras carga sesión guardada

  // Al montar, restaura la sesión si existe
  useEffect(() => {
    (async () => {
      try {
        const [storedToken, storedUser] = await Promise.all([
          getStoredToken(),
          getStoredUser(),
        ]);
        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(storedUser);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function logout() {
    await doLogout();
    setToken(null);
    setUser(null);
  }

  // Llamado después de login/register exitoso
  function setSession(userData, userToken) {
    setUser(userData);
    setToken(userToken);
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, setSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
