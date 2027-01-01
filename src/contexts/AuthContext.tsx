import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { authAPI, householdAPI, User, Household, setCsrfToken } from '../services/api';

interface HouseholdContextValue {
  household: Household | null;
  householdRole: string | null;
  householdLoading: boolean;
  householdError: string | null;
  createHousehold: () => Promise<void>;
  switchHousehold: (householdId: string) => Promise<void>;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshUser: () => Promise<void>;
  household: HouseholdContextValue;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [household, setHousehold] = useState<Household | null>(null);
  const [householdRole, setHouseholdRole] = useState<string | null>(null);
  const [householdLoading, setHouseholdLoading] = useState(false);
  const [householdError, setHouseholdError] = useState<string | null>(null);

  useEffect(() => {
    refreshUser();
  }, []);

  const refreshUser = async () => {
    if (!import.meta.env['VITE_API_URL']) { setLoading(false); return; }
    setLoading(true);
    try {
      const data = await authAPI.me();
      setUser(data.data);
      setError(null);
      
      // Fetch CSRF token for authenticated session
      try {
        const csrfData = await authAPI.csrf();
        if (csrfData.data.csrf_token) {
          setCsrfToken(csrfData.data.csrf_token);
        }
      } catch {
        console.warn('Failed to fetch CSRF token');
      }
    } catch {
      setUser(null);
      setCsrfToken(null);
    } finally {
      setLoading(false);
    }
  };

  const loadHousehold = async () => {
    setHouseholdLoading(true);
    setHouseholdError(null);
    try {
      if (!user) {
        setHousehold(null);
        setHouseholdRole(null);
        return;
      }
      const data = await householdAPI.getMy();
      setHousehold(data.data.household);
      setHouseholdRole(data.data.role);
    } catch (e: any) {
      if (e.message !== 'No household associated') {
        setHouseholdError(e.message);
      }
      setHousehold(null);
      setHouseholdRole(null);
    } finally {
      setHouseholdLoading(false);
    }
  };

  useEffect(() => {
    loadHousehold();
  }, [user]);

  const login = async (email: string, password: string) => {
    setError(null);
    setLoading(true);
    try {
      const response = await authAPI.login({ email, password });
      if (response.data.csrf_token) {
        setCsrfToken(response.data.csrf_token);
      }
      await refreshUser();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed');
      throw e;
    } finally {
      setLoading(false);
    }
  };

  const register = async (email: string, password: string, displayName: string) => {
    setError(null);
    setLoading(true);
    try {
      const response = await authAPI.register({ email, password, display_name: displayName });
      if (response.data.csrf_token) {
        setCsrfToken(response.data.csrf_token);
      }
      await refreshUser();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Registration failed');
      throw e;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setError(null);
    setLoading(true);
    try {
      await authAPI.logout();
      setUser(null);
      setHousehold(null);
      setHouseholdRole(null);
      setCsrfToken(null);
    } finally {
      setLoading(false);
    }
  };

  const logoutAll = async () => {
    setError(null);
    setLoading(true);
    try {
      await authAPI.logoutAll();
      setUser(null);
      setHousehold(null);
      setHouseholdRole(null);
      setCsrfToken(null);
    } finally {
      setLoading(false);
    }
  };

  const createHousehold = async () => {
    setHouseholdLoading(true);
    setHouseholdError(null);
    try {
      const data = await householdAPI.create();
      setHousehold(data.data.household);
      setHouseholdRole(data.data.role);
    } catch (e) {
      setHouseholdError(e instanceof Error ? e.message : 'Failed to create household');
      throw e;
    } finally {
      setHouseholdLoading(false);
    }
  };

  const switchHousehold = async (householdId: string) => {
    setHouseholdLoading(true);
    setHouseholdError(null);
    try {
      const data = await householdAPI.switch(householdId);
      setHousehold(data.data.household);
      setHouseholdRole(data.data.role);
    } catch (e) {
      setHouseholdError(e instanceof Error ? e.message : 'Failed to switch household');
      throw e;
    } finally {
      setHouseholdLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      error, 
      login, 
      register, 
      logout, 
      logoutAll, 
      refreshUser,
      household: { household, householdRole, householdLoading, householdError, createHousehold, switchHousehold }
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
