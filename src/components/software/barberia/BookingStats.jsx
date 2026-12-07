import Icon from '../../Icon';
import {
  formatCurrency,
  getBookingStats,
} from '../../../utils/barberBookings';

const statDefinitions = [
  {
    key: 'today',
    label: 'Citas de hoy',
    helper: 'No canceladas · hoy',
    icon: 'calendar',
    tone: 'gold',
  },
  {
    key: 'pending',
    label: 'Pendientes',
    helper: 'Todas las fechas',
    icon: 'clock',
    tone: 'amber',
  },
  {
    key: 'confirmed',
    label: 'Confirmadas',
    helper: 'Todas las fechas',
    icon: 'check',
    tone: 'green',
  },
  {
    key: 'completed',
    label: 'Completadas',
    helper: 'Historial de la demo',
    icon: 'clipboard',
    tone: 'blue',
  },
  {
    key: 'todayRevenue',
    label: 'Ingreso estimado',
    helper: 'Citas de hoy no canceladas',
    icon: 'activity',
    tone: 'cream',
    money: true,
  },
];

export default function BookingStats({ bookings, todayKey }) {
  const stats = getBookingStats(bookings, todayKey);

  return (
    <div className="bw-stats" aria-label="Indicadores de la barbería">
      {statDefinitions.map((definition) => (
        <article
          className={`bw-stat bw-stat--${definition.tone}`}
          key={definition.key}
        >
          <div className="bw-stat__top">
            <span className="bw-stat__label">{definition.label}</span>
            <span className="bw-stat__icon" aria-hidden="true">
              <Icon name={definition.icon} size={16} />
            </span>
          </div>
          <strong
            className={`bw-stat__value${
              definition.money ? ' bw-stat__value--money' : ''
            }`}
          >
            {definition.money
              ? formatCurrency(stats[definition.key])
              : String(stats[definition.key]).padStart(2, '0')}
          </strong>
          <span className="bw-stat__helper">{definition.helper}</span>
        </article>
      ))}
    </div>
  );
}
