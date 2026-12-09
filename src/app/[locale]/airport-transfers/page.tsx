import {Clock, Luggage, MapPin, PlaneLanding, ShieldCheck, Sparkles} from "lucide-react";
import {getCopy} from "@/i18n/server";
import {Link} from "@/i18n/navigation";
import {Hero} from "@/components/Hero";
import {SectionHeading} from "@/components/SectionHeading";
import {WhatsAppButton} from "@/components/WhatsAppButton";
import {FAQ} from "@/components/FAQ";
import {Reveal} from "@/components/TravelMotion";
import {photos} from "@/data/photos";
import {pageMetadata} from "@/lib/seo";

const description = "Private Colombo Airport (CMB) transfers across Sri Lanka with Nishu Travels. Personal name-board meet & greet, air-conditioned car or Nissan Caravan van, and clear upfront fares.";

export function generateMetadata() {
  return pageMetadata("Colombo Airport (CMB) Private Transfers", description, "/airport-transfers", photos.vehicle);
}

const guarantees = [
  {
    icon: PlaneLanding,
    title: "Arrivals hall meet & greet",
    detail: "Nishaka waits outside Bandaranaike International Airport (CMB) arrivals holding a clear welcome board with your name.",
  },
  {
    icon: Clock,
    title: "Flight tracking & 24/7 pickups",
    detail: "Early morning or midnight landing — share your flight number and pickup timing adjusts automatically.",
  },
  {
    icon: Luggage,
    title: "Spacious AC car or van",
    detail: "Travel comfortably in a clean private car for couples or our Nissan Caravan E25 van for families and surfboards/large luggage.",
  },
  {
    icon: ShieldCheck,
    title: "All-in expressway fares",
    detail: "Fuel, airport parking, and highway tolls agreed upfront — zero meter surprises or forced stops.",
  },
];

const transferRoutes = [
  {destination: "Negombo", duration: "25–35 min", distance: "12 km", note: "Ideal first-night coastal stop after a long flight."},
  {destination: "Colombo City", duration: "45–60 min", distance: "35 km", note: "Direct via the Katunayake Expressway (E03)."},
  {destination: "Kandy", duration: "3–3.5 hrs", distance: "105 km", note: "Gateway to the Cultural Triangle & central hills."},
  {destination: "Sigiriya & Dambulla", duration: "3.5–4 hrs", distance: "148 km", note: "Head straight to the rock fortress & ancient cities."},
  {destination: "Galle Fort", duration: "2.5 hrs", distance: "150 km", note: "Smooth expressway run down to the historic fort."},
  {destination: "Mirissa & Weligama", duration: "2.5–3 hrs", distance: "175 km", note: "Direct south-coast transfer for beach & surf stays."},
  {destination: "Ella", duration: "5–5.5 hrs", distance: "210 km", note: "Scenic climb into tea country with rest breaks."},
  {destination: "Yala & Tissamaharama", duration: "4.5–5 hrs", distance: "255 km", note: "Southern expressway route to safari lodges."},
];

const airportFaq = [
  {
    question: "Where will Nishaka meet us at Colombo Airport (CMB)?",
    answer: "After you clear customs and collect your luggage, walk out to the main Arrivals paging area. Nishaka will be waiting with a printed Nishu Travels welcome board showing your name.",
  },
  {
    question: "What happens if our flight is delayed?",
    answer: "Share your flight number when you confirm. Nishaka tracks live arrival times at CMB and adjusts pickup accordingly.",
  },
  {
    question: "Can we stop for a SIM card, ATM, or coffee after landing?",
    answer: "Yes — just let Nishaka know on arrival. Stopping briefly at the airport Dialog/Mobitel counter, an ATM, or a café on the road is always welcome.",
  },
  {
    question: "Are highway tolls and airport parking included?",
    answer: "Yes. Every Nishu Travels airport transfer quote includes vehicle, fuel, airport parking, and expressway tolls agreed upfront.",
  },
];

export default async function AirportTransfersPage() {
  const copy = await getCopy();
  return <>
    <Hero
      title={copy("Colombo Airport (CMB) Transfers")}
      eyebrow={copy("Nishu Travels · 24/7 Private Pickups")}
      description={copy(description)}
      photo={photos.vehicle}
    >
      <WhatsAppButton
        variant="gold"
        label="Book CMB Airport Pickup"
        message="Hello Nishaka, I’d like to enquire about a private Colombo Airport (CMB) transfer."
      />
      <Link className="button button-light" href="/contact?tour=airport">{copy("Open Enquiry Form")}</Link>
    </Hero>

    <section className="section">
      <div className="wrap">
        <Reveal>
          <SectionHeading
            eyebrow={copy("Stress-free arrival")}
            title={copy("Step off the plane into a calm private ride")}
          >
            {copy("Skip the taxi queue at Bandaranaike International Airport. Travel straight to your hotel anywhere in Sri Lanka with a trusted local driver.")}
          </SectionHeading>
        </Reveal>
        <div className="grid two">
          {guarantees.map(({icon: Icon, title, detail}, index) => (
            <Reveal key={title} delay={index * 0.06}>
              <article className="benefit">
                <Icon size={24} strokeWidth={1.65} aria-hidden="true" />
                <h3>{copy(title)}</h3>
                <p>{copy(detail)}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>

    <section className="section soft">
      <div className="wrap">
        <Reveal>
          <SectionHeading
            eyebrow={copy("Popular transfer routes")}
            title={copy("Direct from Colombo Airport (CMB) to your destination")}
          >
            {copy("Typical driving times depend on traffic and expressway routing. Tap any destination to get a clear all-in quote on WhatsApp.")}
          </SectionHeading>
        </Reveal>

        <div className="transfer-grid">
          {transferRoutes.map((route, index) => (
            <Reveal key={route.destination} delay={Math.min(index * 0.04, 0.2)} className="transfer-card-wrap">
              <article className="transfer-card">
                <div className="transfer-card-top">
                  <span className="transfer-eyebrow">
                    <MapPin size={14} aria-hidden="true" />
                    <span>CMB → {copy(route.destination)}</span>
                  </span>
                  <h3>{copy(route.destination)}</h3>
                </div>
                <div className="transfer-meta">
                  <span><Clock size={14} aria-hidden="true" /> {copy(route.duration)}</span>
                  <span><Sparkles size={14} aria-hidden="true" /> {route.distance}</span>
                </div>
                <p className="muted">{copy(route.note)}</p>
                <div className="actions">
                  <WhatsAppButton
                    label="Get Quote"
                    message={`Hello Nishaka, I’d like a quote for a private transfer from Colombo Airport (CMB) to ${route.destination}.`}
                    fallback="/contact?tour=airport"
                  />
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>

    <section className="section">
      <div className="wrap compact">
        <SectionHeading eyebrow={copy("Before you land")} title={copy("Airport transfer FAQ")} />
        <FAQ items={airportFaq} />
      </div>
    </section>

    <section className="section inverse">
      <div className="wrap">
        <Reveal>
          <SectionHeading
            eyebrow={copy("Ready to confirm?")}
            title={copy("Share your flight number & hotel")}
          >
            {copy("Message Nishaka with your arrival date, flight number, group size, and drop-off town for a quick all-in quote.")}
          </SectionHeading>
          <div className="actions">
            <WhatsAppButton
              label="Message on WhatsApp"
              message="Hello Nishaka, I’d like to book a Colombo Airport (CMB) pickup. Here are my flight details:"
            />
            <Link className="button button-gold" href="/trip-planner">{copy("Plan a Multi-Day Trip")}</Link>
          </div>
        </Reveal>
      </div>
    </section>
  </>;
}
