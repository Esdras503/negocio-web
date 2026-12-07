import Icon from '../../Icon';
import StatusBadge from './StatusBadge';
import {
  formatTimeLabel,
  isBookingActive,
  sortBookingsChronologically,
} from '../../../utils/barberBookings';
import {
  getBarber,
  getBarberService,
} from '../../../data/software/barberBookingDemo';

export default function BookingAgenda({
  title = 'Agenda del día',
  subtitle,
  dateKey,
  bookings,
  isClosed = false,
  emptyMessage,
  onNew,
  onOpenDetails,
  onEdit,
  showNew = true,
}) {
  const sortedBookings = sortBookingsChronologically(bookings);

  return (
    <section className="bw-panel bw-agenda" aria-label={title}>
      <header className="bw-panel__head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="bw-panel__subtitle">{subtitle}</p>}
        </div>
        <div className="bw-panel__head-actions">
          <span className="bw-count-pill">
            {sortedBookings.length}{' '}
            {sortedBookings.length === 1 ? 'reserva' : 'reservas'}
          </span>
          {showNew && onNew && (
            <button
              type="button"
              className="bw-iconbtn bw-iconbtn--label"
              onClick={() => onNew(dateKey)}
            >
              <Icon name="plus" size={15} />
              Nueva
            </button>
          )}
        </div>
      </header>

      {sortedBookings.length === 0 ? (
        <div className="bw-empty bw-empty--compact">
          <span className="bw-empty__icon" aria-hidden="true">
            <Icon name={isClosed ? 'clock' : 'calendar'} size={22} />
          </span>
          <strong>
            {isClosed
              ? 'La barbería está cerrada este día.'
              : emptyMessage || 'No hay reservas para este día.'}
          </strong>
          <p>
            {isClosed
              ? 'Elige otro día en el calendario para consultar su agenda.'
              : 'Puedes crear una nueva reserva para este día.'}
          </p>
          {!isClosed && onNew && showNew && (
            <button
              type="button"
              className="bw-textbtn"
              onClick={() => onNew(dateKey)}
            >
              Crear reserva
              <Icon name="arrow-right" size={14} />
            </button>
          )}
        </div>
      ) : (
        <ul className="bw-agenda__list">
          {sortedBookings.map((booking) => {
            const service = getBarberService(booking.serviceId);
            const barber = getBarber(booking.barberId);
            const editable = isBookingActive(booking.status);

            return (
              <li
                className={`bw-agenda__item${
                  booking.status === 'cancelled'
                    ? ' bw-agenda__item--cancelled'
                    : ''
                }`}
                key={booking.id}
              >
                <div className="bw-agenda__time">
                  <strong>{formatTimeLabel(booking.startTime)}</strong>
                  <span>hasta {formatTimeLabel(booking.endTime)}</span>
                </div>

                <div className="bw-agenda__main">
                  <div className="bw-agenda__top">
                    <h3>{booking.customerName}</h3>
                    <StatusBadge status={booking.status} />
                  </div>
                  <p className="bw-agenda__meta">
                    {service?.name ?? 'Servicio no disponible'}
                    <span aria-hidden="true">·</span>
                    {barber?.name ?? 'Barbero no disponible'}
                  </p>
                  <div className="bw-agenda__actions">
                    <button
                      type="button"
                      className="bw-textbtn"
                      onClick={() => onOpenDetails(booking.id)}
                    >
                      Ver detalle
                    </button>
                    {editable && (
                      <button
                        type="button"
                        className="bw-textbtn"
                        onClick={() => onEdit(booking.id)}
                      >
                        Reprogramar
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
