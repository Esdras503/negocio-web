import Icon from '../../Icon';
import BookingAgenda from './BookingAgenda';
import BookingStats from './BookingStats';
import StatusBadge from './StatusBadge';
import {
  BARBER_BUSINESS,
  BARBER_BUSINESS_HOURS,
  getBarber,
  getBarberService,
} from '../../../data/software/barberBookingDemo';
import {
  formatDateLong,
  formatDayNumber,
  formatMonthShort,
  formatTimeLabel,
  formatWeekdayShort,
  getBusinessHours,
  getNextOpenDate,
  getUpcomingBookings,
} from '../../../utils/barberBookings';

export default function BarberDashboard({
  bookings,
  now,
  onNewBooking,
  onOpenDetails,
  onEditBooking,
  onGoToCalendar,
  onGoToBookings,
  onGoToCustomer,
}) {
  const todayKey = now.date;
  const todayBookings = bookings.filter(
    (booking) => booking.date === todayKey,
  );
  const todayHours = getBusinessHours(todayKey, BARBER_BUSINESS_HOURS);
  const nextOpenDate = todayHours
    ? todayKey
    : getNextOpenDate(todayKey, BARBER_BUSINESS_HOURS, false);
  const upcomingBookings = getUpcomingBookings(bookings, now, 5);

  return (
    <div className="bw-view">
      <header className="bw-view-head">
        <div>
          <span className="bw-eyebrow">Panel administrativo</span>
          <h1>Resumen</h1>
          <p>
            {formatDateLong(todayKey)} ·{' '}
            {todayHours
              ? `Abierto de ${formatTimeLabel(
                  todayHours.open,
                )} a ${formatTimeLabel(todayHours.close)}`
              : nextOpenDate
                ? `Cerrado hoy · Próxima apertura: ${formatDateLong(
                    nextOpenDate,
                  )}`
                : 'Cerrado hoy'}
          </p>
        </div>
        <div className="bw-view-head__actions">
          <button
            type="button"
            className="bw-btn bw-btn--ghost"
            onClick={onGoToCustomer}
          >
            <Icon name="users" size={16} />
            Vista cliente
          </button>
          <button
            type="button"
            className="bw-btn bw-btn--gold"
            onClick={() => onNewBooking(todayKey)}
          >
            <Icon name="plus" size={16} />
            Nueva reserva
          </button>
        </div>
      </header>

      <div className="bw-demo-strip">
        <span className="bw-demo-strip__icon" aria-hidden="true">
          <Icon name="shield" size={17} />
        </span>
        <p>
          <strong>Entorno de demostración.</strong> Las citas son ficticias y
          los cambios se guardan solo en el almacenamiento local de este
          navegador. No se sincronizan con otros dispositivos.
        </p>
        <button type="button" className="bw-textbtn" onClick={onGoToCalendar}>
          Abrir calendario
          <Icon name="arrow-right" size={14} />
        </button>
      </div>

      <BookingStats bookings={bookings} todayKey={todayKey} />

      <div className="bw-dashboard-grid">
        <BookingAgenda
          title="Agenda de hoy"
          subtitle={formatDateLong(todayKey)}
          dateKey={todayKey}
          bookings={todayBookings}
          isClosed={!todayHours}
          onNew={onNewBooking}
          onOpenDetails={onOpenDetails}
          onEdit={onEditBooking}
        />

        <div className="bw-dashboard-side">
          <section className="bw-panel bw-upcoming" aria-label="Próximas citas">
            <header className="bw-panel__head">
              <div>
                <h2>Próximas citas</h2>
                <p className="bw-panel__subtitle">Pendientes y confirmadas</p>
              </div>
              <button
                type="button"
                className="bw-textbtn"
                onClick={onGoToBookings}
              >
                Ver todas
                <Icon name="arrow-right" size={14} />
              </button>
            </header>

            {upcomingBookings.length === 0 ? (
              <div className="bw-empty bw-empty--compact">
                <span className="bw-empty__icon" aria-hidden="true">
                  <Icon name="calendar" size={22} />
                </span>
                <strong>No hay próximas citas.</strong>
                <p>Crea una reserva para empezar a llenar la agenda.</p>
                <button
                  type="button"
                  className="bw-textbtn"
                  onClick={() => onNewBooking(todayKey)}
                >
                  Crear reserva
                  <Icon name="arrow-right" size={14} />
                </button>
              </div>
            ) : (
              <ul className="bw-upcoming__list">
                {upcomingBookings.map((booking) => {
                  const service = getBarberService(booking.serviceId);
                  const barber = getBarber(booking.barberId);

                  return (
                    <li key={booking.id}>
                      <button
                        type="button"
                        className="bw-upcoming__item"
                        onClick={() => onOpenDetails(booking.id)}
                        aria-label={`Ver reserva de ${booking.customerName} el ${formatDateLong(booking.date)}`}
                      >
                        <span className="bw-upcoming__date" aria-hidden="true">
                          <span>{formatWeekdayShort(booking.date)}</span>
                          <strong>{formatDayNumber(booking.date)}</strong>
                          <small>{formatMonthShort(booking.date)}</small>
                        </span>
                        <span className="bw-upcoming__body">
                          <span className="bw-upcoming__top">
                            <strong>{booking.customerName}</strong>
                            <StatusBadge status={booking.status} />
                          </span>
                          <span className="bw-upcoming__meta">
                            {formatTimeLabel(booking.startTime)} ·{' '}
                            {service?.name ?? 'Servicio'} ·{' '}
                            {barber?.name ?? 'Barbero'}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="bw-panel bw-hours" aria-label="Horario de atención">
            <header className="bw-panel__head">
              <div>
                <h2>Horario de atención</h2>
                <p className="bw-panel__subtitle">
                  {BARBER_BUSINESS.location}
                </p>
              </div>
              <Icon name="clock" size={17} />
            </header>
            <dl className="bw-hours__list">
              {BARBER_BUSINESS.hours.map((entry) => (
                <div key={`${entry.days}-${entry.time}`}>
                  <dt>{entry.days}</dt>
                  <dd>{entry.time}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
