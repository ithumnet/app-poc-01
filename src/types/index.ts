// User roles
export type UserRole = 'ic' | 'manager' | 'mom';

export interface User {
  id: string;
  telegramId: number;
  telegramUsername?: string;
  name: string;
  role: UserRole;
  hasAccess: boolean; // Has access to the community
  about?: string;
  resume?: string; // Markdown content
  skills?: string[];
  links?: {
    github?: string;
    linkedin?: string;
    website?: string;
  };
  company?: string;
  invitedBy?: string; // User ID who invited
  inviteReason?: string; // Why they were invited
  inviteContext?: string; // How they worked together
  invitesLeft: number;
  invitedUsers: string[]; // User IDs of invited people
  createdAt: Date;
  updatedAt: Date;
}

export interface Invite {
  id: string;
  createdBy: string; // User ID
  createdByName: string;
  role: UserRole; // Role for invited person
  reason: string; // Why person is worthy
  context: string; // Work context
  token: string; // Unique invite token
  usedBy?: string; // User ID who used invite
  expiresAt: Date;
  createdAt: Date;
}

// What guests see (limited info)
export interface PublicProfile {
  id: string;
  role: UserRole;
  about?: string;
  resume?: string;
  skills?: string[];
  links?: {
    github?: string;
    linkedin?: string;
    website?: string;
  };
  inviteReason?: string;
  createdAt: Date;
  // Hidden for guests: name, company, telegramUsername
}

// What logged in users see
export interface FullProfile extends PublicProfile {
  name: string;
  company?: string;
  telegramUsername?: string;
  invitedBy?: {
    id: string;
    name: string;
  };
  invitedUsers: {
    id: string;
    name: string;
    role: UserRole;
  }[];
}

// Telegram Mini App user data
export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
}
