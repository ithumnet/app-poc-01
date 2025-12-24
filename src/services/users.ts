import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import type { User, PublicProfile, FullProfile, UserRole } from '../types';

const USERS_COLLECTION = 'users';

// Convert Firestore timestamp to Date
const toDate = (timestamp: Timestamp | Date): Date => {
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate();
  }
  return timestamp;
};

// Get user by ID
export async function getUserById(userId: string): Promise<User | null> {
  const docRef = doc(db, USERS_COLLECTION, userId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) return null;

  const data = docSnap.data();
  return {
    ...data,
    id: docSnap.id,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  } as User;
}

// Get user by Telegram ID
export async function getUserByTelegramId(telegramId: number): Promise<User | null> {
  const q = query(
    collection(db, USERS_COLLECTION),
    where('telegramId', '==', telegramId)
  );
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) return null;

  const docSnap = querySnapshot.docs[0];
  const data = docSnap.data();
  return {
    ...data,
    id: docSnap.id,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  } as User;
}

// Get public profile (for guests)
export async function getPublicProfile(userId: string): Promise<PublicProfile | null> {
  const user = await getUserById(userId);
  if (!user) return null;

  return {
    id: user.id,
    role: user.role,
    about: user.about,
    resume: user.resume,
    skills: user.skills,
    links: user.links,
    inviteReason: user.inviteReason,
    createdAt: user.createdAt,
  };
}

// Get full profile (for logged in users)
export async function getFullProfile(userId: string): Promise<FullProfile | null> {
  const user = await getUserById(userId);
  if (!user) return null;

  // Get inviter info
  let invitedBy: { id: string; name: string } | undefined;
  if (user.invitedBy) {
    const inviter = await getUserById(user.invitedBy);
    if (inviter) {
      invitedBy = { id: inviter.id, name: inviter.name };
    }
  }

  // Get invited users info
  const invitedUsers: { id: string; name: string; role: UserRole }[] = [];
  for (const invitedId of user.invitedUsers || []) {
    const invited = await getUserById(invitedId);
    if (invited) {
      invitedUsers.push({ id: invited.id, name: invited.name, role: invited.role });
    }
  }

  return {
    id: user.id,
    role: user.role,
    about: user.about,
    resume: user.resume,
    skills: user.skills,
    links: user.links,
    inviteReason: user.inviteReason,
    createdAt: user.createdAt,
    name: user.name,
    company: user.company,
    telegramUsername: user.telegramUsername,
    invitedBy,
    invitedUsers,
  };
}

// Create new user
export async function createUser(userData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
  const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const now = new Date();

  const user: User = {
    ...userData,
    id: userId,
    invitesLeft: userData.invitesLeft ?? 3,
    invitedUsers: userData.invitedUsers ?? [],
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(doc(db, USERS_COLLECTION, userId), {
    ...user,
    createdAt: Timestamp.fromDate(now),
    updatedAt: Timestamp.fromDate(now),
  });

  return user;
}

// Update user profile
export async function updateUser(
  userId: string,
  updates: Partial<Pick<User, 'name' | 'about' | 'resume' | 'skills' | 'links' | 'company'>>
): Promise<void> {
  const docRef = doc(db, USERS_COLLECTION, userId);
  await updateDoc(docRef, {
    ...updates,
    updatedAt: Timestamp.fromDate(new Date()),
  });
}

// Get all users with access (for member list)
export async function getAllUsers(): Promise<User[]> {
  const q = query(
    collection(db, USERS_COLLECTION),
    where('hasAccess', '==', true)
  );
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      ...data,
      id: docSnap.id,
      createdAt: toDate(data.createdAt),
      updatedAt: toDate(data.updatedAt),
    } as User;
  });
}

// Add invited user to inviter's list
export async function addInvitedUser(inviterId: string, invitedUserId: string): Promise<void> {
  const inviter = await getUserById(inviterId);
  if (!inviter) return;

  const invitedUsers = [...(inviter.invitedUsers || []), invitedUserId];
  const invitesLeft = Math.max(0, inviter.invitesLeft - 1);

  await updateDoc(doc(db, USERS_COLLECTION, inviterId), {
    invitedUsers,
    invitesLeft,
    updatedAt: Timestamp.fromDate(new Date()),
  });
}

// Activate user with invite (update existing or create new)
export async function activateUserWithInvite(
  telegramId: number,
  telegramUsername: string | undefined,
  name: string,
  role: UserRole,
  invitedBy: string,
  inviteReason: string,
  inviteContext?: string
): Promise<User> {
  const now = new Date();

  // Check if user already exists (created by bot)
  const existingUser = await getUserByTelegramId(telegramId);

  if (existingUser) {
    // Update existing user
    await updateDoc(doc(db, USERS_COLLECTION, existingUser.id), {
      name,
      role,
      hasAccess: true,
      invitedBy,
      inviteReason,
      inviteContext: inviteContext || null,
      invitesLeft: 3,
      telegramUsername: telegramUsername || existingUser.telegramUsername,
      updatedAt: Timestamp.fromDate(now),
    });

    return {
      ...existingUser,
      name,
      role,
      hasAccess: true,
      invitedBy,
      inviteReason,
      inviteContext,
      invitesLeft: 3,
      telegramUsername: telegramUsername || existingUser.telegramUsername,
      updatedAt: now,
    };
  }

  // Create new user
  const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const user: User = {
    id: userId,
    telegramId,
    telegramUsername,
    name,
    role,
    hasAccess: true,
    invitedBy,
    inviteReason,
    inviteContext,
    invitesLeft: 3,
    invitedUsers: [],
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(doc(db, USERS_COLLECTION, userId), {
    ...user,
    createdAt: Timestamp.fromDate(now),
    updatedAt: Timestamp.fromDate(now),
  });

  return user;
}
