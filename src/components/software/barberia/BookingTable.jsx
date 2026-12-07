import { useId, useMemo, useState } from 'react';
import Icon from '../../Icon';
import StatusBadge from './StatusBadge';
import {
  BARBER_BARBERS,
  getBarber,
  getBarberService,
} from '../../../data/software/barberBookingDemo';
import {
  BOOKING_STATUSES,
  STATUS_LABELS,
  formatDateMedium,
  formatTimeLabel,
  getSalvadorNow,
  isBookingActive,
  normalizeSearchText,
  sortBookingsForList,
} from '../../../utils/barberBookings';

const DEFAULT_FILTERS = { query: '', barberId: 'all', status: 'all' };

export default function BookingTable({
  bookings,
  onNewBooking,
  onOpenDetails,
  onEditBooking,
}) {
  const now = useMemo(() => getSalvadorNow(), []);
  const searchId = useId();
  const barberFilterId = useId();
  const statusFilterId = useId();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const filteredBookings = useMemo(() => {
    const query = normalizeSearchText(filters.query);

    return sortBookingsForList(
      bookings.filter(
        (booking) =>
          (query === '' ||
            normalizeSearchText(booking.customerName).includes(query)) &&
          (filters.barberId === 'all' ||
            booking.barberId === filters.barberId) &&
          (filters.status === 'all' || booking.status === filters.status),
      ),
      now,
    );
  }, [bookings, filters, now]);

  const filtersApplied =
    filters.query.trim() !== '' ||
    filters.barberId !== 'all' ||
    filters.status !== 'all';

  function updateFilter(field, value) {
    setFilters((current) => ({ ...current, [field]: value }));
  }

  return (
    <div className="bw-view">
      <header className="bw-view-head">
        <div>
          <span className="bw-eyebrow">Historial y seguimiento</span>
          <h1>Reservas</h1>
          <p>Busca, filtra y consulta el estado de todas las citas.</p>
        </div>
        <div className="bw-view-head__actions">
          <button
            type="button"
            className="bw-btn bw-btn--gold"
            onClick={() => onNewBooking()}
          >
            <Icon name="plus" size={16} />
            Nueva reserva
          </button>
        </div>
      </header>

      <div className="bw-filters" role="group" aria-label="Filtros de reservas">
        <div className="bw-field bw-field--search">
          <label htmlFor={searchId}>Buscar por cliente</label>
          <div className="bw-search">
            <Icon name="search" size={16} />
            <input
              id={searchId}
              className="bw-input"
              type="search"
              value={filters.query}
              onChange={(event) => updateFilter('query', event.target.value)}
              placeholder="Nombre ficticio del cliente"
              autoComplete="off"
            />
            {filters.query && (
              <button
                type="button"
                className="bw-search__clear"
                onClick={() => updateFilter('query', '')}
                aria-label="Limpiar búsqueda"
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
        </div>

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

      <div className="bw-table-panel">
        <div className="bw-table-panel__head">
          <p>
            <strong>{filteredBookings.length}</strong> de {bookings.length}{' '}
            reservas
          </p>
          <span>La más próxima aparece primero</span>
        </div>

        {filteredBookings.length === 0 ? (
          <div className="bw-empty">
            <span className="bw-empty__icon" aria-hidden="true">
              <Icon name="search" size={23} />
            </span>
            <strong>No encontramos reservas con esos filtros.</strong>
            <p>Prueba con otro nombre, barbero o estado.</p>
            <button
              type="button"
              className="bw-btn bw-btn--ghost bw-btn--small"
              onClick={() => setFilters(DEFAULT_FILTERS)}
            >
              Ver todas las reservas
            </button>
          </div>
        ) : (
          <div className="bw-table-scroll">
            <table className="bw-table">
              <thead>
                <tr>
                  <th scope="col">Cliente</th>
                  <th scope="col">Fecha</th>
                  <th scope="col">Horario</th>
                  <th scope="col">Servicio</th>
                  <th scope="col">Barbero</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((booking) => {
                  const service = getBarberService(booking.serviceId);
                  const barber = getBarber(booking.barberId);

                  return (
                    <tr key={booking.id}>
                      <td data-label="Cliente">
                        <strong className="bw-table__client">
                          {booking.customerName}
                        </strong>
                        <small>#{booking.id.slice(0, 8)}</small>
                      </td>
                      <td data-label="Fecha">{formatDateMedium(booking.date)}</td>
                      <td data-label="Horario">
                        {formatTimeLabel(booking.startTime)} –{' '}
                        {formatTimeLabel(booking.endTime)}
                      </td>
                      <td data-label="Servicio">
                        {service?.name ?? 'No disponible'}
                        <small>{service?.priceLabel ?? ''}</small>
                      </td>
                      <td data-label="Barbero">
                        {barber?.name ?? 'No disponible'}
                      </td>
                      <td data-label="Estado">
                        <StatusBadge status={booking.status} />
                      </td>
                      <td data-label="Acciones">
                        <div className="bw-table__actions">
                          <button
                            type="button"
                            className="bw-textbtn"
                            onClick={() => onOpenDetails(booking.id)}
                            aria-label={`Ver detalle de la reserva de ${booking.customerName}`}
                          >
                            Ver
                          </button>
                          {isBookingActive(booking.status) && (
                            <button
                              type="button"
                              className="bw-textbtn"
                              onClick={() => onEditBooking(booking.id)}
                              aria-label={`Editar la reserva de ${booking.customerName}`}
                            >
                              Editar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
