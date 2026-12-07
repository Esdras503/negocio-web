import { barberiaDonRafael } from '../demos/barberiaDonRafael.js';
import {
  addDays,
  getBusinessHours,
  getNextOpenDates,
  getSalvadorNow,
  minutesToTime,
  timeToMinutes,
} from '../../utils/barberBookings.js';

/**
 * Configuración exclusiva de la demo de software.
 *
 * Los servicios, barberos, horarios visibles y tema se toman de la landing
 * existente de Barbería Don Rafael en modo de solo lectura. Aquí solo se
 * adaptan a las necesidades del panel administrativo.
 */

export const BARBER_BOOKING_STORAGE_KEY =
  'nexobyte:demo:barberia:bookings:v1';

export const BARBER_BUSINESS = Object.freeze({
  name: barberiaDonRafael.name,
  sector: barberiaDonRafael.sector,
  location: barberiaDonRafael.location,
  logoText: barberiaDonRafael.logo.text,
  theme: barberiaDonRafael.theme,
  hours: barberiaDonRafael.contact.hours,
});

/**
 * Horario estructurado para los cálculos del motor de disponibilidad.
 * Coincide con `barberiaDonRafael.contact.hours`:
 * martes a viernes 09:00–19:00, sábado 08:00–18:00, domingo y lunes cerrado.
 */
export const BARBER_BUSINESS_HOURS = Object.freeze({
  0: null,
  1: null,
  2: { open: '09:00', close: '19:00' },
  3: { open: '09:00', close: '19:00' },
  4: { open: '09:00', close: '19:00' },
  5: { open: '09:00', close: '19:00' },
  6: { open: '08:00', close: '18:00' },
});

const CATEGORY_LABELS = Object.fromEntries(
  barberiaDonRafael.services.categories.map((category) => [
    category.id,
    category.label,
  ]),
);

function parsePrice(price) {
  const value = Number(String(price).replace(/[^0-9.]/g, ''));
  return Number.isFinite(value) ? value : 0;
}

function parseDuration(duration) {
  const match = String(duration).match(/\d+/);
  return match ? Number(match[0]) : 0;
}

export const BARBER_SERVICES = barberiaDonRafael.services.items.map((item) => ({
  id: item.id,
  categoryId: item.category,
  category: CATEGORY_LABELS[item.category] ?? 'Servicios',
  name: item.name,
  description: item.description,
  icon: item.icon,
  price: parsePrice(item.price),
  priceLabel: item.price,
  durationMinutes: parseDuration(item.duration),
  durationLabel: item.duration,
}));

export const BARBER_BARBERS = barberiaDonRafael.team.members.map((member) => ({
  id: member.id,
  name: member.name,
  role: member.role,
  specialty: member.specialty,
  image: member.image,
}));

export const BARBER_SERVICES_BY_ID = Object.fromEntries(
  BARBER_SERVICES.map((service) => [service.id, service]),
);

export const BARBER_BARBERS_BY_ID = Object.fromEntries(
  BARBER_BARBERS.map((barber) => [barber.id, barber]),
);

export function getBarberService(serviceId) {
  return BARBER_SERVICES_BY_ID[serviceId] ?? null;
}

export function getBarber(barberId) {
  return BARBER_BARBERS_BY_ID[barberId] ?? null;
}

export function getBarberHoursLabel(dateKey) {
  const hours = getBusinessHours(dateKey, BARBER_BUSINESS_HOURS);
  return hours ? `${hours.open} a ${hours.close}` : 'Cerrado';
}

