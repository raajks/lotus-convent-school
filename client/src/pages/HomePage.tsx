import { PublicLayout } from '../components/public/PublicLayout';
import { HeroSection } from '../components/public/HeroSection';
import { AboutAndPrincipal } from '../components/public/AboutAndPrincipal';
import { FacilitiesAndWings } from '../components/public/FacilitiesAndWings';
import { NoticeTickerAndEvents } from '../components/public/NoticeTickerAndEvents';
import { GallerySection } from '../components/public/GallerySection';
import { AdmissionEnquiryForm } from '../components/public/AdmissionEnquiryForm';
import { ContactMapSection } from '../components/public/ContactMapSection';
import { usePublicHomeData } from '../lib/usePublicHomeData';

export function HomePage() {
  const { data, gallery } = usePublicHomeData();

  return (
    <PublicLayout>
      <HeroSection stats={data?.stats} />
      <NoticeTickerAndEvents notices={data?.notices || []} />
      <AboutAndPrincipal />
      <FacilitiesAndWings mode="both" />
      <GallerySection photos={gallery} />
      <AdmissionEnquiryForm />
      <ContactMapSection />
    </PublicLayout>
  );
}
