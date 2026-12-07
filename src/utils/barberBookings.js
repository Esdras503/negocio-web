/**
 * Utilidades del módulo de citas de barbería.
 *
 * Las fechas se manejan como claves `YYYY-MM-DD` y las horas como `HH:MM`
 * para evitar conversiones ambiguas. La zona horaria del negocio es
 * America/El_Salvador (UTC-6 todo el año).
 */

export const BARBER_TIME_ZONE = 'America/El_Salvador';
export const SLOT_STEP_MINUTES = 15;
export const MAX_NOTES_LENGTH = 180;

export const BOOKING_STATUSES = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
];

export const ACTIVE_BOOKING_STATUSES = ['pending', 'confirmed'];

export const STATUS_LABELS = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  completed: 'Completada',
  cancelled: 'Cancelada',
};

export const STATUS_DESCRIPTIONS = {
  pending: 'Todavía no se ha confirmado con el cliente.',
  confirmed: 'La cita está confirmada y ocupa el horario del barbero.',
  completed: 'La cita ya se atendió y se conserva como historial.',
  cancelled: 'La cita se canceló y el horario volvió a quedar libre.',
};

const STATUS_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const longDateFormatter = new Intl.DateTimeFormat('es-SV', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const mediumDateFormatter = new Intl.DateTimeFormat('es-SV', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const shortDateFormatter = new Intl.DateTimeFormat('es-SV', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

const monthFormatter = new Intl.DateTimeFormat('es-SV', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const weekdayFormatter = new Intl.DateTimeFormat('es-SV', {
  weekday: 'short',
  timeZone: 'UTC',
});

const dayFormatter = new Intl.DateTimeFormat('es-SV', {
  day: 'numeric',
  timeZone: 'UTC',
});

const monthShortFormatter = new Intl.DateTimeFormat('es-SV', {
  month: 'short',
  timeZone: 'UTC',
});

const timestampFormatter = new Intl.DateTimeFormat('es-SV', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: BARBER_TIME_ZONE,
});

const currencyFormatter = new Intl.NumberFormat('es-SV', {
  style: 'currency',
  currency: 'USD',
  currencyDisplay: 'narrowSymbol',
  minimumFractionDigits: 2,
});

function capitalize(value) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function padNumber(value) {
  return String(value).padStart(2, '0');
}

export function parseDateKey(dateKey) {
  if (typeof dateKey !== 'string') return null;
  const match = DATE_KEY_PATTERN.exec(dateKey);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  return { year, month, day };
}

export function isValidDateKey(dateKey) {
  const parts = parseDateKey(dateKey);
  if (!parts) return false;

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(parts.year, parts.month - 1, parts.day);

  return (
    date.getUTCFullYear() === parts.year &&
    date.getUTCMonth() === parts.month - 1 &&
    date.getUTCDate() === parts.day
  );
}

export function isValidTime(value) {
  return typeof value === 'string' && TIME_PATTERN.test(value);
}

function dateFromKey(dateKey) {
  const parts = parseDateKey(dateKey);
  if (!parts) return null;

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(parts.year, parts.month - 1, parts.day);
  return date;
}

function dateKeyFromDate(date) {
  return [
    date.getUTCFullYear(),
    padNumber(date.getUTCMonth() + 1),
    padNumber(date.getUTCDate()),
  ].join('-');
}

export function getSalvadorNow(reference = new Date()) {
  const fallbackDate = reference instanceof Date ? reference : new Date(reference);

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: BARBER_TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(reference);

    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value]),
    );
    const date = `${values.year}-${values.month}-${values.day}`;

    if (!isValidDateKey(date)) throw new Error('Fecha no válida');

    return {
      date,
      minutes: (Number(values.hour) % 24) * 60 + Number(values.minute),
    };
  } catch {
    return {
      date: [
        fallbackDate.getFullYear(),
        padNumber(fallbackDate.getMonth() + 1),
        padNumber(fallbackDate.getDate()),
      ].join('-'),
      minutes: fallbackDate.getHours() * 60 + fallbackDate.getMinutes(),
    };
  }
}

export function timeToMinutes(time) {
  if (!isValidTime(time)) return null;
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes) {
  if (!Number.isFinite(totalMinutes)) return null;
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  return `${padNumber(Math.floor(normalized / 60))}:${padNumber(normalized % 60)}`;
}

