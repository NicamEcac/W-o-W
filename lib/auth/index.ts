/**
 * WHISPERS OF WAR — ADMIN AUTHENTICATION & RBAC ENGINE (Part 6)
 * Server-side & client-side role validation for SUPER_ADMIN and MATCH_ADMIN.
 */

import { AdminUser, AdminRole, AdminSession } from '@/types/admin';

export const INITIAL_ADMINS: (AdminUser & { passwordHash: string })[] = [
  {
    id: 'adm-000',
    email: 'infinitylanka.lk@gmail.com',
    name: 'Infinity LK (Super Admin)',
    role: 'SUPER_ADMIN',
    permissions: ['ALL'],
    createdAt: '2026-09-01T00:00:00.000Z',
    passwordHash: 'SuperAdmin2026!',
  },
  {
    id: 'adm-001',
    email: 'superadmin@whispersofwar.lk',
    name: 'Nisal Fernando (Tournament Director)',
    role: 'SUPER_ADMIN',
    permissions: ['ALL'],
    createdAt: '2026-09-01T00:00:00.000Z',
    passwordHash: 'SuperAdmin2026!',
  },
  {
    id: 'adm-002',
    email: 'admin@whispersofwar.lk',
    name: 'Infinity LK Lead Admin',
    role: 'SUPER_ADMIN',
    permissions: ['ALL'],
    createdAt: '2026-09-01T00:00:00.000Z',
    passwordHash: 'Admin@2026',
  },
  {
    id: 'adm-003',
    email: 'referee@whispersofwar.lk',
    name: 'Kasun Perera (Head Referee)',
    role: 'MATCH_ADMIN',
    permissions: [
      'VIEW_MATCHES',
      'SCHEDULE_MATCHES',
      'ENTER_RESULTS',
      'ENTER_KILLS',
      'MARK_WALKOVER',
      'UPDATE_MATCH_STATUS',
    ],
    createdAt: '2026-09-05T00:00:00.000Z',
    passwordHash: 'MatchAdmin2026!',
  },
  {
    id: 'adm-004',
    email: 'matchadmin@whispersofwar.lk',
    name: 'Lahiru Silva (Match Official)',
    role: 'MATCH_ADMIN',
    permissions: [
      'VIEW_MATCHES',
      'SCHEDULE_MATCHES',
      'ENTER_RESULTS',
      'ENTER_KILLS',
      'MARK_WALKOVER',
      'UPDATE_MATCH_STATUS',
    ],
    createdAt: '2026-09-05T00:00:00.000Z',
    passwordHash: 'MatchAdmin2026!',
  },
];

/**
 * Validates permission by role
 */
export function hasPermission(
  role: AdminRole | undefined,
  action:
    | 'MANAGE_REGISTRATIONS'
    | 'APPROVE_TEAM'
    | 'REJECT_TEAM'
    | 'MANAGE_SETTINGS'
    | 'CHANGE_TEAM_LIMIT'
    | 'EDIT_HOMEPAGE'
    | 'MANAGE_ADMINS'
    | 'ENTER_RESULTS'
    | 'MARK_WALKOVER'
    | 'VIEW_MATCHES'
    | 'SCHEDULE_MATCHES'
): boolean {
  if (!role) return false;
  if (role === 'SUPER_ADMIN') return true;

  // MATCH_ADMIN restrictions
  switch (action) {
    case 'ENTER_RESULTS':
    case 'MARK_WALKOVER':
    case 'VIEW_MATCHES':
    case 'SCHEDULE_MATCHES':
      return true;
    case 'MANAGE_REGISTRATIONS':
    case 'APPROVE_TEAM':
    case 'REJECT_TEAM':
    case 'MANAGE_SETTINGS':
    case 'CHANGE_TEAM_LIMIT':
    case 'EDIT_HOMEPAGE':
    case 'MANAGE_ADMINS':
    default:
      return false;
  }
}

/**
 * Verify credentials against stored admins
 */
export function authenticateAdmin(
  email: string,
  passwordAttempt: string
): { success: boolean; user?: AdminUser; error?: string } {
  const normalizedEmail = email.trim().toLowerCase();
  const admin = INITIAL_ADMINS.find(
    (a) => a.email.toLowerCase() === normalizedEmail
  );

  if (!admin) {
    return { success: false, error: 'No administrator account found with this email.' };
  }

  if (admin.passwordHash !== passwordAttempt) {
    return { success: false, error: 'Invalid password. Please check your credentials.' };
  }

  const { passwordHash: _, ...safeUser } = admin;
  return {
    success: true,
    user: {
      ...safeUser,
      lastLogin: new Date().toISOString(),
    },
  };
}

export * from '@/types/admin';
