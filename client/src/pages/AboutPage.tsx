import { PublicLayout } from '../components/public/PublicLayout';
import { AboutAndPrincipal } from '../components/public/AboutAndPrincipal';
import { NoticeTickerAndEvents } from '../components/public/NoticeTickerAndEvents';
import { usePublicHomeData } from '../lib/usePublicHomeData';

export function AboutPage() {
  const { data } = usePublicHomeData();

  return (
    <PublicLayout
      badge="Our Heritage & Leadership"
      pageTitle="About Lotus Convent School"
      pageSubtitle="Serving Bambawar, Dujana, Badalpur, Dadri & Greater Noida with disciplined, value-based English-medium education from Nursery to Class 12."
    >
      <AboutAndPrincipal />
      <NoticeTickerAndEvents notices={data?.notices || []} />
    </PublicLayout>
  );
}
