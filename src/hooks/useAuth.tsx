import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { signOut as firebaseSignOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import { getUserByTelegramId, activateUserWithInvite } from '../services/users';
import { getInviteByToken, useInvite, isInviteValid } from '../services/invites';
import type { User, TelegramUser } from '../types';

interface AuthContextType {
  user: User | null;
  telegramUser: TelegramUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (telegramUser: TelegramUser) => Promise<User | null>;
  signUp: (telegramUser: TelegramUser, inviteToken: string, name: string) => Promise<User | null>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [telegramUser, setTelegramUser] = useState<TelegramUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Try to get Telegram user from Mini App
  useEffect(() => {
    const initTelegram = async () => {
      try {
        // Check if running in Telegram Mini App
        const tg = (window as any).Telegram?.WebApp;
        if (tg?.initDataUnsafe?.user) {
          const tgUser = tg.initDataUnsafe.user as TelegramUser;
          setTelegramUser(tgUser);

          // Try to find existing user
          const existingUser = await getUserByTelegramId(tgUser.id);
          if (existingUser) {
            setUser(existingUser);
          }
        }
      } catch (error) {
        console.error('Failed to init Telegram:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initTelegram();
  }, []);

  // Sign in existing user
  const signIn = async (tgUser: TelegramUser): Promise<User | null> => {
    setTelegramUser(tgUser);
    const existingUser = await getUserByTelegramId(tgUser.id);
    if (existingUser) {
      setUser(existingUser);
      return existingUser;
    }
    return null;
  };

  // Sign up new user with invite
  const signUp = async (
    tgUser: TelegramUser,
    inviteToken: string,
    name: string
  ): Promise<User | null> => {
    // Validate invite
    const isValid = await isInviteValid(inviteToken);
    if (!isValid) {
      throw new Error('Invalid or expired invite');
    }

    const invite = await getInviteByToken(inviteToken);
    if (!invite) {
      throw new Error('Invite not found');
    }

    // Activate user (update existing or create new)
    const newUser = await activateUserWithInvite(
      tgUser.id,
      tgUser.username,
      name,
      invite.role,
      invite.createdBy,
      invite.reason,
      invite.context
    );

    // Mark invite as used
    await useInvite(invite.id, newUser.id);

    // Update inviter's list
    const { addInvitedUser } = await import('../services/users');
    await addInvitedUser(invite.createdBy, newUser.id);

    setUser(newUser);
    setTelegramUser(tgUser);

    return newUser;
  };

  // Sign out
  const signOut = async (): Promise<void> => {
    await firebaseSignOut(auth);
    setUser(null);
    setTelegramUser(null);
  };

  // Refresh user data
  const refreshUser = async (): Promise<void> => {
    if (!telegramUser) return;
    const refreshedUser = await getUserByTelegramId(telegramUser.id);
    if (refreshedUser) {
      setUser(refreshedUser);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        telegramUser,
        isLoading,
        isAuthenticated: !!user && user.hasAccess,
        signIn,
        signUp,
        signOut,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
