import { useState } from 'react';
import Dialog from './Dialog';
import Icon from '../../Icon';
import StatusBadge from './StatusBadge';
import {
  getBarber,
  getBarberService,
} from '../../../data/software/barberBookingDemo';
import {
  STATUS_DESCRIPTIONS,
  formatCurrency,
  formatDateLong,
  formatDuration,
  formatTimeLabel,
  formatTimestamp,
  isBookingActive,
} from '../../../utils/barberBookings';

export default function BookingDetails({
  booking,
  onClose,
  onEdit,
  onStatusChange,
  onRequestCancel,
}) {
  const [error, setError] = useState('');
  const service = getBarberService(booking.serviceId);
  const barber = getBarber(booking.barberId);
  const editable = isBookingActive(booking.status);
  const cancellable =
    booking.status === 'pending' || booking.status === 'confirmed';

  const primaryAction =
    booking.status === 'pending'
      ? { label: 'Confirmar cita', status: 'confirmed', icon: 'check' }
      : booking.status === 'confirmed'
        ? { label: 'Marcar completada', status: 'completed', icon: 'check' }
        : null;

  function applyStatus(status) {
    setError('');
    const result = onStatusChange(booking.id, status);
    if (!result.ok) {
      setError(result.errors?.[0] ?? 'No se pudo actualizar la reserva.');
    }
  }

  const footer = (
    <>
      <button type="button" className="bw-btn bw-btn--ghost" onClick={onClose}>
        Cerrar
      </button>
      {editable && (
        <button
          type="button"
          className="bw-btn bw-btn--ghost"
          onClick={() => onEdit(booking.id)}
        >
          <Icon name="calendar" size={15} />
          Editar
        </button>
      )}
      {cancellable && (
        <button
          type="button"
          className="bw-btn bw-btn--danger"
          onClick={() => onRequestCancel(booking.id)}
        >
          Cancelar cita
        </button>
      )}
      {primaryAction && (
        <button
          type="button"
          className="bw-btn bw-btn--gold"
          onClick={() => applyStatus(primaryAction.status)}
        >
          <Icon name={primaryAction.icon} size={15} />
          {primaryAction.label}
        </button>
      )}
    </>
  );

  return (
    <Dialog
      title="Detalle de la reserva"
      eyebrow="Cita administrativa"
      onClose={onClose}
      footer={footer}
    >
      {error && (
        <div className="bw-alert bw-alert--error" role="alert">
          <Icon name="shield" size={17} />
          <p>{error}</p>
        </div>
      )}

      <div className="bw-details__client">
        <div>
          <span className="bw-eyebrow">Cliente</span>
          <h3>{booking.customerName}</h3>
          <span className="bw-details__id">Reserva #{booking.id.slice(0, 8)}</span>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      <dl className="bw-details__grid">
        <div>
          <dt>Fecha</dt>
          <dd>{formatDateLong(booking.date)}</dd>
        </div>
        <div>
          <dt>Horario</dt>
          <dd>
            {formatTimeLabel(booking.startTime)} –{' '}
            {formatTimeLabel(booking.endTime)}
          </dd>
        </div>
        <div>
          <dt>Servicio</dt>
          <dd>{service?.name ?? 'Servicio no disponible'}</dd>
        </div>
        <div>
          <dt>Barbero</dt>
          <dd>{barber?.name ?? 'Barbero no disponible'}</dd>
        </div>
        <div>
          <dt>Duración</dt>
          <dd>{formatDuration(booking.durationMinutes)}</dd>
        </div>
        <div>
          <dt>Precio</dt>
          <dd>{formatCurrency(booking.price)}</dd>
        </div>
      </dl>

      <div className="bw-details__notes">
        <span className="bw-eyebrow">Notas</span>
        <p>{booking.notes || 'Sin notas para esta reserva.'}</p>
      </div>

      <div className="bw-details__status">
        <span className="bw-eyebrow">Estado de la cita</span>
        <p>{STATUS_DESCRIPTIONS[booking.status]}</p>
        <small>Última actualización: {formatTimestamp(booking.updatedAt)}</small>
      </div>
    </Dialog>
  );
}
