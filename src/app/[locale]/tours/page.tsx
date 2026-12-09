import {getCopy} from "@/i18n/server";
import {Hero} from "@/components/Hero";
import {TourCard} from "@/components/TourCard";
import {listTours} from "@/lib/tours-store";
import {photos} from "@/data/photos";
import {pageMetadata} from "@/lib/seo";

export const dynamic = "force-dynamic";

const description = "Explore sample Sri Lanka private tours covering ancient sites, the hill country, the southern coast and wildlife parks.";
export function generateMetadata() { return pageMetadata("Private Tour Itineraries", description, "/tours", photos.ella); }

export default async function ToursPage() {
  const [copy, tours] = await Promise.all([getCopy(), listTours()]);
  return <>
    <Hero title={copy("Private tours in Sri Lanka")} eyebrow={copy("Route inspiration")} description={copy("From ancient kingdoms to tea country and the coast, find a starting point for your journey.")} photo={photos.ella} />
    <section className="section"><div className="wrap">
      <h2>{copy("Explore sample routes")}</h2>
      <p className="notice">{copy("These are illustrative itineraries and durations. Discuss availability, timing and what’s included with Nishaka before booking.")}</p>
      <div className="grid cards">{tours.map(tour => <TourCard key={tour.slug} tour={tour} />)}</div>
    </div></section>
  </>;
}
