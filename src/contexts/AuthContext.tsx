import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../types';
import { getSetting, setSetting, deleteSetting } from '../database/settings';

const ACCOUNTS = [
  { id: 'admin@campus.ma', email: 'admin@campus.ma', password: 'admin123', role: 'admin' as const },
  { id: 'etudiant@campus.ma', email: 'etudiant@campus.ma', password: 'etudiant123', role: 'student' as const },
];

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  login: async () => false,
  logout: () => {},
  isLoading: true,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const storedUserId = getSetting('current_user_id');
      if (storedUserId) {
        const account = ACCOUNTS.find(a => a.id === storedUserId);
        if (account) {
          setUser({ id: account.id, email: account.email, role: account.role });
        }
      }
    } catch (e) {
      console.warn('Failed to restore session:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    const account = ACCOUNTS.find(a => a.email === email && a.password === password);
    if (!account) return false;

    const u: User = { id: account.id, email: account.email, role: account.role };
    setUser(u);
    setSetting('current_user_id', account.id);
    return true;
  };

  const logout = () => {
    setUser(null);
    deleteSetting('current_user_id');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
