import { PublicLayout } from '../components/public/PublicLayout';
import { ContactMapSection } from '../components/public/ContactMapSection';

export function ContactPage() {
  return (
    <PublicLayout
      badge="Reach Us"
      pageTitle="Contact & Campus Directions"
      pageSubtitle="255, Lotus Convent School, Near Pani Ki Tanki, Bambawar (Dujana), Greater Noida, Uttar Pradesh – 203207."
    >
      <ContactMapSection />
    </PublicLayout>
  );
}