export function addMinutesToTime(time, minutes) {
  const start = timeToMinutes(time);
  if (start === null || !Number.isFinite(minutes)) return null;
  return minutesToTime(start + minutes);
}

export function formatTimeLabel(time) {
  const totalMinutes = timeToMinutes(time);
  if (totalMinutes === null) return '';

  const hours24 = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const suffix = hours24 < 12 ? 'a. m.' : 'p. m.';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;

  return `${hours12}:${padNumber(minutes)} ${suffix}`;
}

export function formatDuration(minutes) {
  return Number.isFinite(minutes) ? `${minutes} min` : '';
}

export function formatCurrency(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '$0.00';

  try {
    return currencyFormatter.format(value);
  } catch {
    return `$${value.toFixed(2)}`;
  }
}

export function formatDateLong(dateKey) {
  const date = dateFromKey(dateKey);
  return date ? capitalize(longDateFormatter.format(date)) : '';
}

export function formatDateMedium(dateKey) {
  const date = dateFromKey(dateKey);
  return date ? mediumDateFormatter.format(date) : '';
}

export function formatDateShort(dateKey) {
  const date = dateFromKey(dateKey);
  return date ? capitalize(shortDateFormatter.format(date)) : '';
}

export function formatMonthYear(dateKey) {
  const date = dateFromKey(dateKey);
  return date ? capitalize(monthFormatter.format(date)) : '';
}

export function formatWeekdayShort(dateKey) {
  const date = dateFromKey(dateKey);
  return date ? capitalize(weekdayFormatter.format(date)) : '';
}

export function formatDayNumber(dateKey) {
  const date = dateFromKey(dateKey);
  return date ? dayFormatter.format(date) : '';
}

export function formatMonthShort(dateKey) {
  const date = dateFromKey(dateKey);
  return date ? monthShortFormatter.format(date) : '';
}

export function formatTimestamp(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return timestampFormatter.format(date);
}

export function addDays(dateKey, amount) {
  const date = dateFromKey(dateKey);
  if (!date || !Number.isFinite(amount)) return dateKey;
  date.setUTCDate(date.getUTCDate() + amount);
  return dateKeyFromDate(date);
}

export function getWeekday(dateKey) {
  const date = dateFromKey(dateKey);
  return date ? date.getUTCDay() : null;
}

export function getDaysInMonth(year, month) {
  if (!Number.isFinite(year) || !Number.isFinite(month)) return 0;
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month, 0);
  return date.getUTCDate();
}

export function shiftMonth(dateKey, amount) {
  const parts = parseDateKey(dateKey);
  if (!parts || !Number.isFinite(amount)) return dateKey;

  const targetIndex = parts.year * 12 + (parts.month - 1) + amount;
  const year = Math.floor(targetIndex / 12);
  const month = ((targetIndex % 12) + 12) % 12 + 1;
  const day = Math.min(parts.day, getDaysInMonth(year, month));

  return `${year}-${padNumber(month)}-${padNumber(day)}`;
}

export function getMonthCells(dateKey) {
  const parts = parseDateKey(dateKey);
  if (!parts) return [];

  const monthStart = `${parts.year}-${padNumber(parts.month)}-01`;
  const mondayOffset = (getWeekday(monthStart) + 6) % 7;
  const daysInMonth = getDaysInMonth(parts.year, parts.month);
  const cellCount = Math.ceil((mondayOffset + daysInMonth) / 7) * 7;
  const gridStart = addDays(monthStart, -mondayOffset);

  return Array.from({ length: cellCount }, (_, index) => {
    const cellDate = addDays(gridStart, index);
    const cellParts = parseDateKey(cellDate);
    return {
      dateKey: cellDate,
      day: cellParts.day,
      inMonth:
        cellParts.year === parts.year && cellParts.month === parts.month,
    };
  });
}

export function getBusinessHours(dateKey, businessHours) {
  if (!isValidDateKey(dateKey) || !businessHours) return null;
  const weekday = getWeekday(dateKey);
  const entry = businessHours[weekday];
  if (!entry) return null;

  const open = timeToMinutes(entry.open);
  const close = timeToMinutes(entry.close);
  if (open === null || close === null || close <= open) return null;

  return { open: entry.open, close: entry.close, openMinutes: open, closeMinutes: close };
}

