import {getCopy} from "@/i18n/server";
import {Instagram, MapPin, Phone} from "lucide-react";
import {Hero} from "@/components/Hero";
import {SectionHeading} from "@/components/SectionHeading";
import {TripEnquiryForm} from "@/components/TripEnquiryForm";
import {business, displayPhone, telUrl} from "@/lib/business";
import {getTourBySlug} from "@/lib/tours-store";
import {pageMetadata} from "@/lib/seo";

export const dynamic = "force-dynamic";

const description = "Share your dates, pickup point and travel plans to enquire about a private Sri Lanka tour or transfer with Nishaka.";
export function generateMetadata() { return pageMetadata("Plan Your Trip & Enquire", description, "/contact"); }

export default async function ContactPage({searchParams}: {searchParams: Promise<{tour?: string | string[]}>}) {
  const copy = await getCopy();
  const {tour} = await searchParams;
  const initialTour = tour === "airport"
    ? copy("Airport transfer")
    : tour === "islandwide"
      ? copy("Islandwide transfer")
      : typeof tour === "string"
        ? (await getTourBySlug(tour))?.title
        : undefined;
  return <>
    <Hero title={copy("Plan your Sri Lanka trip")} eyebrow={copy("Trip enquiries")} description={copy(description)} />
    <section className="section"><div className="wrap contact-layout">
      <aside>
        <SectionHeading title={copy("Tell us where you’d like to go")}>{copy("A rough route is enough to start. Include any dates, luggage details or special stops you already have in mind.")}</SectionHeading>
        <p className="social"><MapPin size={18} aria-hidden="true" /> {copy("Islandwide travel, Sri Lanka")}</p>
        {telUrl && <a className="social text-link" href={telUrl}><Phone size={18} aria-hidden="true" /> {displayPhone}</a>}
        <a className="social text-link" href={business.instagram} target="_blank" rel="noopener noreferrer"><Instagram size={18} aria-hidden="true" /> {business.instagramHandle}</a>
      </aside>
      <TripEnquiryForm key={initialTour} initialTour={initialTour} />
    </div></section>
  </>;
}
