import {Clock, PlaneLanding, ReceiptText, ShieldCheck, Check, Compass} from "lucide-react";
import {useCopy} from "@/i18n/copy";
import {Link} from "@/i18n/navigation";
import {Reveal} from "./TravelMotion";
import {SectionHeading} from "./SectionHeading";
import {WhatsAppButton} from "./WhatsAppButton";

const trustPillars = [
  {
    icon: ShieldCheck,
    title: "No hidden commission stops",
    detail: "Only the sights you choose — never forced gem shops or spice-garden detours.",
  },
  {
    icon: PlaneLanding,
    title: "Airport meet & greet",
    detail: "Personal welcome at Colombo Airport (CMB) with luggage help and chilled water.",
  },
  {
    icon: Clock,
    title: "Flexible, unhurried pace",
    detail: "Start when it suits your group and linger wherever the view or meal is worth it.",
  },
  {
    icon: ReceiptText,
    title: "Clear upfront quotes",
    detail: "Private AC vehicle, fuel, highway tolls and driver stay agreed before you travel.",
  },
];

const bookingSteps = [
  {
    step: "01",
    title: "Share your dates & rough route",
    detail: "Build a draft in the Trip Planner or send a quick WhatsApp message — even just your arrival date and group size is enough to begin.",
  },
  {
    step: "02",
    title: "Receive a clear all-in quote",
    detail: "Nishaka replies personally with a transparent daily rate covering your private AC vehicle, fuel, tolls, parking and driver accommodation.",
  },
  {
    step: "03",
    title: "Meet at arrivals & travel your way",
    detail: "Step out at Colombo Airport (CMB) or your hotel to a friendly welcome board, then adjust daily timings and stops freely on the road.",
  },
];

const includedItems = [
  "Dedicated private driver-guide (Nishaka)",
  "Air-conditioned private vehicle & fuel",
  "Highway tolls, parking & driver lodging",
  "Flexible daily timing & custom stops",
];

const flexibleItems = [
  "Hotels & guesthouses (book directly with zero markup)",
  "Attraction entry tickets, train seats & safari jeeps",
  "Your own meals & personal expenses",
];

export function TrustStrip() {
  const copy = useCopy();
  return (
    <section className="trust-strip" aria-label={copy("Why travel with Nishu Travels")}>
      <div className="wrap trust-grid">
        {trustPillars.map(({icon: Icon, title, detail}, index) => (
          <Reveal key={title} className="trust-item" delay={index * 0.05}>
            <span className="trust-icon" aria-hidden="true">
              <Icon size={20} strokeWidth={1.65} />
            </span>
            <div>
              <h2>{copy(title)}</h2>
              <p>{copy(detail)}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function HowBookingWorks() {
  const copy = useCopy();
  return (
    <section id="how-booking-works" className="section booking-section" aria-label={copy("How Nishu Travels works")}>
      <div className="wrap">
        <Reveal className="section-top">
          <SectionHeading
            eyebrow={copy("How Nishu Travels works")}
            title={copy("Simple booking, transparent pricing")}
          >
            {copy("No agency middlemen or hidden commissions. You plan directly with Nishaka from your first message to airport drop-off.")}
          </SectionHeading>
        </Reveal>

        <ol className="booking-steps">
          {bookingSteps.map(({step, title, detail}, index) => (
            <Reveal key={step} delay={index * 0.07} className="booking-step-reveal">
              <li className="booking-step">
                <span className="booking-step-num" aria-hidden="true">{step}</span>
                <h3>{copy(title)}</h3>
                <p>{copy(detail)}</p>
              </li>
            </Reveal>
          ))}
        </ol>

        <Reveal delay={0.12}>
          <div className="pricing-guide">
            <div className="pricing-guide-lead">
              <p className="eyebrow">{copy("Transparent pricing guide")}</p>
              <h3>{copy("Know what your daily rate covers")}</h3>
              <p>{copy("Every quote is tailored to your route distance, season and vehicle choice (private car or Nissan Caravan van). Use the Trip Planner for an instant ballpark estimate before messaging.")}</p>
              <div className="actions">
                <Link href="/trip-planner" className="button button-gold">
                  <Compass size={16} aria-hidden="true" />
                  <span>{copy("Estimate Your Trip")}</span>
                </Link>
                <WhatsAppButton />
              </div>
            </div>

            <div className="pricing-guide-cols">
              <div className="pricing-col">
                <h4>{copy("Included in your quote")}</h4>
                <ul>
                  {includedItems.map((item) => (
                    <li key={item}>
                      <Check size={15} aria-hidden="true" />
                      <span>{copy(item)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pricing-col pricing-col-muted">
                <h4>{copy("You choose & pay directly")}</h4>
                <ul>
                  {flexibleItems.map((item) => (
                    <li key={item}>
                      <span className="pricing-dash" aria-hidden="true" />
                      <span>{copy(item)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