export function getNextOpenDates(
  fromDateKey,
  businessHours,
  count = 7,
  includeFrom = true,
) {
  if (!isValidDateKey(fromDateKey)) return [];
  const dates = [];
  let cursor = includeFrom ? fromDateKey : addDays(fromDateKey, 1);

  for (let guard = 0; guard < 370 && dates.length < count; guard += 1) {
    if (getBusinessHours(cursor, businessHours)) dates.push(cursor);
    cursor = addDays(cursor, 1);
  }

  return dates;
}

export function getNextOpenDate(fromDateKey, businessHours, includeFrom = true) {
  return getNextOpenDates(fromDateKey, businessHours, 1, includeFrom)[0] ?? null;
}

export function isBookingActive(status) {
  return ACTIVE_BOOKING_STATUSES.includes(status);
}

export function canTransitionBooking(fromStatus, toStatus) {
  return STATUS_TRANSITIONS[fromStatus]?.includes(toStatus) ?? false;
}

export function getBookingsForDate(bookings, dateKey) {
  return bookings.filter((booking) => booking.date === dateKey);
}

export function sortBookingsChronologically(bookings) {
  return [...bookings].sort((a, b) =>
    `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`),
  );
}

export function sortBookingsForList(bookings, now = getSalvadorNow()) {
  const isUpcoming = (booking) =>
    booking.date > now.date ||
    (booking.date === now.date &&
      (timeToMinutes(booking.endTime) ?? 0) > now.minutes);

  return [...bookings].sort((a, b) => {
    const aUpcoming = isUpcoming(a);
    const bUpcoming = isUpcoming(b);
    if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;

    const aKey = `${a.date}T${a.startTime}`;
    const bKey = `${b.date}T${b.startTime}`;
    return aUpcoming ? aKey.localeCompare(bKey) : bKey.localeCompare(aKey);
  });
}

export function getUpcomingBookings(bookings, now = getSalvadorNow(), limit = 5) {
  return sortBookingsChronologically(bookings)
    .filter(
      (booking) =>
        isBookingActive(booking.status) &&
        (booking.date > now.date ||
          (booking.date === now.date &&
            (timeToMinutes(booking.endTime) ?? 0) > now.minutes)),
    )
    .slice(0, limit);
}

export function getAvailableSlots({
  date,
  service,
  barberId,
  bookings,
  businessHours,
  now = getSalvadorNow(),
  excludeBookingId = null,
}) {
  if (!service || !barberId || !isValidDateKey(date)) return [];

  const hours = getBusinessHours(date, businessHours);
  const duration = Number(service.durationMinutes);
  if (!hours || !Number.isFinite(duration) || duration <= 0) return [];
  if (date < now.date) return [];

  const latestStart = hours.closeMinutes - duration;
  if (latestStart < hours.openMinutes) return [];

  const relevantBookings = bookings.filter(
    (booking) =>
      booking.date === date &&
      booking.barberId === barberId &&
      booking.status !== 'cancelled' &&
      booking.id !== excludeBookingId,
  );

  const slots = [];
  for (
    let start = hours.openMinutes;
    start <= latestStart;
    start += SLOT_STEP_MINUTES
  ) {
    if (date === now.date && start <= now.minutes) continue;

    const end = start + duration;
    const hasConflict = relevantBookings.some((booking) => {
      const existingStart = timeToMinutes(booking.startTime);
      const existingEnd = timeToMinutes(booking.endTime);
      if (existingStart === null || existingEnd === null) return false;
      return start < existingEnd && end > existingStart;
    });

    if (!hasConflict) slots.push(minutesToTime(start));
  }

  return slots;
}

export function findNextAvailableDate({
  fromDateKey,
  service,
  barberId,
  bookings,
  businessHours,
  now = getSalvadorNow(),
  excludeBookingId = null,
  includeFrom = false,
  maxDays = 60,
}) {
  let cursor = includeFrom ? fromDateKey : addDays(fromDateKey, 1);

  for (let index = 0; index < maxDays; index += 1) {
    const slots = getAvailableSlots({
      date: cursor,
      service,
      barberId,
      bookings,
      businessHours,
      now,
      excludeBookingId,
    });
    if (slots.length > 0) return cursor;
    cursor = addDays(cursor, 1);
  }

  return null;
}

