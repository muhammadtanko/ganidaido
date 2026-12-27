/**
 * Role → permission map. Shared by the UI (to hide controls) and the mock
 * backend (to reject calls), so a real backend should enforce the same table.
 */
import type { EntityKind, PublicationStatus, UserRole } from '../types';

export type Action =
  | 'create:project' | 'edit:project' | 'delete:project'
  | 'create:update' | 'edit:update'
  | 'create:verification' | 'edit:verification'
  | 'create:feedback' | 'edit:feedback'
  | 'create:commitment' | 'edit:commitment'
  | 'workflow:approve' | 'workflow:reject' | 'workflow:publish' | 'workflow:submit-review'
  | 'view:internal' | 'view:safeguarding-admin' | 'view:audit'
  | 'manage:referrals' | 'view:all-referrals' | 'approve:closures' | 'view:referral-reports'
  | 'manage:users' | 'manage:reference'
  | 'export:data';

export const PERMISSIONS: Record<UserRole, Action[]> = {
  Administrator: [
    'create:project', 'edit:project', 'delete:project',
    'create:update', 'edit:update',
    'create:verification', 'edit:verification',
    'create:feedback', 'edit:feedback',
    'create:commitment', 'edit:commitment',
    'workflow:approve', 'workflow:reject', 'workflow:publish', 'workflow:submit-review',
    'view:internal', 'view:safeguarding-admin', 'view:audit',
    'manage:referrals', 'view:all-referrals', 'approve:closures', 'view:referral-reports',
    'manage:users', 'manage:reference',
    'export:data',
  ],
  'Data Entry': [
    'create:project', 'edit:project',
    'create:update', 'edit:update',
    'create:feedback', 'edit:feedback',
    'create:commitment', 'edit:commitment',
    'workflow:submit-review',
    'view:internal',
    'export:data',
  ],
  Verifier: [
    'create:verification', 'edit:verification',
    'workflow:submit-review',
    'view:internal',
  ],
  Approver: [
    'workflow:approve', 'workflow:reject', 'workflow:publish', 'workflow:submit-review',
    'view:internal',
    'export:data',
  ],
  'Community Focal': [
    'create:feedback', 'edit:feedback',
    'manage:referrals',
    'view:internal',
  ],
  'Advocacy Lead': [
    'create:commitment', 'edit:commitment',
    'workflow:submit-review',
    'view:internal',
    'export:data',
  ],
  'Public User': [],
};

export function roleCan(role: UserRole | undefined, action: Action): boolean {
  if (!role) return false;
  return PERMISSIONS[role]?.includes(action) ?? false;
}

export const EDIT_ACTION: Record<EntityKind, Action> = {
  project: 'edit:project',
  update: 'edit:update',
  verification: 'edit:verification',
  feedback: 'edit:feedback',
  commitment: 'edit:commitment',
};

export interface Transition {
  next: PublicationStatus;
  label: string;
  action: Action;
}

/** Publication workflow: Draft → Review → Approved → Published, with Rejected → Draft. */
export const TRANSITIONS: Record<PublicationStatus, Transition[]> = {
  Draft: [{ next: 'Review', label: 'Submit for review', action: 'workflow:submit-review' }],
  Review: [
    { next: 'Approved', label: 'Approve', action: 'workflow:approve' },
    { next: 'Rejected', label: 'Reject', action: 'workflow:reject' },
  ],
  Approved: [
    { next: 'Published', label: 'Publish', action: 'workflow:publish' },
    { next: 'Rejected', label: 'Reject', action: 'workflow:reject' },
  ],
  Rejected: [{ next: 'Draft', label: 'Return to draft', action: 'workflow:submit-review' }],
  Published: [{ next: 'Review', label: 'Unpublish', action: 'workflow:publish' }],
};

export function allowedTransitions(role: UserRole | undefined, current: PublicationStatus): Transition[] {
  return (TRANSITIONS[current] ?? []).filter(t => roleCan(role, t.action));
}
