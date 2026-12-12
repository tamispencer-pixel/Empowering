import { User } from 'firebase/auth';
import { doc, getDocFromServer } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { SYSTEM_DIAGNOSTIC } from '../constants/branding';

export const CANONICAL_PROGRAMS = [
  'Prop 36',
  'Anger Management',
  'Domestic Violence',
  'Parenting Class',
  'Sober Transitional Housing',
  'Employment & Construction Trades',
  'Youth Programs',
  'Centralized Intake',
] as const;

export type CanonicalProgram = (typeof CANONICAL_PROGRAMS)[number];

/**
 * Single source of truth for verified APWTH administrator authorization.
 * Enforces both the approved organizational email AND verified email state
 * to match Firestore security rules (`email_verified == true`).
 */
export function isVerifiedAdmin(user: User | null | undefined): boolean {
  if (!user || !user.email) return false;
  return (
    user.email.trim().toLowerCase() === SYSTEM_DIAGNOSTIC.primaryAdminEmail.toLowerCase() &&
    user.emailVerified === true
  );
}

/**
 * Maps raw program titles from Google Forms, booking modals, or external webhooks
 * into canonical APWTH program categories so every submission renders in #admin charts & filters.
 */
export function normalizeProgramName(raw?: string | null): CanonicalProgram {
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return 'Centralized Intake';
  if (val.includes('prop 36') || val.includes('prop36') || val.includes('diversion')) {
    return 'Prop 36';
  }
  if (val.includes('anger')) {
    return 'Anger Management';
  }
  if (val.includes('domestic') || val.includes('batterer') || val === 'dv' || val.includes(' dv ')) {
    return 'Domestic Violence';
  }
  if (val.includes('parent')) {
    return 'Parenting Class';
  }
  if (val.includes('hous') || val.includes('sober') || val.includes('transitional') || val.includes('aging') || val.includes('real estate')) {
    return 'Sober Transitional Housing';
  }
  if (val.includes('employ') || val.includes('ojt') || val.includes('workforce') || val.includes('construction') || val.includes('trade') || val.includes('job')) {
    return 'Employment & Construction Trades';
  }
  if (val.includes('youth') || val.includes('intern') || val.includes('mentor')) {
    return 'Youth Programs';
  }
  return 'Centralized Intake';
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;

export async function testFirestoreConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
