import { useState } from 'react';
import {
  BARBER_BARBERS,
  BARBER_BOOKING_STORAGE_KEY,
  BARBER_BUSINESS_HOURS,
  BARBER_SERVICES,
  createSeedBookings,
} from '../data/software/barberBookingDemo';
import {
  canTransitionBooking,
  createBookingRecord,
  isBookingActive,
  sanitizeStoredBookings,
  updateBookingRecord,
  validateBookingInput,
} from '../utils/barberBookings';

const STORAGE_ERROR = {
  type: 'error',
  message:
    'No se pudo acceder al almacenamiento local. La demostración funcionará solo durante esta sesión y los cambios no se conservarán al recargar.',
};

const STORAGE_WRITE_ERROR = {
  type: 'error',
  message:
    'No se pudieron guardar los cambios en este navegador. La reserva se mantiene en memoria mientras la página siga abierta.',
};

const RECOVERED_DATA_WARNING = {
  type: 'warning',
  message:
    'Los datos guardados no eran válidos o estaban incompletos. La demostración se restableció con reservas ficticias.',
};

const DROPPED_DATA_WARNING = {
  type: 'warning',
  message:
    'Algunas reservas guardadas no eran válidas y se omitieron para proteger la demostración.',
};

function persistBookings(bookings) {
  try {
    window.localStorage.setItem(
      BARBER_BOOKING_STORAGE_KEY,
      JSON.stringify(bookings),
    );
    return true;
  } catch {
    return false;
  }
}

function readStoredBookings() {
  let raw;
  try {
    raw = window.localStorage.getItem(BARBER_BOOKING_STORAGE_KEY);
  } catch {
    return { bookings: createSeedBookings(), storageNotice: STORAGE_ERROR };
  }

  if (raw === null) {
    const bookings = createSeedBookings();
    if (!persistBookings(bookings)) {
      return { bookings, storageNotice: STORAGE_ERROR };
    }
    return { bookings, storageNotice: null };
  }

  try {
    const parsed = JSON.parse(raw);
    const sanitized = sanitizeStoredBookings(parsed, {
      services: BARBER_SERVICES,
      barbers: BARBER_BARBERS,
      businessHours: BARBER_BUSINESS_HOURS,
    });

    if (sanitized === null) {
      const bookings = createSeedBookings();
      const saved = persistBookings(bookings);
      return {
        bookings,
        storageNotice: saved ? RECOVERED_DATA_WARNING : STORAGE_ERROR,
      };
    }

    const dropped =
      Array.isArray(parsed) && sanitized.length < parsed.length;
    return {
      bookings: sanitized,
      storageNotice: dropped ? DROPPED_DATA_WARNING : null,
    };
  } catch {
    const bookings = createSeedBookings();
    const saved = persistBookings(bookings);
    return {
      bookings,
      storageNotice: saved ? RECOVERED_DATA_WARNING : STORAGE_ERROR,
    };
  }
}

function validateDraft(input, bookings, excludeBookingId = null) {
  return validateBookingInput(input, {
    services: BARBER_SERVICES,
    barbers: BARBER_BARBERS,
    bookings,
    businessHours: BARBER_BUSINESS_HOURS,
    excludeBookingId,
  });
}

export function useBarberBookings() {
  const [state, setState] = useState(readStoredBookings);

  function commit(nextBookings) {
    const saved = persistBookings(nextBookings);
    setState({
      bookings: nextBookings,
      storageNotice: saved ? null : STORAGE_WRITE_ERROR,
    });
  }

  function createBooking(input) {
    const validation = validateDraft(input, state.bookings);
    if (!validation.valid) {
      return { ok: false, errors: validation.errors };
    }

    const booking = createBookingRecord(
      validation.normalized,
      validation.service,
    );
    commit([...state.bookings, booking]);
    return { ok: true, booking };
  }

  function updateBooking(id, input) {
    const existing = state.bookings.find((booking) => booking.id === id);
    if (!existing) {
      return { ok: false, errors: ['La reserva ya no existe.'] };
    }
    if (!isBookingActive(existing.status)) {
      return {
        ok: false,
        errors: [
          'Solo se pueden editar reservas pendientes o confirmadas. Las completadas y canceladas se conservan como historial.',
        ],
      };
    }

    const validation = validateDraft(input, state.bookings, id);
    if (!validation.valid) {
      return { ok: false, errors: validation.errors };
    }

    const updated = updateBookingRecord(
      existing,
      validation.normalized,
      validation.service,
    );
    commit(
      state.bookings.map((booking) => (booking.id === id ? updated : booking)),
    );
    return { ok: true, booking: updated };
  }

  function changeBookingStatus(id, status) {
    const existing = state.bookings.find((booking) => booking.id === id);
    if (!existing) {
      return { ok: false, errors: ['La reserva ya no existe.'] };
    }
    if (existing.status === status) {
      return { ok: true, booking: existing };
    }
    if (!canTransitionBooking(existing.status, status)) {
      return {
        ok: false,
        errors: [
          'Ese cambio de estado no está permitido para esta reserva. Las citas completadas o canceladas ya no se modifican.',
        ],
      };
    }

    const updated = {
      ...existing,
      status,
      updatedAt: new Date().toISOString(),
    };
    commit(
      state.bookings.map((booking) => (booking.id === id ? updated : booking)),
    );
    return { ok: true, booking: updated };
  }

  function resetDemo() {
    const bookings = createSeedBookings();
    commit(bookings);
    return { ok: true, bookings };
  }

  return {
    bookings: state.bookings,
    storageNotice: state.storageNotice,
    createBooking,
    updateBooking,
    changeBookingStatus,
    resetDemo,
  };
}
