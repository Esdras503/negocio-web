import SiteHeader from '../components/home/SiteHeader';
import HomeHero from '../components/home/HomeHero';
import DemoShowcase from '../components/home/DemoShowcase';
import SoftwareShowcase from '../components/home/SoftwareShowcase';
import PricingSection from '../components/home/PricingSection';
import ProcessSection from '../components/home/ProcessSection';
import ValueSection from '../components/home/ValueSection';
import ClosingCta from '../components/home/ClosingCta';
import SiteFooter from '../components/home/SiteFooter';
import { agency } from '../data/agency';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export default function Home() {
  useDocumentMeta({
    title: `${agency.name} — Sitios web para negocios de El Salvador`,
    description:
      'Diseño de páginas web para negocios de El Salvador. Explora demostraciones y conoce planes de compra única y membresías mensuales o anuales para landing pages, sitios profesionales, catálogos y tiendas online.',
    robots: 'index,follow',
  });

  return (
    <div className="home">
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <SiteHeader />
      <main id="contenido">
        <HomeHero />
        <DemoShowcase />
        <SoftwareShowcase />
        <PricingSection />
        <ProcessSection />
        <ValueSection />
        <ClosingCta />
      </main>
      <SiteFooter />
    </div>
  );
}