export function validateBookingInput(
  input,
  {
    services,
    barbers,
    bookings,
    businessHours,
    now = getSalvadorNow(),
    excludeBookingId = null,
  },
) {
  const errors = [];
  const customerName = String(input.customerName ?? '').trim();
  const notes = String(input.notes ?? '').trim();
  const date = String(input.date ?? '');
  const startTime = String(input.startTime ?? '');

  const service = services.find((item) => item.id === input.serviceId);
  const barber = barbers.find((item) => item.id === input.barberId);

  if (customerName.length < 2) {
    errors.push('Escribe el nombre del cliente (mínimo 2 caracteres).');
  } else if (customerName.length > 70) {
    errors.push('El nombre del cliente no puede superar los 70 caracteres.');
  }

  if (!service) errors.push('Selecciona un servicio válido.');
  if (!barber) errors.push('Selecciona un barbero válido.');

  if (!isValidDateKey(date)) {
    errors.push('Selecciona una fecha válida.');
  } else if (date < now.date) {
    errors.push('No se pueden registrar citas en fechas pasadas.');
  }

  let canCheckConflict = false;

  if (isValidDateKey(date) && date >= now.date) {
    const hours = getBusinessHours(date, businessHours);
    const startMinutes = timeToMinutes(startTime);

    if (!hours) {
      errors.push('La barbería está cerrada ese día. Atiende de martes a sábado.');
    } else if (startMinutes === null) {
      errors.push('Selecciona una hora de inicio válida.');
    } else if (service) {
      const duration = Number(service.durationMinutes);
      const endMinutes = startMinutes + duration;

      if (
        !Number.isFinite(duration) ||
        startMinutes < hours.openMinutes ||
        endMinutes > hours.closeMinutes
      ) {
        errors.push(
          'El horario está fuera del horario de atención o el servicio no alcanza antes del cierre.',
        );
      } else if (date === now.date && startMinutes <= now.minutes) {
        errors.push('La hora seleccionada ya pasó. Elige un horario posterior.');
      } else if ((startMinutes - hours.openMinutes) % SLOT_STEP_MINUTES !== 0) {
        errors.push('Selecciona uno de los horarios disponibles.');
      } else if (barber) {
        canCheckConflict = true;
      }
    }
  }

  if (canCheckConflict) {
    const startMinutes = timeToMinutes(startTime);
    const duration = Number(service.durationMinutes);
    const endMinutes = startMinutes + duration;
    const hasConflict = bookings.some((booking) => {
      if (
        booking.id === excludeBookingId ||
        booking.date !== date ||
        booking.barberId !== input.barberId ||
        booking.status === 'cancelled'
      ) {
        return false;
      }

      const existingStart = timeToMinutes(booking.startTime);
      const existingEnd = timeToMinutes(booking.endTime);
      if (existingStart === null || existingEnd === null) return false;

      return startMinutes < existingEnd && endMinutes > existingStart;
    });

    if (hasConflict) {
      errors.push('Ese barbero ya tiene una cita que se cruza con este horario.');
    }
  }

  if (notes.length > MAX_NOTES_LENGTH) {
    errors.push(`Las notas no pueden superar los ${MAX_NOTES_LENGTH} caracteres.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized: {
      customerName,
      serviceId: input.serviceId,
      barberId: input.barberId,
      date,
      startTime,
      notes,
    },
    service,
    barber,
  };
}

function createBookingId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `bk-${crypto.randomUUID()}`;
  }
  return `bk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createBookingRecord(draft, service) {
  const startMinutes = timeToMinutes(draft.startTime);
  const timestamp = new Date().toISOString();

  return {
    id: createBookingId(),
    customerName: draft.customerName,
    serviceId: draft.serviceId,
    barberId: draft.barberId,
    date: draft.date,
    startTime: draft.startTime,
    endTime: minutesToTime(startMinutes + service.durationMinutes),
    durationMinutes: service.durationMinutes,
    price: service.price,
    status: 'pending',
    notes: draft.notes ?? '',
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function updateBookingRecord(existing, draft, service) {
  const startMinutes = timeToMinutes(draft.startTime);

  return {
    ...existing,
    customerName: draft.customerName,
    serviceId: draft.serviceId,
    barberId: draft.barberId,
    date: draft.date,
    startTime: draft.startTime,
    endTime: minutesToTime(startMinutes + service.durationMinutes),
    durationMinutes: service.durationMinutes,
    price: service.price,
    notes: draft.notes ?? '',
    updatedAt: new Date().toISOString(),
  };
}

export function getBookingStats(bookings, todayKey) {
  const todayBookings = bookings.filter(
    (booking) => booking.date === todayKey && booking.status !== 'cancelled',
  );

  return {
    today: todayBookings.length,
    pending: bookings.filter((booking) => booking.status === 'pending').length,
    confirmed: bookings.filter((booking) => booking.status === 'confirmed')
      .length,
    completed: bookings.filter((booking) => booking.status === 'completed')
      .length,
    todayRevenue: todayBookings.reduce((total, booking) => {
      const price = Number(booking.price);
      return total + (Number.isFinite(price) ? price : 0);
    }, 0),
  };
}

export function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function sanitizeStoredBookings(value, { services, barbers, businessHours = null }) {
  if (!Array.isArray(value)) return null;
  if (value.length === 0) return [];

  const servicesById = new Map(services.map((service) => [service.id, service]));
  const barberIds = new Set(barbers.map((barber) => barber.id));
  const seenIds = new Set();
  const nowIso = new Date().toISOString();
  const sanitized = [];

  for (const item of value) {
    if (!item || typeof item !== 'object') continue;

    const id = typeof item.id === 'string' ? item.id.trim() : '';
    if (!id || seenIds.has(id)) continue;

    const customerName =
      typeof item.customerName === 'string' ? item.customerName.trim() : '';
    if (customerName.length < 2 || customerName.length > 70) continue;

    const service = servicesById.get(item.serviceId);
    if (!service || !barberIds.has(item.barberId)) continue;
    if (!isValidDateKey(item.date) || !isValidTime(item.startTime)) continue;
    if (!BOOKING_STATUSES.includes(item.status)) continue;

    const startMinutes = timeToMinutes(item.startTime);
    const duration = Number(service.durationMinutes);
    const endMinutes = startMinutes + duration;
    if (!Number.isFinite(duration) || endMinutes > 1440) continue;

    if (businessHours) {
      const hours = getBusinessHours(item.date, businessHours);
      if (
        !hours ||
        startMinutes < hours.openMinutes ||
        endMinutes > hours.closeMinutes ||
        (startMinutes - hours.openMinutes) % SLOT_STEP_MINUTES !== 0
      ) {
        continue;
      }
    }

    const overlapsStoredBooking =
      item.status !== 'cancelled' &&
      sanitized.some((existing) => {
        if (
          existing.status === 'cancelled' ||
          existing.date !== item.date ||
          existing.barberId !== item.barberId
        ) {
          return false;
        }
        const existingStart = timeToMinutes(existing.startTime);
        const existingEnd = timeToMinutes(existing.endTime);
        return startMinutes < existingEnd && endMinutes > existingStart;
      });
    if (overlapsStoredBooking) continue;

    const notes =
      typeof item.notes === 'string'
        ? item.notes.trim().slice(0, MAX_NOTES_LENGTH)
        : '';
    const createdAt =
      typeof item.createdAt === 'string' &&
      !Number.isNaN(new Date(item.createdAt).getTime())
        ? item.createdAt
        : nowIso;
    const updatedAt =
      typeof item.updatedAt === 'string' &&
      !Number.isNaN(new Date(item.updatedAt).getTime())
        ? item.updatedAt
        : createdAt;

    seenIds.add(id);
    sanitized.push({
      id,
      customerName,
      serviceId: service.id,
      barberId: item.barberId,
      date: item.date,
      startTime: item.startTime,
      endTime: minutesToTime(endMinutes),
      durationMinutes: duration,
      price: service.price,
      status: item.status,
      notes,
      createdAt,
      updatedAt,
    });
  }

  if (sanitized.length === 0) return null;
  return sanitized;
}
