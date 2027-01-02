import { pick, type Row } from '../production/ProductionUi';
import type { VerifyStep } from '../../../services/dispatchService';

/** Field readers for dispatch / gate pass records. Several key names are accepted for each value. */

export const dispatchNo = (r: Row) => String(pick(r, ['dispatch_number', 'dispatch_no']) ?? `Dispatch #${pick(r, ['dispatch_id', 'id'])}`);
export const dispatchId = (r: Row) => String(pick(r, ['dispatch_id', 'id']));
export const passNo = (r: Row) => pick(r, ['gate_pass_number', 'gate_pass.gate_pass_number']) as string | undefined;
export const hasExited = (r: Row) =>
  /^EXITED$/i.test(String(pick(r, ['status']) ?? '')) || pick(r, ['gate_exit_at', 'gate_pass.gate_exit_at']) !== undefined;

export const VERIFY_STEPS: { step: VerifyStep; label: string; short: string }[] = [
  { step: 'godown', label: 'Godown / packaging', short: 'Godown' },
  { step: 'weighbridge', label: 'Weighbridge', short: 'Scale' },
  { step: 'accounts', label: 'Accounts / payment', short: 'Accounts' },
];

export function isVerified(r: Row, step: VerifyStep): boolean {
  const names = step === 'accounts' ? ['accounts', 'payment'] : step === 'godown' ? ['godown', 'packaging'] : ['weighbridge'];
  return names.some((n) => {
    const flag = pick(r, [`${n}_verified`, `is_${n}_verified`, `verifications.${n}.verified`, `verification.${n}_verified`]);
    if (flag === true || flag === 'true') return true;
    return pick(r, [`${n}_verified_at`, `${n}_verified_by`, `verifications.${n}.verified_at`]) !== undefined;
  });
}

/** Which verification buttons each role gets (backend enforces the same rule). */
export const ROLE_VERIFY: Record<string, VerifyStep[]> = {
  owner: ['godown', 'weighbridge', 'accounts'],
  supervisor: ['godown', 'weighbridge'],
  godown_incharge: ['godown'],
  finished_stock: ['godown'],
  weighbridge: ['weighbridge'],
  accounts: ['accounts'],
  sales_dispatch: ['accounts'],
};

export const OFFICE_ROLES = ['owner', 'accounts', 'sales_dispatch'];
