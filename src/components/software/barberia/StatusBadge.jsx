import { STATUS_LABELS } from '../../../utils/barberBookings';

export default function StatusBadge({ status }) {
  const label = STATUS_LABELS[status];
  if (!label) return null;

  return (
    <span className={`bw-status bw-status--${status}`}>
      <span className="bw-status__dot" aria-hidden="true" />
      {label}
    </span>
  );
}
