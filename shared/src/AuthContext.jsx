import React, { createContext, useContext, useState, useEffect } from 'react';

/**
 * createAuthContext — factory that returns AuthProvider + useAuth bound to a portal's token key.
 * Each portal calls this once with its own TOKEN_KEY.
 */
export function createAuthContext(tokenKey, getMe) {
  const AuthContext = createContext();

  const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      const loadUser = async () => {
        const token = localStorage.getItem(tokenKey);
        if (!token) { setLoading(false); return; }
        try {
          const userData = await getMe();
          setUser(userData);
        } catch (error) {
          if (!error.message?.includes('401')) {
            console.error('Failed to load user data:', error);
          }
          setUser(null);
        } finally {
          setLoading(false);
        }
      };
      loadUser();
    }, []);

    return (
      <AuthContext.Provider value={{ user, setUser, loading }}>
        {children}
      </AuthContext.Provider>
    );
  };

  const useAuth = () => useContext(AuthContext);

  return { AuthProvider, useAuth };
}
