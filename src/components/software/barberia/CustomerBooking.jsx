import { useEffect, useId, useMemo, useRef, useState } from 'react';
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
  findNextAvailableDate,
  formatCurrency,
  formatDateLong,
  formatDayNumber,
  formatDuration,
  formatMonthShort,
  formatTimeLabel,
  formatWeekdayShort,
  getAvailableSlots,
  getBusinessHours,
  getNextOpenDates,
  getSalvadorNow,
} from '../../../utils/barberBookings';

const STEPS = [
  { number: 1, label: 'Servicio' },
  { number: 2, label: 'Barbero' },
  { number: 3, label: 'Fecha y hora' },
  { number: 4, label: 'Confirmar' },
];

function initialValues(now) {
  const firstOpenDate =
    getNextOpenDates(now.date, BARBER_BUSINESS_HOURS, 1, true)[0] ?? now.date;
  return {
    serviceId: '',
    barberId: '',
    date: firstOpenDate,
    startTime: '',
    customerName: '',
    notes: '',
  };
}

export default function CustomerBooking({
  bookings,
  createBooking,
  onViewInCalendar,
}) {
  const now = useMemo(() => getSalvadorNow(), []);
  const dateInputId = useId();
  const nameInputId = useId();
  const notesInputId = useId();
  const stepTitleRef = useRef(null);
  const successRef = useRef(null);
  const hasMounted = useRef(false);

  const [step, setStep] = useState(1);
  const [values, setValues] = useState(() => initialValues(now));
  const [errors, setErrors] = useState([]);
  const [created, setCreated] = useState(null);

  const selectedService = getBarberService(values.serviceId);
  const selectedBarber = getBarber(values.barberId);
  const dateOptions = useMemo(
    () => getNextOpenDates(now.date, BARBER_BUSINESS_HOURS, 10, true),
    [now.date],
  );
  const hours = getBusinessHours(values.date, BARBER_BUSINESS_HOURS);
  const availableSlots = useMemo(() => {
    if (!selectedService || !selectedBarber) return [];
    return getAvailableSlots({
      date: values.date,
      service: selectedService,
      barberId: values.barberId,
      bookings,
      businessHours: BARBER_BUSINESS_HOURS,
      now,
    });
  }, [selectedService, selectedBarber, values.date, values.barberId, bookings, now]);

  const nextAvailableDate = useMemo(() => {
    if (
      !selectedService ||
      !selectedBarber ||
      availableSlots.length > 0 ||
      !values.date
    ) {
      return null;
    }
    return findNextAvailableDate({
      fromDateKey: values.date,
      service: selectedService,
      barberId: values.barberId,
      bookings,
      businessHours: BARBER_BUSINESS_HOURS,
      now,
      maxDays: 45,
    });
  }, [
    selectedService,
    selectedBarber,
    availableSlots.length,
    values.date,
    values.barberId,
    bookings,
    now,
  ]);

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    if (created) {
      successRef.current?.focus();
    } else {
      stepTitleRef.current?.focus();
    }
  }, [step, created]);

  function updateValue(field, value) {
    setValues((current) => {
      const next = { ...current, [field]: value };
      if (['serviceId', 'barberId', 'date'].includes(field)) {
        next.startTime = '';
      }
      return next;
    });
    if (errors.length > 0) setErrors([]);
  }

  function validateStep(currentStep) {
    if (currentStep === 1 && !selectedService) {
      return 'Selecciona un servicio para continuar.';
    }
    if (currentStep === 2 && !selectedBarber) {
      return 'Selecciona un barbero para continuar.';
    }
    if (currentStep === 3) {
      if (!hours) return 'La barbería está cerrada ese día. Elige otra fecha.';
      if (!values.startTime) return 'Selecciona un horario disponible.';
      if (!availableSlots.includes(values.startTime)) {
        return 'Ese horario ya no está disponible. Selecciona otro.';
      }
    }
    return '';
  }

  function goNext() {
    const message = validateStep(step);
    if (message) {
      setErrors([message]);
      return;
    }
    setErrors([]);
    setStep((current) => Math.min(4, current + 1));
  }

  function goBack() {
    setErrors([]);
    setStep((current) => Math.max(1, current - 1));
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (step !== 4) return;

    if (!values.customerName.trim()) {
      setErrors(['Escribe un nombre ficticio para confirmar la reserva.']);
      return;
    }

    const result = createBooking(values);
    if (result.ok) {
      setErrors([]);
      setCreated(result.booking);
    } else {
      setErrors(result.errors ?? ['No se pudo registrar la reserva.']);
    }
  }

  function resetFlow() {
    setValues(initialValues(now));
    setCreated(null);
    setErrors([]);
    setStep(1);
  }

  const endTime =
    selectedService && values.startTime
      ? addMinutesToTime(values.startTime, selectedService.durationMinutes)
      : null;

  const stepHeading =
    step === 1
      ? 'Elige el servicio'
      : step === 2
        ? 'Elige al barbero'
        : step === 3
          ? 'Elige la fecha y la hora'
          : 'Revisa y confirma';

  return (
    <div className="bw-view bw-client">
      <header className="bw-view-head">
        <div>
          <span className="bw-eyebrow">Experiencia del cliente</span>
          <h1>Reservar una cita</h1>
          <p>
            Recorre el flujo que vería un cliente de Barbería Don Rafael.
          </p>
        </div>
        <span className="bw-demo-pill">Demostración</span>
      </header>

      <div className="bw-demo-strip">
        <span className="bw-demo-strip__icon" aria-hidden="true">
          <Icon name="shield" size={17} />
        </span>
        <p>
          <strong>No se realizará una cita real.</strong> Esta simulación no
          envía confirmaciones. Usa nombres ficticios y no ingreses teléfonos,
          correos ni documentos de identidad.
        </p>
      </div>

      {created ? (
        <div
          className="bw-client__success"
          ref={successRef}
          tabIndex={-1}
          aria-labelledby="bw-client-success-title"
        >
          <span className="bw-client__success-icon" aria-hidden="true">
            <Icon name="check" size={28} />
          </span>
          <span className="bw-eyebrow">Reserva de demostración</span>
          <h2 id="bw-client-success-title">
            La cita quedó registrada en el panel.
          </h2>
          <p>
            El horario ya ocupa el espacio de {selectedBarber?.name} en el
            calendario administrativo. No se envió ninguna confirmación real.
          </p>

          <div className="bw-client__success-summary">
            <div>
              <span>Cliente</span>
              <strong>{created.customerName}</strong>
            </div>
            <div>
              <span>Servicio</span>
              <strong>{selectedService?.name}</strong>
            </div>
            <div>
              <span>Barbero</span>
              <strong>{selectedBarber?.name}</strong>
            </div>
            <div>
              <span>Fecha</span>
              <strong>{formatDateLong(created.date)}</strong>
            </div>
            <div>
              <span>Horario</span>
              <strong>
                {formatTimeLabel(created.startTime)} –{' '}
                {formatTimeLabel(created.endTime)}
              </strong>
            </div>
            <div>
              <span>Precio</span>
              <strong>{formatCurrency(created.price)}</strong>
            </div>
          </div>

          <div className="bw-client__success-actions">
            <button
              type="button"
              className="bw-btn bw-btn--gold"
              onClick={() => onViewInCalendar(created.date)}
            >
              <Icon name="calendar" size={16} />
              Ver en el calendario
            </button>
            <button
              type="button"
              className="bw-btn bw-btn--ghost"
              onClick={resetFlow}
            >
              Hacer otra reserva
            </button>
          </div>
        </div>
      ) : (
        <>
          <ol className="bw-steps" aria-label="Pasos para reservar">
            {STEPS.map((item) => {
              const state =
                item.number < step
                  ? 'done'
                  : item.number === step
                    ? 'current'
                    : 'upcoming';

              return (
                <li className={`bw-steps__item bw-steps__item--${state}`} key={item.number}>
                  <button
                    type="button"
                    className="bw-steps__button"
                    onClick={() => {
                      if (item.number < step) {
                        setErrors([]);
                        setStep(item.number);
                      }
                    }}
                    disabled={item.number >= step}
                    aria-current={state === 'current' ? 'step' : undefined}
                    aria-label={`Paso ${item.number}: ${item.label}`}
                  >
                    <span className="bw-steps__number">
                      {state === 'done' ? (
                        <Icon name="check" size={14} />
                      ) : (
                        item.number
                      )}
                    </span>
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          <form className="bw-client__form" onSubmit={handleSubmit} noValidate>
            {errors.length > 0 && (
              <div className="bw-alert bw-alert--error" role="alert">
                <Icon name="shield" size={17} />
                <div>
                  <strong>Falta un paso por revisar.</strong>
                  <ul>
                    {errors.map((error) => (
                      <li key={error}>{error}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            <section className="bw-client__step" aria-labelledby="bw-client-step-title">
              <div className="bw-client__step-head">
                <span className="bw-eyebrow">Paso {step} de 4</span>
                <h2 id="bw-client-step-title" ref={stepTitleRef} tabIndex={-1}>
                  {stepHeading}
                </h2>
              </div>

              {step === 1 && (
                <div className="bw-choice-grid bw-choice-grid--services">
                  {BARBER_SERVICES.map((service) => {
                    const selected = values.serviceId === service.id;
                    return (
                      <button
                        type="button"
                        className={`bw-choice bw-choice--service${
                          selected ? ' is-selected' : ''
                        }`}
                        key={service.id}
                        onClick={() => updateValue('serviceId', service.id)}
                        aria-pressed={selected}
                      >
                        <span className="bw-choice__icon" aria-hidden="true">
                          <Icon name={service.icon} size={19} />
                        </span>
                        <span className="bw-choice__body">
                          <span className="bw-choice__label">
                            {service.category}
                          </span>
                          <strong>{service.name}</strong>
                          <small>{service.description}</small>
                          <span className="bw-choice__meta">
                            {service.priceLabel} · {service.durationLabel}
                          </span>
                        </span>
                        {selected && (
                          <span className="bw-choice__check" aria-hidden="true">
                            <Icon name="check" size={13} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {step === 2 && (
                <div className="bw-choice-grid bw-choice-grid--barbers">
                  {BARBER_BARBERS.map((barber) => {
                    const selected = values.barberId === barber.id;
                    return (
                      <button
                        type="button"
                        className={`bw-choice bw-choice--barber${
                          selected ? ' is-selected' : ''
                        }`}
                        key={barber.id}
                        onClick={() => updateValue('barberId', barber.id)}
                        aria-pressed={selected}
                      >
                        <img
                          src={barber.image.src}
                          alt={barber.image.alt}
                          width={barber.image.width}
                          height={barber.image.height}
                          loading="lazy"
                          decoding="async"
                        />
                        <span className="bw-choice__body">
                          <span className="bw-choice__label">{barber.role}</span>
                          <strong>{barber.name}</strong>
                          <small>{barber.specialty}</small>
                        </span>
                        {selected && (
                          <span className="bw-choice__check" aria-hidden="true">
                            <Icon name="check" size={13} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {step === 3 && (
                <div className="bw-client__schedule">
                  <div className="bw-client__date-strip" aria-label="Próximas fechas disponibles">
                    {dateOptions.map((dateKey) => {
                      const selected = values.date === dateKey;
                      return (
                        <button
                          type="button"
                          className={`bw-date-chip${selected ? ' is-selected' : ''}`}
                          key={dateKey}
                          onClick={() => updateValue('date', dateKey)}
                          aria-pressed={selected}
                          aria-label={`Seleccionar ${formatDateLong(dateKey)}`}
                        >
                          <span>{formatWeekdayShort(dateKey)}</span>
                          <strong>{formatDayNumber(dateKey)}</strong>
                          <small>{formatMonthShort(dateKey)}</small>
                        </button>
                      );
                    })}
                  </div>

                  <div className="bw-client__date-manual">
                    <div className="bw-field">
                      <label htmlFor={dateInputId}>Otra fecha</label>
                      <input
                        id={dateInputId}
                        className="bw-input"
                        type="date"
                        value={values.date}
                        min={now.date}
                        onChange={(event) => updateValue('date', event.target.value)}
                      />
                    </div>
                    <div className="bw-client__selected-date">
                      <span className="bw-eyebrow">Fecha seleccionada</span>
                      <strong>{formatDateLong(values.date)}</strong>
                      <small>
                        {hours
                          ? `Atención de ${formatTimeLabel(
                              hours.open,
                            )} a ${formatTimeLabel(hours.close)}`
                          : 'La barbería permanece cerrada este día'}
                      </small>
                    </div>
                  </div>

                  <div className="bw-client__slots">
                    <div className="bw-client__slots-head">
                      <h3>Horarios disponibles</h3>
                      <span>
                        {selectedBarber?.name} · {selectedService?.name}
                      </span>
                    </div>

                    {availableSlots.length === 0 ? (
                      <div className="bw-empty bw-empty--compact">
                        <span className="bw-empty__icon" aria-hidden="true">
                          <Icon name="clock" size={22} />
                        </span>
                        <strong>
                          {hours
                            ? 'No quedan horarios para esta combinación.'
                            : 'La barbería está cerrada ese día.'}
                        </strong>
                        <p>
                          Prueba otra fecha, servicio o barbero para encontrar
                          espacio.
                        </p>
                        {nextAvailableDate && (
                          <button
                            type="button"
                            className="bw-textbtn"
                            onClick={() => updateValue('date', nextAvailableDate)}
                          >
                            Usar {formatDateLong(nextAvailableDate)}
                            <Icon name="arrow-right" size={14} />
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="bw-slot-grid">
                        {availableSlots.map((slot) => {
                          const selected = values.startTime === slot;
                          return (
                            <button
                              type="button"
                              className={`bw-slot${selected ? ' is-selected' : ''}`}
                              key={slot}
                              onClick={() => updateValue('startTime', slot)}
                              aria-pressed={selected}
                            >
                              {formatTimeLabel(slot)}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="bw-client__review">
                  <div className="bw-client__details">
                    <div className="bw-field">
                      <label htmlFor={nameInputId}>Nombre ficticio del cliente</label>
                      <input
                        id={nameInputId}
                        className="bw-input"
                        type="text"
                        value={values.customerName}
                        onChange={(event) =>
                          updateValue('customerName', event.target.value)
                        }
                        maxLength={70}
                        placeholder="Ej. Cliente de demostración"
                        autoComplete="off"
                        aria-required="true"
                      />
                      <span className="bw-field__hint">
                        No ingreses datos personales reales.
                      </span>
                    </div>

                    <div className="bw-field">
                      <label htmlFor={notesInputId}>Notas (opcional)</label>
                      <textarea
                        id={notesInputId}
                        className="bw-textarea"
                        rows={3}
                        value={values.notes}
                        onChange={(event) =>
                          updateValue('notes', event.target.value)
                        }
                        maxLength={MAX_NOTES_LENGTH}
                        placeholder="Alguna preferencia para la cita."
                      />
                      <span className="bw-field__hint">
                        {values.notes.length}/{MAX_NOTES_LENGTH} caracteres
                      </span>
                    </div>
                  </div>

                  <aside className="bw-client__summary" aria-label="Resumen de la reserva">
                    <span className="bw-eyebrow">Resumen</span>
                    <h3>{selectedService?.name}</h3>
                    <dl>
                      <div>
                        <dt>Barbero</dt>
                        <dd>{selectedBarber?.name}</dd>
                      </div>
                      <div>
                        <dt>Fecha</dt>
                        <dd>{formatDateLong(values.date)}</dd>
                      </div>
                      <div>
                        <dt>Horario</dt>
                        <dd>
                          {formatTimeLabel(values.startTime)} –{' '}
                          {formatTimeLabel(endTime)}
                        </dd>
                      </div>
                      <div>
                        <dt>Duración</dt>
                        <dd>{formatDuration(selectedService?.durationMinutes)}</dd>
                      </div>
                      <div>
                        <dt>Total</dt>
                        <dd>{formatCurrency(selectedService?.price)}</dd>
                      </div>
                    </dl>
                    <p>
                      Al confirmar, la cita se agrega al calendario
                      administrativo como pendiente.
                    </p>
                  </aside>
                </div>
              )}
            </section>

            <div className="bw-client__nav">
              {step > 1 ? (
                <button
                  type="button"
                  className="bw-btn bw-btn--ghost"
                  onClick={goBack}
                >
                  <Icon name="arrow-left" size={15} />
                  Volver
                </button>
              ) : (
                <span />
              )}

              {step < 4 ? (
                <button
                  type="button"
                  className="bw-btn bw-btn--gold"
                  onClick={goNext}
                >
                  Continuar
                  <Icon name="arrow-right" size={15} />
                </button>
              ) : (
                <button type="submit" className="bw-btn bw-btn--gold">
                  <Icon name="check" size={15} />
                  Confirmar reserva de demostración
                </button>
              )}
            </div>
          </form>
        </>
      )}
    </div>
  );
}
