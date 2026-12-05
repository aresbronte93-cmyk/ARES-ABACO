/**
 * Payload-First Security TDD & Dirty Dozen Verification Suite for Ábaco Firestore Rules.
 * Validates schema invariants, bounds, and adversarial payload rejection criteria
 * synchronized with `firebase-blueprint.json` and `firestore.rules`.
 */

interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  expectedOutcome: 'PERMISSION_DENIED';
  reason: string;
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Investment Create',
    collection: '/investments/hack-cdt',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'request.auth is null; fails isVerifiedUser() and isAdmin()',
    payload: { name: 'CDT Falso', annualRate: 0.99, isPublic: true },
  },
  {
    id: 2,
    name: 'Unauthenticated Salary Tampering',
    collection: '/public_config/overview',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'request.auth is null on public_config update',
    payload: { monthlyIncome: 999999999 },
  },
  {
    id: 3,
    name: 'Non-Admin Authenticated Write',
    collection: '/investments/cdt-2',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'Authenticated user lacks admin email and /admins/{uid} document',
    payload: { name: 'CDT No Autorizado', annualRate: 0.15, isPublic: true },
  },
  {
    id: 4,
    name: 'Unverified Email Spoof Attack',
    collection: '/public_config/overview',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'email_verified is false; fails isVerifiedUser()',
    payload: { monthlyIncome: 12000000 },
  },
  {
    id: 5,
    name: 'Self-Privilege Escalation',
    collection: '/admins/attacker-uid',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'Non-admin cannot write to /admins/{adminId}',
    payload: { role: 'admin' },
  },
  {
    id: 6,
    name: 'Cross-User PII Read & List',
    collection: '/users/victim-uid',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'Non-admin cannot read or list another user document containing email/birthDate',
    payload: { query: 'get_or_list_other_users' },
  },
  {
    id: 7,
    name: 'Cross-User Profile Hijack & Email Spoof',
    collection: '/users/victim-uid',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'uid and email must equal request.auth.uid and request.auth.token.email',
    payload: { uid: 'victim-uid', email: 'victim@gmail.com', fullName: 'Hijack' },
  },
  {
    id: 8,
    name: 'Retroactive initialNetWorth Forgery',
    collection: '/users/client-uid',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'Owner update enforces incoming().initialNetWorth == existing().initialNetWorth',
    payload: { initialNetWorth: 1, currentNetWorth: 50000000 },
  },
  {
    id: 9,
    name: 'Ghost Field Injection',
    collection: '/users/client-uid',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'Extra key `isAdmin` rejected by data.keys().hasOnly(...)',
    payload: { fullName: 'Cliente', isAdmin: true },
  },
  {
    id: 10,
    name: 'Invalid Birth Date Format',
    collection: '/users/client-uid',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'birthDate must match ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ and size 10',
    payload: { birthDate: 'not-a-date' },
  },
  {
    id: 11,
    name: 'Client-Forged Timestamp or Mutated createdAt',
    collection: '/public_config/overview',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'updatedAt !== request.time or mutated createdAt rejected',
    payload: { createdAt: '2024-01-01T00:00:00Z', updatedAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 12,
    name: 'Unfiltered Draft Listing Attempt',
    collection: '/investments',
    expectedOutcome: 'PERMISSION_DENIED',
    reason: 'allow list requires existing().isPublic == true || isAdmin()',
    payload: { query: 'all_documents_including_private' },
  },
];
