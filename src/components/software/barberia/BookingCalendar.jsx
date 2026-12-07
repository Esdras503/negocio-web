import { useId, useMemo, useState } from 'react';
import Icon from '../../Icon';
import BookingAgenda from './BookingAgenda';
import {
  BARBER_BARBERS,
  BARBER_BUSINESS_HOURS,
} from '../../../data/software/barberBookingDemo';
import {
  BOOKING_STATUSES,
  STATUS_LABELS,
  formatDateLong,
  formatMonthYear,
  formatTimeLabel,
  getBusinessHours,
  getMonthCells,
  getSalvadorNow,
  shiftMonth,
} from '../../../utils/barberBookings';

const WEEKDAYS = [
  { short: 'Lun', title: 'Lunes' },
  { short: 'Mar', title: 'Martes' },
  { short: 'Mié', title: 'Miércoles' },
  { short: 'Jue', title: 'Jueves' },
  { short: 'Vie', title: 'Viernes' },
  { short: 'Sáb', title: 'Sábado' },
  { short: 'Dom', title: 'Domingo' },
];

const DEFAULT_FILTERS = { barberId: 'all', status: 'all' };

export default function BookingCalendar({
  bookings,
  selectedDate,
  onSelectDate,
  onNewBooking,
  onOpenDetails,
  onEditBooking,
}) {
  const now = useMemo(() => getSalvadorNow(), []);
  const barberFilterId = useId();
  const statusFilterId = useId();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const filteredBookings = useMemo(
    () =>
      bookings.filter(
        (booking) =>
          (filters.barberId === 'all' ||
            booking.barberId === filters.barberId) &&
          (filters.status === 'all' || booking.status === filters.status),
      ),
    [bookings, filters],
  );

  const countByDate = useMemo(() => {
    const counts = new Map();
    for (const booking of filteredBookings) {
      counts.set(booking.date, (counts.get(booking.date) ?? 0) + 1);
    }
    return counts;
  }, [filteredBookings]);

  const cells = useMemo(() => getMonthCells(selectedDate), [selectedDate]);
  const selectedHours = getBusinessHours(
    selectedDate,
    BARBER_BUSINESS_HOURS,
  );
  const selectedBookings = filteredBookings.filter(
    (booking) => booking.date === selectedDate,
  );
  const filtersApplied =
    filters.barberId !== 'all' || filters.status !== 'all';

  const selectedSubtitle = `${formatDateLong(selectedDate)} · ${
    selectedHours
      ? `${formatTimeLabel(selectedHours.open)} a ${formatTimeLabel(
          selectedHours.close,
        )}`
      : 'Cerrado'
  }`;

  function updateFilter(field, value) {
    setFilters((current) => ({ ...current, [field]: value }));
  }

  return (
    <div className="bw-view">
      <header className="bw-view-head">
        <div>
          <span className="bw-eyebrow">Agenda administrativa</span>
          <h1>Calendario</h1>
          <p>Consulta la disponibilidad y administra las citas por día.</p>
        </div>
        <div className="bw-view-head__actions">
          <button
            type="button"
            className="bw-btn bw-btn--gold"
            onClick={() => onNewBooking(selectedDate)}
          >
            <Icon name="plus" size={16} />
            Nueva reserva
          </button>
        </div>
      </header>

      <div className="bw-filters" role="group" aria-label="Filtros del calendario">
        <div className="bw-field">
          <label htmlFor={barberFilterId}>Barbero</label>
          <select
            id={barberFilterId}
            className="bw-select"
            value={filters.barberId}
            onChange={(event) => updateFilter('barberId', event.target.value)}
          >
            <option value="all">Todos los barberos</option>
            {BARBER_BARBERS.map((barber) => (
              <option value={barber.id} key={barber.id}>
                {barber.name}
              </option>
            ))}
          </select>
        </div>

        <div className="bw-field">
          <label htmlFor={statusFilterId}>Estado</label>
          <select
            id={statusFilterId}
            className="bw-select"
            value={filters.status}
            onChange={(event) => updateFilter('status', event.target.value)}
          >
            <option value="all">Todos los estados</option>
            {BOOKING_STATUSES.map((status) => (
              <option value={status} key={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="bw-btn bw-btn--ghost bw-btn--small bw-filters__clear"
          onClick={() => setFilters(DEFAULT_FILTERS)}
          disabled={!filtersApplied}
        >
          <Icon name="filter" size={14} />
          Limpiar filtros
        </button>
      </div>

      <div className="bw-calendar-layout">
        <section className="bw-panel bw-calendar" aria-labelledby="bw-calendar-title">
          <div className="bw-calendar__toolbar">
            <div>
              <span className="bw-eyebrow">Vista mensual</span>
              <h2 id="bw-calendar-title" aria-live="polite">
                {formatMonthYear(selectedDate)}
              </h2>
            </div>

            <div className="bw-calendar__nav">
              <button
                type="button"
                className="bw-iconbtn"
                onClick={() => onSelectDate(shiftMonth(selectedDate, -1))}
                aria-label="Mes anterior"
                title="Mes anterior"
              >
                <Icon name="arrow-left" size={17} />
              </button>
              <button
                type="button"
                className="bw-btn bw-btn--ghost bw-btn--small"
                onClick={() => onSelectDate(now.date)}
              >
                Hoy
              </button>
              <button
                type="button"
                className="bw-iconbtn"
                onClick={() => onSelectDate(shiftMonth(selectedDate, 1))}
                aria-label="Mes siguiente"
                title="Mes siguiente"
              >
                <Icon name="arrow-right" size={17} />
              </button>
            </div>
          </div>

          <div className="bw-calendar__weekdays" aria-hidden="true">
            {WEEKDAYS.map((weekday) => (
              <span title={weekday.title} key={weekday.short}>
                {weekday.short}
              </span>
            ))}
          </div>

          <div
            className="bw-calendar__grid"
            role="group"
            aria-label={`Calendario de ${formatMonthYear(selectedDate)}`}
          >
            {cells.map((cell) => {
              const count = countByDate.get(cell.dateKey) ?? 0;
              const isToday = cell.dateKey === now.date;
              const isSelected = cell.dateKey === selectedDate;
              const isClosed = !getBusinessHours(
                cell.dateKey,
                BARBER_BUSINESS_HOURS,
              );
              const labelParts = [formatDateLong(cell.dateKey)];
              if (isToday) labelParts.push('hoy');
              if (isClosed) labelParts.push('cerrado');
              labelParts.push(
                `${count} ${count === 1 ? 'reserva' : 'reservas'}`,
              );

              return (
                <button
                  type="button"
                  className={[
                    'bw-calendar__day',
                    !cell.inMonth ? 'bw-calendar__day--outside' : '',
                    isToday ? 'bw-calendar__day--today' : '',
                    isSelected ? 'bw-calendar__day--selected' : '',
                    isClosed ? 'bw-calendar__day--closed' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  key={cell.dateKey}
                  onClick={() => onSelectDate(cell.dateKey)}
                  aria-label={labelParts.join(' · ')}
                  aria-pressed={isSelected}
                  aria-current={isToday ? 'date' : undefined}
                >
                  <span className="bw-calendar__day-number">{cell.day}</span>
                  {isClosed ? (
                    <span className="bw-calendar__closed">Cerrado</span>
                  ) : count > 0 ? (
                    <span className="bw-calendar__count">
                      <span aria-hidden="true" />
                      {count} {count === 1 ? 'cita' : 'citas'}
                    </span>
                  ) : (
                    <span className="bw-calendar__free" aria-hidden="true">
                      —
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <p className="bw-calendar__hint">
            Los indicadores muestran las reservas que coinciden con los filtros
            activos. Los días marcados como «Cerrado» no permiten nuevas citas.
          </p>
        </section>

        <BookingAgenda
          title="Agenda del día"
          subtitle={selectedSubtitle}
          dateKey={selectedDate}
          bookings={selectedBookings}
          isClosed={!selectedHours}
          emptyMessage={
            filtersApplied
              ? 'No hay reservas que coincidan con los filtros para este día.'
              : undefined
          }
          onNew={onNewBooking}
          onOpenDetails={onOpenDetails}
          onEdit={onEditBooking}
        />
      </div>
    </div>
  );
}
