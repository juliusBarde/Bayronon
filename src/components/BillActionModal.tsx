import { useState } from 'react';
import type { Bill, ResolvedStatus } from '../models';
import { useOccurrencesStore } from '../store/occurrencesStore';
import { formatCents } from '../utils/amount';
import { formatDisplayDate } from '../utils/recurrence';
import ActionModal from './ActionModal';

const ACTIONS = [
  { status: 'paid', label: 'Mark as paid', icon: 'check-circle', color: '#22C55E' },
  { status: 'skipped', label: 'Skip', icon: 'skip-next', color: '#94A3B8' },
] as const;

interface BillActionModalProps {
  bill: Bill;
  onClose: () => void;
}

export default function BillActionModal({ bill, onClose }: BillActionModalProps) {
  const resolve = useOccurrencesStore((s) => s.resolve);
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAction = async (status: ResolvedStatus, label: string) => {
    setBusyLabel(label);
    setError(null);
    try {
      await resolve(bill, status);
      onClose();
    } catch (cause) {
      setBusyLabel(null);
      setError(cause instanceof Error ? `Unable to update bill: ${cause.message}` : 'Unable to update bill.');
    }
  };

  return (
    <ActionModal
      title={bill.name}
      subtitle={`₱${formatCents(bill.amountCents)} · Due ${formatDisplayDate(bill.dueDate)}`}
      error={error}
      actions={ACTIONS.map(({ status, label, icon, color }) => ({
        label,
        icon,
        color,
        onPress: () => void handleAction(status, label),
      }))}
      busyLabel={busyLabel}
      onClose={onClose}
    />
  );
}
