/**
 * WHISPERS OF WAR — ADMIN AUTHENTICATION & RBAC ENGINE (Part 6)
 * Server-side & client-side role validation for SUPER_ADMIN and MATCH_ADMIN.
 */

import { AdminRole } from '@/types/admin';

// Admin accounts and passwords are stored on the Google Apps Script backend
// (scripts/apps-script/Sync.gs → setupAdminAccounts). Nothing secret lives in the browser.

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

export * from '@/types/admin';
