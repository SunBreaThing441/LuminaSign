import React, { createContext, useContext, useEffect, useState } from 'react';
import { secureStorage } from '@/utils/storage';
import {
  generateRandomHex,
  hashPasswordWithSalt,
  verifySaltedPassword,
} from '@/utils/crypto';

export type CivicRole =
  | 'Educator'
  | 'Civic Interpreter'
  | 'Community Member'
  | 'Accessibility Coordinator';

export type PreferredCommunicationMode =
  | 'ASL + Voice Output'
  | 'ASL Text Only'
  | 'Quick Phrases + Audio';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: CivicRole;
  preferredMode: PreferredCommunicationMode;
  organization?: string;
  createdAt: string;
  isDemo?: boolean;
}

interface StoredUserRecord extends UserProfile {
  salt: string;
  passwordHash: string;
}

export interface AuthSession {
  token: string;
  userId: string;
  issuedAt: string;
  expiresAt: string;
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
  role: CivicRole;
  preferredMode: PreferredCommunicationMode;
  organization?: string;
}

export interface UpdateProfileInput {
  name: string;
  role: CivicRole;
  preferredMode: PreferredCommunicationMode;
  organization?: string;
}

interface AuthContextType {
  user: UserProfile | null;
  session: AuthSession | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  error: string | null;
  clearError: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  signInDemo: () => Promise<void>;
  updateProfile: (input: UpdateProfileInput) => Promise<void>;
  logout: () => Promise<void>;
}

const USERS_STORAGE_KEY = 'luminasign_users_v1';
const SESSION_STORAGE_KEY = 'luminasign_session_v1';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const DEMO_ACCOUNT = {
  email: 'demo@luminasign.org',
  password: 'CivicAccess2026!',
  name: 'Dr. Elena Vance',
  role: 'Educator' as CivicRole,
  preferredMode: 'ASL + Voice Output' as PreferredCommunicationMode,
  organization: 'UNESCO Inclusive Civic Lab',
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function stripSecrets(record: StoredUserRecord): UserProfile {
  const { salt: _s, passwordHash: _p, ...profile } = record;
  return profile;
}

async function readUsers(): Promise<StoredUserRecord[]> {
  const raw = await secureStorage.getItem(USERS_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredUserRecord[]) : [];
  } catch {
    return [];
  }
}

async function writeUsers(users: StoredUserRecord[]): Promise<void> {
  await secureStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

async function ensureDemoUser(): Promise<StoredUserRecord[]> {
  const users = await readUsers();
  const existing = users.find(
    (u) => u.email.toLowerCase() === DEMO_ACCOUNT.email.toLowerCase()
  );
  if (existing) {
    return users;
  }

  const salt = generateRandomHex(16);
  const passwordHash = await hashPasswordWithSalt(DEMO_ACCOUNT.password, salt);
  const demoRecord: StoredUserRecord = {
    id: 'civic-demo-user',
    name: DEMO_ACCOUNT.name,
    email: DEMO_ACCOUNT.email,
    role: DEMO_ACCOUNT.role,
    preferredMode: DEMO_ACCOUNT.preferredMode,
    organization: DEMO_ACCOUNT.organization,
    createdAt: new Date().toISOString(),
    isDemo: true,
    salt,
    passwordHash,
  };
  const updated = [demoRecord, ...users];
  await writeUsers(updated);
  return updated;
}

function createSessionForUser(userId: string): AuthSession {
  const now = Date.now();
  return {
    token: `lumina_${generateRandomHex(24)}`,
    userId,
    issuedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isHydrating, setIsHydrating] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const users = await ensureDemoUser();
        const rawSession = await secureStorage.getItem(SESSION_STORAGE_KEY);
        if (!rawSession) {
          return;
        }
        const parsedSession = JSON.parse(rawSession) as AuthSession;
        const isExpired =
          !parsedSession?.expiresAt ||
          new Date(parsedSession.expiresAt).getTime() <= Date.now();

        if (isExpired) {
          await secureStorage.removeItem(SESSION_STORAGE_KEY);
          return;
        }

        const matchedUser = users.find((u) => u.id === parsedSession.userId);
        if (matchedUser && active) {
          setSession(parsedSession);
          setUser(stripSecrets(matchedUser));
        } else {
          await secureStorage.removeItem(SESSION_STORAGE_KEY);
        }
      } catch {
        await secureStorage.removeItem(SESSION_STORAGE_KEY);
      } finally {
        if (active) {
          setIsHydrating(false);
        }
      }
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const clearError = () => setError(null);

  const signIn = async (email: string, password: string) => {
    setError(null);
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      const msg = 'Please enter both your email address and password.';
      setError(msg);
      throw new Error(msg);
    }

    const users = await ensureDemoUser();
    const record = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!record) {
      const msg = 'No LuminaSign account was found for that email address.';
      setError(msg);
      throw new Error(msg);
    }

    const valid = await verifySaltedPassword(password, record.salt, record.passwordHash);
    if (!valid) {
      const msg = 'Incorrect password. Please verify your credentials and try again.';
      setError(msg);
      throw new Error(msg);
    }

    const nextSession = createSessionForUser(record.id);
    await secureStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    setUser(stripSecrets(record));
  };

  const signUp = async (input: SignUpInput) => {
    setError(null);
    const normalizedEmail = input.email.trim().toLowerCase();
    const trimmedName = input.name.trim();

    if (!trimmedName || !normalizedEmail || input.password.length < 8) {
      const msg = 'Name, valid email, and a password of at least 8 characters are required.';
      setError(msg);
      throw new Error(msg);
    }

    const users = await ensureDemoUser();
    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      const msg = 'An account with this email already exists. Please sign in instead.';
      setError(msg);
      throw new Error(msg);
    }

    const salt = generateRandomHex(16);
    const passwordHash = await hashPasswordWithSalt(input.password, salt);
    const newRecord: StoredUserRecord = {
      id: `user-${generateRandomHex(8)}`,
      name: trimmedName,
      email: normalizedEmail,
      role: input.role,
      preferredMode: input.preferredMode,
      organization: input.organization?.trim() || 'Civic Community',
      createdAt: new Date().toISOString(),
      salt,
      passwordHash,
    };

    await writeUsers([newRecord, ...users]);
    const nextSession = createSessionForUser(newRecord.id);
    await secureStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    setUser(stripSecrets(newRecord));
  };

  const signInDemo = async () => {
    await signIn(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password);
  };

  const updateProfile = async (input: UpdateProfileInput) => {
    if (!user) return;
    setError(null);
    const users = await readUsers();
    const updatedUsers = users.map((record) =>
      record.id === user.id
        ? {
            ...record,
            name: input.name.trim() || record.name,
            role: input.role,
            preferredMode: input.preferredMode,
            organization: input.organization?.trim() || record.organization,
          }
        : record
    );
    await writeUsers(updatedUsers);
    const updatedRecord = updatedUsers.find((r) => r.id === user.id);
    if (updatedRecord) {
      setUser(stripSecrets(updatedRecord));
    }
  };

  const logout = async () => {
    await secureStorage.removeItem(SESSION_STORAGE_KEY);
    setSession(null);
    setUser(null);
    setError(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isAuthenticated: Boolean(user && session),
        isHydrating,
        error,
        clearError,
        signIn,
        signUp,
        signInDemo,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