const SEED_DEFINITIONS = [
  { serviceId: 'corte-clasico', barberId: 'rafael', startTime: '09:00', status: 'pending', customerName: 'Carlos Mejía' },
  { serviceId: 'corte-barba', barberId: 'diego', startTime: '10:30', status: 'confirmed', customerName: 'Andrea Bonilla' },
  { serviceId: 'afeitado', barberId: 'oscar', startTime: '13:00', status: 'pending', customerName: 'Miguel Soto' },
  { serviceId: 'degradado', barberId: 'rafael', startTime: '15:00', status: 'cancelled', customerName: 'Jorge Luna' },
  { serviceId: 'corte-nino', barberId: 'diego', startTime: '16:30', status: 'confirmed', customerName: 'Sofía Ramírez' },
  { serviceId: 'diseno-barba', barberId: 'rafael', startTime: '09:30', status: 'confirmed', customerName: 'Daniela Cruz' },
  { serviceId: 'corte-barba', barberId: 'oscar', startTime: '11:00', status: 'pending', customerName: 'Ricardo Flores' },
  { serviceId: 'mascarilla', barberId: 'diego', startTime: '14:00', status: 'confirmed', customerName: 'Gabriela Rivas' },
  { serviceId: 'corte-clasico', barberId: 'rafael', startTime: '10:00', status: 'confirmed', customerName: 'Mario Cañas' },
  { serviceId: 'degradado', barberId: 'diego', startTime: '12:00', status: 'pending', customerName: 'Kevin Álvarez' },
];

const COMPLETED_SEED_DEFINITIONS = [
  { serviceId: 'corte-clasico', barberId: 'rafael', startTime: '10:00', customerName: 'Tomás Herrera' },
  { serviceId: 'afeitado', barberId: 'oscar', startTime: '12:00', customerName: 'Lucía Pineda' },
];

function findPreviousOpenDate(fromDateKey) {
  let cursor = addDays(fromDateKey, -1);
  for (let index = 0; index < 14; index += 1) {
    if (getBusinessHours(cursor, BARBER_BUSINESS_HOURS)) return cursor;
    cursor = addDays(cursor, -1);
  }
  return null;
}

function buildSeedBooking(definition, dateKey, index, status, timestamp) {
  const service = getBarberService(definition.serviceId);
  const startMinutes = timeToMinutes(definition.startTime);
  if (!service || startMinutes === null) return null;

  return {
    id: `seed-${dateKey}-${index + 1}`,
    customerName: definition.customerName,
    serviceId: service.id,
    barberId: definition.barberId,
    date: dateKey,
    startTime: definition.startTime,
    endTime: minutesToTime(startMinutes + service.durationMinutes),
    durationMinutes: service.durationMinutes,
    price: service.price,
    status,
    notes:
      index === 1 ? 'Cliente frecuente · dato de demostración.' : '',
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function createSeedBookings(now = getSalvadorNow()) {
  const upcomingDates = getNextOpenDates(
    now.date,
    BARBER_BUSINESS_HOURS,
    3,
    true,
  );
  const previousDate = findPreviousOpenDate(now.date);
  const timestamp = new Date().toISOString();
  const bookings = [];

  const dateGroups = [
    { date: upcomingDates[0], definitions: SEED_DEFINITIONS.slice(0, 5) },
    { date: upcomingDates[1], definitions: SEED_DEFINITIONS.slice(5, 8) },
    { date: upcomingDates[2], definitions: SEED_DEFINITIONS.slice(8, 10) },
  ];

  let index = 0;
  for (const group of dateGroups) {
    if (!group.date) continue;
    const definitions =
      group.date === now.date
        ? group.definitions.filter((definition) => {
            const startMinutes = timeToMinutes(definition.startTime);
            return startMinutes !== null && startMinutes > now.minutes;
          })
        : group.definitions;

    for (const definition of definitions) {
      const booking = buildSeedBooking(
        definition,
        group.date,
        index,
        definition.status,
        timestamp,
      );
      if (booking) bookings.push(booking);
      index += 1;
    }
  }

  if (previousDate) {
    for (const definition of COMPLETED_SEED_DEFINITIONS) {
      const booking = buildSeedBooking(
        definition,
        previousDate,
        index,
        'completed',
        timestamp,
      );
      if (booking) bookings.push(booking);
      index += 1;
    }
  }

  return bookings;
}