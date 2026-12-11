import { PublicLayout } from '../components/public/PublicLayout';
import { GallerySection } from '../components/public/GallerySection';
import { usePublicHomeData } from '../lib/usePublicHomeData';

export function GalleryPage() {
  const { gallery } = usePublicHomeData();

  return (
    <PublicLayout
      badge="Campus Showcase"
      pageTitle="Campus Photo Gallery"
      pageSubtitle="Explore photographs from our Bambawar campus building, smart classrooms, labs, Annual Function (Lotus Utsav), and Sports Ground."
    >
      <GallerySection photos={gallery} />
    </PublicLayout>
  );
}
