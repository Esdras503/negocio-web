import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createBookingRecord,
  getAvailableSlots,
  getBookingStats,
  getMonthCells,
  getSalvadorNow,
  isValidDateKey,
  sanitizeStoredBookings,
  updateBookingRecord,
  validateBookingInput,
} from './barberBookings.js';

const TEST_SERVICES = [
  { id: 'corte-clasico', name: 'Corte clásico', price: 8, durationMinutes: 45 },
  { id: 'corte-barba', name: 'Corte y barba', price: 14, durationMinutes: 75 },
  { id: 'cejas', name: 'Arreglo de cejas', price: 3, durationMinutes: 15 },
];

const TEST_BARBERS = [{ id: 'rafael' }, { id: 'diego' }, { id: 'oscar' }];

const TEST_HOURS = {
  0: null,
  1: null,
  2: { open: '09:00', close: '19:00' },
  3: { open: '09:00', close: '19:00' },
  4: { open: '09:00', close: '19:00' },
  5: { open: '09:00', close: '19:00' },
  6: { open: '08:00', close: '18:00' },
};

function getTestService(id) {
  return TEST_SERVICES.find((service) => service.id === id);
}

const MONDAY = { date: '2026-12-07', minutes: 10 * 60 };
const TUESDAY = '2026-12-08';
const SUNDAY = '2026-12-06';

