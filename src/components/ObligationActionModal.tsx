import { useState } from 'react';
import type { Obligation } from '../models';
import { useObligationsStore } from '../store/obligationsStore';
import { formatCents } from '../utils/amount';
import ActionModal from './ActionModal';
import type { ModalAction } from './ActionModal';

const DELETE_LABEL = 'Delete permanently';

interface ObligationActionModalProps {
  obligation: Obligation;
  onEdit: () => void;
  onClose: () => void;
}

export default function ObligationActionModal({ obligation, onEdit, onClose }: ObligationActionModalProps) {
  const remove = useObligationsStore((s) => s.remove);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setIsDeleting(true);
    setError(null);
    try {
      await remove(obligation.id);
      onClose();
    } catch (cause) {
      setIsDeleting(false);
      setError(cause instanceof Error ? `Unable to delete obligation: ${cause.message}` : 'Unable to delete obligation.');
    }
  };

  // Back takes the place of Delete, so an accidental double tap can't confirm the deletion.
  const actions: ModalAction[] = isConfirming
    ? [
        { label: DELETE_LABEL, icon: 'delete-forever', color: '#EF4444', onPress: () => void handleDelete() },
        {
          label: 'Back',
          icon: 'arrow-back',
          color: '#94A3B8',
          onPress: () => {
            setIsConfirming(false);
            setError(null);
          },
        },
      ]
    : [
        { label: 'Edit', icon: 'edit', color: '#3B82F6', onPress: onEdit },
        { label: 'Delete', icon: 'delete', color: '#EF4444', onPress: () => setIsConfirming(true) },
      ];

  return (
    <ActionModal
      title={isConfirming ? `Delete ${obligation.name}?` : obligation.name}
      subtitle={
        isConfirming
          ? "Its bills, including paid and skipped ones, will be deleted too. This can't be undone."
          : `₱${formatCents(obligation.amountCents)}`
      }
      error={error}
      actions={actions}
      busyLabel={isDeleting ? DELETE_LABEL : null}
      onClose={onClose}
    />
  );
}
