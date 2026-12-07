import { barberiaDonRafael } from '../demos/barberiaDonRafael';

/**
 * Catálogo independiente de software especializado.
 *
 * Para publicar una nueva demostración:
 * 1. Crear su configuración y datos dentro de `src/data/software/`.
 * 2. Registrar el producto en este arreglo con su `demoPath`.
 * 3. Crear la página y registrarla en `src/App.jsx`.
 */
export const softwareProducts = [
  {
    id: 'barberia-reservas',
    name: 'Sistema de gestión para barberías',
    category: 'Gestión de citas y reservas',
    description:
      'Organiza las citas de tus clientes, administra la disponibilidad de tus barberos y controla las reservas de tu negocio desde un calendario interactivo.',
    features: [
      'Gestión de citas y reservas',
      'Calendario administrativo interactivo',
      'Disponibilidad por barbero',
      'Control de servicios y horarios',
      'Seguimiento del estado de las citas',
    ],
    demoPath: '/demo/software/barberia-don-rafael',
    demoName: barberiaDonRafael.name,
    available: true,
    accent: barberiaDonRafael.theme.primary,
    preview: 'barber-dashboard',
    theme: barberiaDonRafael.theme,
    brand: {
      text: barberiaDonRafael.logo.text,
      name: barberiaDonRafael.name,
      location: barberiaDonRafael.location,
    },
  },
];
