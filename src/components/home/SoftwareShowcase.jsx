import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon';
import { softwareProducts } from '../../data/software/softwareCatalog';
import {
  formatDateShort,
  formatMonthYear,
  getMonthCells,
  getSalvadorNow,
} from '../../utils/barberBookings';
import { resolveThemeStyles } from '../../utils/theme';
import '../../styles/software-showcase.css';

const PREVIEW_APPOINTMENTS = [
  {
    time: '09:00',
    client: 'Carlos Mejía',
    detail: 'Corte clásico · Rafael',
    status: 'pending',
  },
  {
    time: '10:30',
    client: 'Andrea Bonilla',
    detail: 'Corte y barba · Diego',
    status: 'confirmed',
  },
  {
    time: '13:00',
    client: 'Miguel Soto',
    detail: 'Afeitado · Óscar',
    status: 'confirmed',
  },
];

function DashboardPreview() {
  const now = useMemo(() => getSalvadorNow(), []);
  const cells = useMemo(() => getMonthCells(now.date), [now.date]);

  return (
    <div className="sw-preview" aria-hidden="true">
      <div className="sw-preview__chrome">
        <span className="sw-preview__dots">
          <i />
          <i />
          <i />
        </span>
        <span className="sw-preview__address">
          panel.barberiadonrafael.demo
        </span>
        <span className="sw-preview__live">
          <span />
          Demo
        </span>
      </div>

      <div className="sw-preview__app">
        <aside className="sw-preview__rail">
          <span className="sw-preview__logo">DR</span>
          <span className="sw-preview__rail-item is-active">
            <Icon name="activity" size={12} />
            Resumen
          </span>
          <span className="sw-preview__rail-item">
            <Icon name="calendar" size={12} />
            Calendario
          </span>
          <span className="sw-preview__rail-item">
            <Icon name="clipboard" size={12} />
            Reservas
          </span>
          <span className="sw-preview__rail-item">
            <Icon name="users" size={12} />
            Clientes
          </span>
          <span className="sw-preview__rail-spacer" />
          <span className="sw-preview__avatar">RM</span>
        </aside>

        <div className="sw-preview__workspace">
          <div className="sw-preview__top">
            <div className="sw-preview__title">
              <span>Panel administrativo</span>
              <strong>Resumen</strong>
            </div>
            <span className="sw-preview__date">
              <Icon name="calendar" size={11} />
              {formatDateShort(now.date)}
            </span>
            <span className="sw-preview__new">
              <Icon name="plus" size={11} />
              Nueva reserva
            </span>
          </div>

          <div className="sw-preview__stats">
            <article>
              <span>Citas de hoy</span>
              <strong>08</strong>
              <small>No canceladas</small>
            </article>
            <article>
              <span>Pendientes</span>
              <strong>04</strong>
              <small>Todas las fechas</small>
            </article>
            <article>
              <span>Ingreso estimado</span>
              <strong>$126</strong>
              <small>Agenda de hoy</small>
            </article>
          </div>

          <div className="sw-preview__board">
            <div className="sw-preview__calendar">
              <div className="sw-preview__calendar-head">
                <div>
                  <span>Vista mensual</span>
                  <strong>{formatMonthYear(now.date)}</strong>
                </div>
                <span className="sw-preview__today">Hoy</span>
              </div>

              <div className="sw-preview__weekdays">
                {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => (
                  <span key={`${day}-${index}`}>{day}</span>
                ))}
              </div>

              <div className="sw-preview__month">
                {cells.map((cell, index) => {
                  const hasAppointments =
                    cell.inMonth &&
                    cell.dateKey > now.date &&
                    index % 5 !== 1 &&
                    index % 7 !== 0;
                  const isToday = cell.dateKey === now.date;

                  return (
                    <span
                      className={[
                        'sw-preview__day',
                        !cell.inMonth ? 'is-outside' : '',
                        isToday ? 'is-today' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      key={cell.dateKey}
                    >
                      {cell.day}
                      {hasAppointments && <i />}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="sw-preview__agenda">
              <div className="sw-preview__agenda-head">
                <strong>Agenda de hoy</strong>
                <span>5 reservas</span>
              </div>

              {PREVIEW_APPOINTMENTS.map((appointment) => (
                <div className="sw-preview__appointment" key={appointment.time}>
                  <time>{appointment.time}</time>
                  <span className="sw-preview__appointment-copy">
                    <strong>{appointment.client}</strong>
                    <small>{appointment.detail}</small>
                  </span>
                  <i className={`is-${appointment.status}`} />
                </div>
              ))}

              <span className="sw-preview__agenda-link">
                Ver calendario
                <Icon name="arrow-right" size={10} />
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="sw-preview__float">
        <span className="sw-preview__float-icon">
          <Icon name="check" size={13} />
        </span>
        <span>
          <strong>Cita confirmada</strong>
          <small>10:30 a. m. · Diego Arévalo</small>
        </span>
      </div>
    </div>
  );
}

function SoftwareProductCard({ product }) {
  const themeStyles = useMemo(
    () => resolveThemeStyles(product.theme ?? {}),
    [product.theme],
  );

  return (
    <article className="software-product" style={themeStyles}>
      <div className="software-product__content">
        <span className="software-product__category">
          <Icon name="bolt" size={14} />
          {product.category}
        </span>

        <h3>{product.name}</h3>
        <p className="software-product__description">{product.description}</p>

        <ul
          className="software-product__features"
          aria-label={`Funciones de ${product.name}`}
        >
          {product.features.map((feature) => (
            <li key={feature}>
              <span aria-hidden="true">
                <Icon name="check" size={13} />
              </span>
              {feature}
            </li>
          ))}
        </ul>

        <div className="software-product__actions">
          <Link className="software-product__cta" to={product.demoPath}>
            Explorar software
            <Icon name="arrow-right" size={17} />
          </Link>
          <span className="software-product__demo">
            <span className="software-product__demo-dot" aria-hidden="true" />
            Demo interactiva · {product.demoName}
          </span>
        </div>
      </div>

      <div className="software-product__visual">
        <div className="software-product__visual-head">
          <span>Vista previa del panel</span>
          <span>Gestión real de citas</span>
        </div>
        <DashboardPreview />
      </div>
    </article>
  );
}

export default function SoftwareShowcase() {
  return (
    <section
      className="software-showcase"
      id="software-especializado"
      aria-labelledby="software-showcase-title"
    >
      <div className="studio-container">
        <div className="software-showcase__heading">
          <div>
            <span className="studio-eyebrow studio-eyebrow--light">
              <span className="software-showcase__eyebrow-dot" aria-hidden="true" />
              Software especializado
            </span>
            <h2 id="software-showcase-title">
              Software que simplifica la gestión de tu negocio.
            </h2>
          </div>

          <div className="software-showcase__intro">
            <p>
              Además de sitios web, creamos herramientas a la medida para
              organizar las operaciones diarias de tu negocio: citas,
              disponibilidad, clientes y seguimiento desde un solo panel.
            </p>
            <span className="software-showcase__availability">
              <Icon name="check" size={14} />
              {softwareProducts.length}{' '}
              {softwareProducts.length === 1
                ? 'demo interactiva disponible'
                : 'demos interactivas disponibles'}
            </span>
          </div>
        </div>

        <div className="software-showcase__products">
          {softwareProducts.map((product) => (
            <SoftwareProductCard product={product} key={product.id} />
          ))}
        </div>

        <p className="software-showcase__note">
          <Icon name="shield" size={16} />
          <span>
            Demostración con datos ficticios. Las reservas que crees se guardan
            solo en este navegador y no se envían a ningún servidor.
          </span>
        </p>
      </div>
    </section>
  );
}
