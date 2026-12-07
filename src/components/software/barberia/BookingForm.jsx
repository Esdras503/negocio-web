import { useId, useMemo, useState } from 'react';
import Dialog from './Dialog';
import Icon from '../../Icon';
import {
  BARBER_BARBERS,
  BARBER_BUSINESS_HOURS,
  BARBER_SERVICES,
  getBarber,
  getBarberService,
} from '../../../data/software/barberBookingDemo';
import {
  MAX_NOTES_LENGTH,
  addMinutesToTime,
  formatCurrency,
  formatDateLong,
  formatDuration,
  formatTimeLabel,
  getAvailableSlots,
  getBusinessHours,
  getSalvadorNow,
  isValidDateKey,
} from '../../../utils/barberBookings';

export default function BookingForm({
  booking = null,
  presetDate = null,
  bookings,
  onClose,
  onSubmit,
}) {
  const now = useMemo(() => getSalvadorNow(), []);
  const formId = useId();
  const errorSummaryId = useId();
  const nameId = useId();
  const serviceId = useId();
  const barberId = useId();
  const dateId = useId();
  const timeId = useId();
  const notesId = useId();

  const [values, setValues] = useState(() => ({
    customerName: booking?.customerName ?? '',
    serviceId: booking?.serviceId ?? '',
    barberId: booking?.barberId ?? '',
    date:
      booking?.date ??
      (isValidDateKey(presetDate) ? presetDate : now.date),
    startTime: booking?.startTime ?? '',
    notes: booking?.notes ?? '',
  }));
  const [errors, setErrors] = useState([]);

  const selectedService = getBarberService(values.serviceId);
  const selectedBarber = getBarber(values.barberId);
  const hours = getBusinessHours(values.date, BARBER_BUSINESS_HOURS);

  const availableSlots = useMemo(() => {
    if (!selectedService || !selectedBarber || !values.date) return [];
    return getAvailableSlots({
      date: values.date,
      service: selectedService,
      barberId: values.barberId,
      bookings,
      businessHours: BARBER_BUSINESS_HOURS,
      now,
      excludeBookingId: booking?.id ?? null,
    });
  }, [selectedService, selectedBarber, values.date, values.barberId, bookings, now, booking?.id]);

  const endTime =
    selectedService && values.startTime
      ? addMinutesToTime(values.startTime, selectedService.durationMinutes)
      : null;

  const timeNoLongerAvailable =
    Boolean(values.startTime) && !availableSlots.includes(values.startTime);

  function updateField(field, value) {
    setValues((current) => {
      const next = { ...current, [field]: value };
      if (['serviceId', 'barberId', 'date'].includes(field)) {
        next.startTime = '';
      }
      return next;
    });
    if (errors.length > 0) setErrors([]);
  }

  function handleSubmit(event) {
    event.preventDefault();
    const result = onSubmit({
      customerName: values.customerName,
      serviceId: values.serviceId,
      barberId: values.barberId,
      date: values.date,
      startTime: values.startTime,
      notes: values.notes,
    });

    if (!result.ok) {
      setErrors(result.errors ?? ['No se pudo guardar la reserva.']);
    }
  }

  function availabilityMessage() {
    if (!selectedService || !selectedBarber) {
      return 'Selecciona un servicio y un barbero para calcular los horarios.';
    }
    if (!isValidDateKey(values.date) || values.date < now.date) {
      return 'Selecciona una fecha válida a partir de hoy.';
    }
    if (!hours) {
      return 'Ese día la barbería está cerrada. Elige otra fecha.';
    }
    if (timeNoLongerAvailable) {
      return 'El horario anterior ya no está disponible. Selecciona uno nuevo.';
    }
    if (availableSlots.length === 0) {
      return 'No quedan horarios disponibles para este servicio y barbero. Prueba otra fecha u otro barbero.';
    }
    return `${availableSlots.length} horarios disponibles · ${
      formatTimeLabel(hours.open)
    } a ${formatTimeLabel(hours.close)}.`;
  }

  const isEditing = Boolean(booking);

  return (
    <Dialog
      title={isEditing ? 'Editar reserva' : 'Nueva reserva'}
      eyebrow="Gestión de citas"
      onClose={onClose}
      size="wide"
      footer={
        <>
          <button type="button" className="bw-btn bw-btn--ghost" onClick={onClose}>
            Cancelar
          </button>
          <button
            type="submit"
            form={formId}
            className="bw-btn bw-btn--gold"
          >
            <Icon name="check" size={16} />
            {isEditing ? 'Guardar cambios' : 'Crear reserva'}
          </button>
        </>
      }
    >
      <form
        id={formId}
        className="bw-form"
        onSubmit={handleSubmit}
        noValidate
        aria-describedby={errors.length > 0 ? errorSummaryId : undefined}
      >
        {errors.length > 0 && (
          <div className="bw-alert bw-alert--error" id={errorSummaryId} role="alert">
            <Icon name="shield" size={17} />
            <div>
              <strong>Revisa la reserva antes de guardar.</strong>
              <ul>
                {errors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="bw-form-grid">
          <div className="bw-field bw-field--full">
            <label htmlFor={nameId}>Nombre del cliente</label>
            <input
              id={nameId}
              className="bw-input"
              type="text"
              value={values.customerName}
              onChange={(event) => updateField('customerName', event.target.value)}
              maxLength={70}
              placeholder="Ej. Cliente de demostración"
              autoComplete="off"
              data-autofocus
              aria-required="true"
              aria-invalid={errors.length > 0 && !values.customerName.trim()}
            />
            <span className="bw-field__hint">
              Usa un nombre ficticio. No ingreses datos personales reales.
            </span>
          </div>

          <div className="bw-field">
            <label htmlFor={serviceId}>Servicio</label>
            <select
              id={serviceId}
              className="bw-select"
              value={values.serviceId}
              onChange={(event) => updateField('serviceId', event.target.value)}
              aria-required="true"
            >
              <option value="">Selecciona un servicio</option>
              {BARBER_SERVICES.map((service) => (
                <option value={service.id} key={service.id}>
                  {service.name} · {service.priceLabel} · {service.durationLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="bw-field">
            <label htmlFor={barberId}>Barbero</label>
            <select
              id={barberId}
              className="bw-select"
              value={values.barberId}
              onChange={(event) => updateField('barberId', event.target.value)}
              aria-required="true"
            >
              <option value="">Selecciona un barbero</option>
              {BARBER_BARBERS.map((barber) => (
                <option value={barber.id} key={barber.id}>
                  {barber.name} · {barber.specialty}
                </option>
              ))}
            </select>
          </div>

          <div className="bw-field">
            <label htmlFor={dateId}>Fecha</label>
            <input
              id={dateId}
              className="bw-input"
              type="date"
              value={values.date}
              min={now.date}
              onChange={(event) => updateField('date', event.target.value)}
              aria-required="true"
            />
            <span className="bw-field__hint">{formatDateLong(values.date)}</span>
          </div>

          <div className="bw-field">
            <label htmlFor={timeId}>Hora de inicio</label>
            <select
              id={timeId}
              className="bw-select"
              value={values.startTime}
              onChange={(event) => updateField('startTime', event.target.value)}
              aria-required="true"
              disabled={availableSlots.length === 0}
            >
              <option value="">
                {availableSlots.length === 0
                  ? 'Sin horarios disponibles'
                  : 'Selecciona una hora'}
              </option>
              {availableSlots.map((slot) => (
                <option value={slot} key={slot}>
                  {formatTimeLabel(slot)}
                </option>
              ))}
            </select>
            <span className="bw-field__hint" aria-live="polite">
              {availabilityMessage()}
            </span>
          </div>

          <div className="bw-field bw-field--full">
            <label htmlFor={notesId}>Notas (opcional)</label>
            <textarea
              id={notesId}
              className="bw-textarea"
              rows={3}
              value={values.notes}
              onChange={(event) => updateField('notes', event.target.value)}
              maxLength={MAX_NOTES_LENGTH}
              placeholder="Preferencias del cliente o detalles de la cita."
            />
            <span className="bw-field__hint">
              {values.notes.length}/{MAX_NOTES_LENGTH} caracteres
            </span>
          </div>
        </div>

        <div className="bw-booking-summary" aria-live="polite">
          <div>
            <span>Servicio</span>
            <strong>{selectedService?.name ?? 'Por seleccionar'}</strong>
          </div>
          <div>
            <span>Duración</span>
            <strong>
              {selectedService
                ? formatDuration(selectedService.durationMinutes)
                : '—'}
            </strong>
          </div>
          <div>
            <span>Precio</span>
            <strong>
              {selectedService ? formatCurrency(selectedService.price) : '—'}
            </strong>
          </div>
          <div>
            <span>Finaliza</span>
            <strong>{endTime ? formatTimeLabel(endTime) : '—'}</strong>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