function booking(overrides = {}) {
  return {
    id: 'existing-1',
    customerName: 'Cliente de prueba',
    serviceId: 'corte-clasico',
    barberId: 'rafael',
    date: TUESDAY,
    startTime: '10:00',
    endTime: '10:45',
    durationMinutes: 45,
    price: 8,
    status: 'confirmed',
    notes: '',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

function validate(input, bookings = [], excludeBookingId = null) {
  return validateBookingInput(input, {
    services: TEST_SERVICES,
    barbers: TEST_BARBERS,
    bookings,
    businessHours: TEST_HOURS,
    now: MONDAY,
    excludeBookingId,
  });
}

test('interpreta la hora actual en la zona horaria de El Salvador', () => {
  const now = getSalvadorNow(new Date('2026-12-08T15:30:00.000Z'));
  assert.equal(now.date, '2026-12-08');
  assert.equal(now.minutes, 9 * 60 + 30);
});

test('valida correctamente fechas reales y años bisiestos', () => {
  assert.equal(isValidDateKey('2028-02-29'), true);
  assert.equal(isValidDateKey('2027-02-29'), false);
  assert.equal(isValidDateKey('2026-12-31'), true);
  assert.equal(isValidDateKey('2026-13-01'), false);
});

test('genera una cuadrícula mensual que incluye el 29 de febrero', () => {
  const cells = getMonthCells('2028-02-15');
  assert.equal(cells.length % 7, 0);
  assert.equal(
    cells.some((cell) => cell.inMonth && cell.dateKey === '2028-02-29'),
    true,
  );
});

test('bloquea domingo y lunes y calcula horarios del martes', () => {
  const service = getTestService('corte-clasico');

  assert.deepEqual(
    getAvailableSlots({
      date: SUNDAY,
      service,
      barberId: 'rafael',
      bookings: [],
      businessHours: TEST_HOURS,
      now: MONDAY,
    }),
    [],
  );

  const slots = getAvailableSlots({
    date: TUESDAY,
    service,
    barberId: 'rafael',
    bookings: [],
    businessHours: TEST_HOURS,
    now: MONDAY,
  });

  assert.equal(slots[0], '09:00');
  assert.equal(slots.at(-1), '18:15');
  assert.equal(slots.length, 38);
});

test('impide superposición y permite horarios consecutivos', () => {
  const existing = booking();
  const slots = getAvailableSlots({
    date: TUESDAY,
    service: getTestService('corte-clasico'),
    barberId: 'rafael',
    bookings: [existing],
    businessHours: TEST_HOURS,
    now: MONDAY,
  });

  assert.equal(slots.includes('09:30'), false);
  assert.equal(slots.includes('10:30'), false);
  assert.equal(slots.includes('10:45'), true);
});

test('distingue barberos y libera horarios cancelados', () => {
  const service = getTestService('corte-clasico');
  const occupied = booking();

  const otherBarber = getAvailableSlots({
    date: TUESDAY,
    service,
    barberId: 'diego',
    bookings: [occupied],
    businessHours: TEST_HOURS,
    now: MONDAY,
  });
  assert.equal(otherBarber.includes('10:00'), true);

  const cancelled = getAvailableSlots({
    date: TUESDAY,
    service,
    barberId: 'rafael',
    bookings: [booking({ status: 'cancelled' })],
    businessHours: TEST_HOURS,
    now: MONDAY,
  });
  assert.equal(cancelled.includes('10:00'), true);
});

test('mantiene ocupado el intervalo histórico de una cita completada', () => {
  const slots = getAvailableSlots({
    date: TUESDAY,
    service: getTestService('corte-clasico'),
    barberId: 'rafael',
    bookings: [booking({ status: 'completed' })],
    businessHours: TEST_HOURS,
    now: MONDAY,
  });
  assert.equal(slots.includes('10:00'), false);
});

test('valida creación, cierre, pasado y datos obligatorios', () => {
  const base = {
    customerName: 'Cliente Demo',
    serviceId: 'corte-clasico',
    barberId: 'rafael',
    date: TUESDAY,
    startTime: '10:00',
    notes: '',
  };

  assert.equal(validate(base).valid, true);

  const closed = validate({ ...base, date: SUNDAY });
  assert.equal(closed.valid, false);

  const outsideHours = validate({ ...base, startTime: '08:00' });
  assert.equal(outsideHours.valid, false);

  const exceedsClosing = validate({ ...base, startTime: '18:30' });
  assert.equal(exceedsClosing.valid, false);

  const pastDate = validate({ ...base, date: '2026-12-01' });
  assert.equal(pastDate.valid, false);

  const invalidService = validate({ ...base, serviceId: 'no-existe' });
  assert.equal(invalidService.valid, false);

  const invalidBarber = validate({ ...base, barberId: 'no-existe' });
  assert.equal(invalidBarber.valid, false);

  const noName = validate({ ...base, customerName: ' ' });
  assert.equal(noName.valid, false);
});

test('rechaza hora pasada del día actual', () => {
  const now = { date: TUESDAY, minutes: 11 * 60 };
  const result = validateBookingInput(
    {
      customerName: 'Cliente Demo',
      serviceId: 'corte-clasico',
      barberId: 'rafael',
      date: TUESDAY,
      startTime: '10:00',
      notes: '',
    },
    {
      services: TEST_SERVICES,
      barbers: TEST_BARBERS,
      bookings: [],
      businessHours: TEST_HOURS,
      now,
    },
  );
  assert.equal(result.valid, false);
});

test('rechaza superposición y acepta otro barbero o cita consecutiva', () => {
  const existing = booking();
  const base = {
    customerName: 'Cliente Demo',
    serviceId: 'corte-clasico',
    date: TUESDAY,
    startTime: '10:15',
    notes: '',
  };

  assert.equal(
    validate({ ...base, barberId: 'rafael' }, [existing]).valid,
    false,
  );
  assert.equal(validate({ ...base, barberId: 'diego' }, [existing]).valid, true);

  const consecutive = validate(
    { ...base, barberId: 'rafael', startTime: '10:45' },
    [existing],
  );
  assert.equal(consecutive.valid, true);
});

test('excluye la propia reserva al reprogramarla', () => {
  const existing = booking();
  const result = validate(
    {
      customerName: existing.customerName,
      serviceId: existing.serviceId,
      barberId: existing.barberId,
      date: existing.date,
      startTime: existing.startTime,
      notes: '',
    },
    [existing],
    existing.id,
  );
  assert.equal(result.valid, true);
});

test('recalcula duración, precio y hora final al cambiar de servicio', () => {
  const existing = booking();
  const service = getTestService('corte-barba');
  const updated = updateBookingRecord(
    existing,
    {
      customerName: existing.customerName,
      serviceId: service.id,
      barberId: existing.barberId,
      date: existing.date,
      startTime: '11:00',
      notes: '',
    },
    service,
  );

  assert.equal(updated.durationMinutes, 75);
  assert.equal(updated.price, 14);
  assert.equal(updated.endTime, '12:15');
});

test('crea reservas pendientes con identificadores únicos', () => {
  const service = getTestService('cejas');
  const first = createBookingRecord(
    {
      customerName: 'Cliente Demo',
      serviceId: service.id,
      barberId: 'rafael',
      date: TUESDAY,
      startTime: '09:00',
      notes: '',
    },
    service,
  );
  const second = createBookingRecord(
    {
      customerName: 'Cliente Demo',
      serviceId: service.id,
      barberId: 'rafael',
      date: TUESDAY,
      startTime: '09:15',
      notes: '',
    },
    service,
  );

  assert.equal(first.status, 'pending');
  assert.notEqual(first.id, second.id);
});

test('calcula indicadores dinámicos', () => {
  const stats = getBookingStats(
    [
      booking({ id: 'a', date: TUESDAY, status: 'pending' }),
      booking({ id: 'b', date: TUESDAY, status: 'confirmed' }),
      booking({ id: 'c', date: '2026-12-09', status: 'completed' }),
      booking({ id: 'd', date: TUESDAY, status: 'cancelled' }),
    ],
    TUESDAY,
  );

  assert.equal(stats.today, 2);
  assert.equal(stats.pending, 1);
  assert.equal(stats.confirmed, 1);
  assert.equal(stats.completed, 1);
  assert.equal(stats.todayRevenue, 16);
});

test('recupera datos válidos y descarta registros inconsistentes', () => {
  const valid = sanitizeStoredBookings([booking()], {
    services: TEST_SERVICES,
    barbers: TEST_BARBERS,
  });
  assert.equal(valid.length, 1);
  assert.equal(valid[0].endTime, '10:45');

  const invalid = sanitizeStoredBookings(
    [booking({ serviceId: 'no-existe' })],
    { services: TEST_SERVICES, barbers: TEST_BARBERS },
  );
  assert.equal(invalid, null);

  assert.equal(
    sanitizeStoredBookings([{ nope: true }], {
      services: TEST_SERVICES,
      barbers: TEST_BARBERS,
    }),
    null,
  );
});
