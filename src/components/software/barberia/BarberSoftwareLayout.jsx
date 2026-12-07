import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../Icon';
import BookingCalendar from './BookingCalendar';
import BookingDetails from './BookingDetails';
import BookingForm from './BookingForm';
import BookingTable from './BookingTable';
import CustomerBooking from './CustomerBooking';
import BarberDashboard from './BarberDashboard';
import Dialog from './Dialog';
import {
  BARBER_BUSINESS,
  BARBER_BUSINESS_HOURS,
  getBarber,
  getBarberService,
} from '../../../data/software/barberBookingDemo';
import {
  formatCurrency,
  formatDateLong,
  formatDateShort,
  formatTimeLabel,
  getBusinessHours,
  getNextOpenDate,
  getSalvadorNow,
  isBookingActive,
  isValidDateKey,
} from '../../../utils/barberBookings';
import { resolveThemeStyles } from '../../../utils/theme';
import '../../../styles/barber-software.css';

const SOFTWARE_SECTION_PATH = '/#software-especializado';
const BARBER_LANDING_PATH = '/demo/barberia-don-rafael';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Resumen', icon: 'activity' },
  { id: 'calendar', label: 'Calendario', icon: 'calendar' },
  { id: 'bookings', label: 'Reservas', icon: 'clipboard' },
  { id: 'customer', label: 'Vista cliente', icon: 'users' },
];

const STATUS_FEEDBACK = {
  confirmed: 'La reserva se confirmó correctamente.',
  completed: 'La reserva se marcó como completada.',
  cancelled: 'La reserva se canceló y el horario volvió a quedar libre.',
};

function getDialogBooking(dialog, bookings) {
  if (!dialog?.bookingId) return null;
  return bookings.find((booking) => booking.id === dialog.bookingId) ?? null;
}

