import {
  collection,
  doc,
  setDoc,
  updateDoc,
  query,
  where,
  getDocs,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import type { Invite, UserRole } from '../types';

const INVITES_COLLECTION = 'invites';

// Generate unique token
function generateToken(): string {
  return `inv_${Date.now()}_${Math.random().toString(36).substr(2, 12)}`;
}

// Convert Firestore timestamp to Date
const toDate = (timestamp: Timestamp | Date): Date => {
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate();
  }
  return timestamp;
};

// Create new invite
export async function createInvite(
  createdBy: string,
  createdByName: string,
  role: UserRole,
  reason: string,
  context: string
): Promise<Invite> {
  const inviteId = `invite_${Date.now()}`;
  const token = generateToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const invite: Invite = {
    id: inviteId,
    createdBy,
    createdByName,
    role,
    reason,
    context,
    token,
    expiresAt,
    createdAt: now,
  };

  await setDoc(doc(db, INVITES_COLLECTION, inviteId), {
    ...invite,
    expiresAt: Timestamp.fromDate(expiresAt),
    createdAt: Timestamp.fromDate(now),
  });

  return invite;
}

// Get invite by token
export async function getInviteByToken(token: string): Promise<Invite | null> {
  const q = query(
    collection(db, INVITES_COLLECTION),
    where('token', '==', token)
  );
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) return null;

  const docSnap = querySnapshot.docs[0];
  const data = docSnap.data();

  return {
    ...data,
    id: docSnap.id,
    expiresAt: toDate(data.expiresAt),
    createdAt: toDate(data.createdAt),
  } as Invite;
}

// Mark invite as used
export async function useInvite(inviteId: string, usedBy: string): Promise<void> {
  const docRef = doc(db, INVITES_COLLECTION, inviteId);
  await updateDoc(docRef, { usedBy });
}

// Check if invite is valid (not used, not expired)
export async function isInviteValid(token: string): Promise<boolean> {
  const invite = await getInviteByToken(token);
  if (!invite) return false;
  if (invite.usedBy) return false;
  if (new Date() > invite.expiresAt) return false;
  return true;
}

// Get invites created by user
export async function getInvitesByUser(userId: string): Promise<Invite[]> {
  const q = query(
    collection(db, INVITES_COLLECTION),
    where('createdBy', '==', userId)
  );
  const querySnapshot = await getDocs(q);

  return querySnapshot.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      ...data,
      id: docSnap.id,
      expiresAt: toDate(data.expiresAt),
      createdAt: toDate(data.createdAt),
    } as Invite;
  });
}
