import BarberSoftwareLayout from '../components/software/barberia/BarberSoftwareLayout';
import { useBarberBookings } from '../hooks/useBarberBookings';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export default function BarberSoftwareDemo() {
  useDocumentMeta({
    title: 'Demo de software · Barbería Don Rafael — Nexobyte',
    description:
      'Demostración interactiva del software de gestión de citas y reservas para Barbería Don Rafael. Calendario, disponibilidad por barbero y administración de reservas ficticias.',
    robots: 'noindex,nofollow',
  });

  const bookingStore = useBarberBookings();

  return <BarberSoftwareLayout {...bookingStore} />;
}