export default function BarberSoftwareLayout({
  bookings,
  storageNotice,
  createBooking,
  updateBooking,
  changeBookingStatus,
  resetDemo,
}) {
  const now = useMemo(() => getSalvadorNow(), []);
  const themeStyles = useMemo(
    () => resolveThemeStyles(BARBER_BUSINESS.theme),
    [],
  );
  const [view, setView] = useState('dashboard');
  const [selectedDate, setSelectedDate] = useState(now.date);
  const [dialog, setDialog] = useState(null);
  const [actionError, setActionError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [isNavOpen, setIsNavOpen] = useState(false);

  const dialogBooking = getDialogBooking(dialog, bookings);
  const pendingCount = bookings.filter(
    (booking) => booking.status === 'pending',
  ).length;
  const activeView = NAV_ITEMS.find((item) => item.id === view) ?? NAV_ITEMS[0];

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = window.setTimeout(() => setFeedback(null), 5200);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!isNavOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') setIsNavOpen(false);
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isNavOpen]);

  function showFeedback(message, tone = 'success') {
    setFeedback({ message, tone });
  }

  function openDialog(nextDialog) {
    setActionError('');
    setDialog(nextDialog);
  }

  function closeDialog() {
    setActionError('');
    setDialog(null);
  }

  function goToView(nextView) {
    setView(nextView);
    setIsNavOpen(false);
  }

  function openCreate(presetDate) {
    const fallbackDate =
      getNextOpenDate(now.date, BARBER_BUSINESS_HOURS, true) ?? now.date;
    let date = fallbackDate;

    if (
      presetDate &&
      isValidDateKey(presetDate) &&
      presetDate >= now.date
    ) {
      date = getBusinessHours(presetDate, BARBER_BUSINESS_HOURS)
        ? presetDate
        : (getNextOpenDate(presetDate, BARBER_BUSINESS_HOURS, true) ??
          fallbackDate);
    }

    openDialog({ type: 'create', presetDate: date });
  }

  function openDetails(bookingId) {
    openDialog({ type: 'details', bookingId });
  }

  function openEdit(bookingId) {
    const booking = bookings.find((item) => item.id === bookingId);
    if (!booking || !isBookingActive(booking.status)) return;
    openDialog({ type: 'edit', bookingId });
  }

  function requestCancel(bookingId) {
    openDialog({ type: 'cancel', bookingId });
  }

  function handleCreateBooking(input) {
    const result = createBooking(input);
    if (!result.ok) return result;

    setSelectedDate(result.booking.date);
    closeDialog();
    showFeedback(
      `Reserva de ${result.booking.customerName} creada para el ${formatDateLong(
        result.booking.date,
      )}.`,
    );
    return result;
  }

  function handleUpdateBooking(input) {
    if (!dialogBooking) {
      return { ok: false, errors: ['La reserva ya no está disponible.'] };
    }

    const result = updateBooking(dialogBooking.id, input);
    if (!result.ok) return result;

    setSelectedDate(result.booking.date);
    closeDialog();
    showFeedback('Los cambios de la reserva se guardaron correctamente.');
    return result;
  }

  function handleStatusChange(bookingId, status) {
    const result = changeBookingStatus(bookingId, status);
    if (result.ok) {
      showFeedback(
        STATUS_FEEDBACK[status] ?? 'La reserva se actualizó correctamente.',
      );
    }
    return result;
  }

  function handleConfirmCancel() {
    if (!dialogBooking) return;

    const result = changeBookingStatus(dialogBooking.id, 'cancelled');
    if (!result.ok) {
      setActionError(
        result.errors?.[0] ?? 'No se pudo cancelar la reserva.',
      );
      return;
    }

    setActionError('');
    setDialog({ type: 'details', bookingId: dialogBooking.id });
    showFeedback(STATUS_FEEDBACK.cancelled);
  }

  function handleResetDemo() {
    resetDemo();
    setView('dashboard');
    setSelectedDate(now.date);
    setIsNavOpen(false);
    setActionError('');
    setDialog(null);
    showFeedback(
      'Demostración restablecida. Las reservas ficticias volvieron a su estado inicial.',
    );
  }

  function handleViewInCalendar(dateKey) {
    setSelectedDate(dateKey);
    goToView('calendar');
  }

  const cancelService = dialogBooking
    ? getBarberService(dialogBooking.serviceId)
    : null;
  const cancelBarber = dialogBooking ? getBarber(dialogBooking.barberId) : null;

  return (
    <div className="barber-software" style={themeStyles}>
      <a className="skip-link" href="#software-main">
        Saltar al contenido
      </a>

      <div className="bw-shell">
        <aside
          id="software-sidebar"
          className={`bw-sidebar${isNavOpen ? ' is-open' : ''}`}
          aria-label="Navegación del panel de software"
        >
          <div className="bw-sidebar__brand">
            <span className="bw-sidebar__logo" aria-hidden="true">
              {BARBER_BUSINESS.logoText}
            </span>
            <span className="bw-sidebar__brand-copy">
              <strong>{BARBER_BUSINESS.name}</strong>
              <small>{BARBER_BUSINESS.sector}</small>
            </span>
          </div>

          <div className="bw-sidebar__demo">
            <span className="bw-demo-pill">
              <span className="bw-demo-pill__dot" aria-hidden="true" />
              Demo interactiva
            </span>
            <small>Datos ficticios · Entorno local</small>
          </div>

          <nav className="bw-nav" aria-label="Secciones del panel">
            <span className="bw-nav__label">Panel de gestión</span>
            {NAV_ITEMS.map((item) => (
              <button
                type="button"
                className={`bw-nav__item${
                  view === item.id ? ' is-active' : ''
                }`}
                key={item.id}
                onClick={() => goToView(item.id)}
                aria-current={view === item.id ? 'page' : undefined}
              >
                <Icon name={item.icon} size={17} />
                <span>{item.label}</span>
                {item.id === 'bookings' && pendingCount > 0 && (
                  <span className="bw-nav__badge" aria-label={`${pendingCount} pendientes`}>
                    {pendingCount}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="bw-sidebar__spacer" />

          <div className="bw-sidebar__note">
            <Icon name="shield" size={16} />
            <p>
              Este panel es una demostración. No envíes datos personales reales.
            </p>
          </div>

          <div className="bw-sidebar__links">
            <Link to={BARBER_LANDING_PATH}>
              <Icon name="globe" size={15} />
              Ver sitio de la barbería
              <Icon name="arrow-up-right" size={13} />
            </Link>
            <Link to={SOFTWARE_SECTION_PATH}>
              <Icon name="arrow-left" size={15} />
              Volver a Nexobyte
            </Link>
          </div>

          <p className="bw-sidebar__signature">Software por Nexobyte</p>
        </aside>

        <button
          type="button"
          className={`bw-sidebar-scrim${isNavOpen ? ' is-open' : ''}`}
          aria-label="Cerrar menú"
          tabIndex={isNavOpen ? 0 : -1}
          onClick={() => setIsNavOpen(false)}
        />

        <div className="bw-shell__body">
          <header className="bw-topbar">
            <div className="bw-topbar__lead">
              <button
                type="button"
                className="bw-iconbtn bw-topbar__menu"
                aria-label={isNavOpen ? 'Cerrar menú' : 'Abrir menú'}
                aria-expanded={isNavOpen}
                aria-controls="software-sidebar"
                onClick={() => setIsNavOpen((current) => !current)}
              >
                <Icon name={isNavOpen ? 'close' : 'menu'} size={20} />
              </button>

              <div className="bw-topbar__business">
                <span>Nexobyte · Software especializado</span>
                <strong>{BARBER_BUSINESS.name}</strong>
              </div>
            </div>

            <div className="bw-topbar__actions">
              <span className="bw-topbar__context">{activeView.label}</span>
              <span className="bw-topbar__date">
                <Icon name="calendar" size={14} />
                <span>{formatDateShort(now.date)}</span>
              </span>
              <button
                type="button"
                className="bw-btn bw-btn--quiet bw-btn--small bw-topbar__reset"
                onClick={() => openDialog({ type: 'reset' })}
                aria-label="Restablecer demostración"
              >
                <Icon name="trash" size={14} />
                <span>Restablecer demostración</span>
              </button>
            </div>
          </header>

          <main className="bw-main" id="software-main" tabIndex={-1}>
            {storageNotice && (
              <div
                className={`bw-alert bw-alert--${
                  storageNotice.type === 'error' ? 'error' : 'warning'
                } bw-storage-alert`}
                role={storageNotice.type === 'error' ? 'alert' : 'status'}
              >
                <Icon name="shield" size={18} />
                <div>
                  <strong>
                    {storageNotice.type === 'error'
                      ? 'Almacenamiento no disponible'
                      : 'Datos recuperados'}
                  </strong>
                  <p>{storageNotice.message}</p>
                </div>
              </div>
            )}

            {view === 'dashboard' && (
              <BarberDashboard
                bookings={bookings}
                now={now}
                onNewBooking={openCreate}
                onOpenDetails={openDetails}
                onEditBooking={openEdit}
                onGoToCalendar={() => goToView('calendar')}
                onGoToBookings={() => goToView('bookings')}
                onGoToCustomer={() => goToView('customer')}
              />
            )}

            {view === 'calendar' && (
              <BookingCalendar
                bookings={bookings}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                onNewBooking={openCreate}
                onOpenDetails={openDetails}
                onEditBooking={openEdit}
              />
            )}

            {view === 'bookings' && (
              <BookingTable
                bookings={bookings}
                onNewBooking={openCreate}
                onOpenDetails={openDetails}
                onEditBooking={openEdit}
              />
            )}

            {view === 'customer' && (
              <CustomerBooking
                bookings={bookings}
                createBooking={createBooking}
                onViewInCalendar={handleViewInCalendar}
              />
            )}
          </main>

          <footer className="bw-footer">
            <p>
              <span className="bw-footer__dot" aria-hidden="true" />
              Demostración interactiva · Las reservas se guardan solo en este
              navegador.
            </p>
            <span>
              {BARBER_BUSINESS.location} · Software especializado por Nexobyte
            </span>
          </footer>
        </div>
      </div>

      {feedback && (
        <div
          className={`bw-toast bw-toast--${feedback.tone}`}
          role="status"
          aria-live="polite"
          key={`${feedback.tone}-${feedback.message}`}
        >
          <Icon name="check" size={17} />
          <p>{feedback.message}</p>
          <button
            type="button"
            className="bw-toast__close"
            onClick={() => setFeedback(null)}
            aria-label="Cerrar aviso"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      )}

      {dialog?.type === 'create' && (
        <BookingForm
          bookings={bookings}
          presetDate={dialog.presetDate}
          onClose={closeDialog}
          onSubmit={handleCreateBooking}
        />
      )}

      {dialog?.type === 'edit' && dialogBooking && (
        <BookingForm
          key={dialogBooking.id}
          booking={dialogBooking}
          bookings={bookings}
          onClose={closeDialog}
          onSubmit={handleUpdateBooking}
        />
      )}

      {dialog?.type === 'details' && dialogBooking && (
        <BookingDetails
          booking={dialogBooking}
          onClose={closeDialog}
          onEdit={openEdit}
          onStatusChange={handleStatusChange}
          onRequestCancel={requestCancel}
        />
      )}

      {dialog?.type === 'cancel' && dialogBooking && (
        <Dialog
          title="Cancelar reserva"
          eyebrow="Confirmación"
          onClose={closeDialog}
          footer={
            <>
              <button
                type="button"
                className="bw-btn bw-btn--ghost"
                onClick={closeDialog}
              >
                Conservar cita
              </button>
              <button
                type="button"
                className="bw-btn bw-btn--danger"
                onClick={handleConfirmCancel}
              >
                Sí, cancelar cita
              </button>
            </>
          }
        >
          <p className="bw-confirm__intro">
            El horario volverá a quedar disponible para otro cliente. La reserva
            se conservará en el historial como cancelada.
          </p>

          <div className="bw-confirm__card">
            <div>
              <span>Cliente</span>
              <strong>{dialogBooking.customerName}</strong>
            </div>
            <div>
              <span>Fecha</span>
              <strong>{formatDateLong(dialogBooking.date)}</strong>
            </div>
            <div>
              <span>Horario</span>
              <strong>
                {formatTimeLabel(dialogBooking.startTime)} –{' '}
                {formatTimeLabel(dialogBooking.endTime)}
              </strong>
            </div>
            <div>
              <span>Servicio</span>
              <strong>{cancelService?.name ?? 'Servicio no disponible'}</strong>
            </div>
            <div>
              <span>Barbero</span>
              <strong>{cancelBarber?.name ?? 'Barbero no disponible'}</strong>
            </div>
            <div>
              <span>Total</span>
              <strong>{formatCurrency(dialogBooking.price)}</strong>
            </div>
          </div>

          {actionError && (
            <div className="bw-alert bw-alert--error" role="alert">
              <Icon name="shield" size={17} />
              <p>{actionError}</p>
            </div>
          )}
        </Dialog>
      )}

      {dialog?.type === 'reset' && (
        <Dialog
          title="Restablecer demostración"
          eyebrow="Datos ficticios"
          onClose={closeDialog}
          footer={
            <>
              <button
                type="button"
                className="bw-btn bw-btn--ghost"
                onClick={closeDialog}
              >
                Conservar cambios
              </button>
              <button
                type="button"
                className="bw-btn bw-btn--danger"
                onClick={handleResetDemo}
              >
                Restablecer datos
              </button>
            </>
          }
        >
          <p className="bw-confirm__intro">
            Se reemplazarán las reservas guardadas por el conjunto ficticio
            original de la demostración. Esta acción no se puede deshacer.
          </p>

          <ul className="bw-confirm__list">
            <li>
              <Icon name="check" size={15} />
              Se restauran las citas de ejemplo con fechas relativas a hoy.
            </li>
            <li>
              <Icon name="check" size={15} />
              Los clientes, notas y estados creados durante la prueba se
              eliminan.
            </li>
            <li>
              <Icon name="check" size={15} />
              Solo se restablece la clave de esta demo. No se borran otros datos
              del navegador.
            </li>
          </ul>

          <div className="bw-confirm__note">
            <Icon name="shield" size={17} />
            <p>
              La información vive únicamente en el almacenamiento local de este
              navegador y no se sincroniza con ningún servidor.
            </p>
          </div>
        </Dialog>
      )}
    </div>
  );
}
