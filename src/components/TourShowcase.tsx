"use client";

import {useEffect, useRef, useState} from "react";
import Image from "next/image";
import {AnimatePresence, motion, useInView, useReducedMotion} from "motion/react";
import {ArrowUpRight, Clock, MapPin} from "lucide-react";
import {useCopy} from "@/i18n/copy";
import {Link} from "@/i18n/navigation";
import {tours as defaultTours, type Tour} from "@/data/tours";
import {WhatsAppButton} from "./WhatsAppButton";
import {EDITORIAL_EASE, TypewriterText} from "./TravelMotion";

const CYCLE_MS = 4500;

export function TourShowcase({items}: {items?: Tour[]}) {
  const tours = items ?? defaultTours;
  const copy = useCopy();
  const reducedMotion = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef, {amount: 0.2});
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeActive = tours.length > 0 ? Math.min(active, tours.length - 1) : 0;

  useEffect(() => {
    if (reducedMotion || paused || !inView || tours.length <= 1) return;
    const id = window.setInterval(() => {
      setActive((current) => (current + 1) % tours.length);
    }, CYCLE_MS);
    return () => window.clearInterval(id);
  }, [reducedMotion, paused, inView, safeActive, tours.length]);

  if (tours.length === 0) return null;

  const current = tours[safeActive];
  const code = String(safeActive + 1).padStart(2, "0");

  return (
    <div
      ref={containerRef}
      className={`tour-showcase ${paused ? "is-paused" : ""}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
    >
      <div className="tour-showcase-list" role="tablist" aria-label={copy("Sample itineraries")}>
        {tours.map((tour, index) => {
          const isSelected = index === safeActive;
          return (
            <button
              key={tour.slug}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`tour-panel-${tour.slug}`}
              id={`tour-tab-${tour.slug}`}
              className={`tour-showcase-item ${isSelected ? "is-active" : ""}`}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onClick={() => setActive(index)}
            >
              <span className="tour-showcase-row">
                <span className="tour-showcase-code">{String(index + 1).padStart(2, "0")}</span>
                <span className="tour-showcase-name">{copy(tour.title)}</span>
                <span className="tour-showcase-dur">{copy(tour.duration)}</span>
              </span>
              <span className="tour-showcase-meta">
                {tour.destinations.slice(0, 4).map((d) => copy(d)).join(" · ")}
              </span>
              <span className="tour-showcase-track" aria-hidden="true">
                {isSelected && (
                  <span
                    key={`bar-${safeActive}-${inView}`}
                    className={`tour-showcase-fill ${!inView || reducedMotion ? "is-static" : ""}`}
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div
        className="tour-showcase-stage"
        role="tabpanel"
        id={`tour-panel-${current.slug}`}
        aria-labelledby={`tour-tab-${current.slug}`}
      >
        <div className="tour-showcase-visual">
          <AnimatePresence mode="sync" initial={false}>
            <motion.div
              key={current.slug}
              className="tour-showcase-image-wrap"
              initial={reducedMotion ? false : {opacity: 0, scale: 1.05}}
              animate={{opacity: 1, scale: 1}}
              exit={reducedMotion ? undefined : {opacity: 0}}
              transition={{duration: 0.7, ease: EDITORIAL_EASE}}
            >
              <Image
                src={current.photo.src}
                alt={copy(current.photo.alt)}
                fill
                sizes="(max-width: 900px) 94vw, 660px"
                className="tour-showcase-photo"
              />
            </motion.div>
          </AnimatePresence>

          <div className="tour-showcase-scrim" aria-hidden="true" />

          {/* Floating HUD destination pin */}
          <motion.div
            key={`pin-${current.slug}`}
            className="tour-showcase-pin"
            initial={reducedMotion ? false : {opacity: 0, y: -6}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.4, ease: EDITORIAL_EASE}}
          >
            <span className="tour-showcase-pin-code">R{safeActive + 1}</span>
            <MapPin size={13} aria-hidden="true" />
            <span>{current.destinations.slice(0, 3).map((d) => copy(d)).join(" · ")}</span>
          </motion.div>

          <div className="tour-showcase-overlay">
            <div className="tour-showcase-eyebrow">
              <span>{code} / {String(tours.length).padStart(2, "0")}</span>
              <span className="tour-showcase-dot" aria-hidden="true" />
              <span>{copy(current.theme)}</span>
              <span className="tour-showcase-dot" aria-hidden="true" />
              <span className="tour-showcase-clock">
                <Clock size={13} aria-hidden="true" />
                {copy(current.duration)}
              </span>
            </div>

            <h3>
              <TypewriterText
                key={`sc-title-${current.slug}`}
                text={copy(current.title)}
                speedMs={20}
              />
            </h3>

            <p className="tour-showcase-desc">{copy(current.description)}</p>

            <ul className="tour-showcase-highlights">
              {current.highlights.map((item) => (
                <li key={item}>{copy(item)}</li>
              ))}
            </ul>

            <div className="actions">
              <Link
                className="button button-gold"
                href={`/tours/${current.slug}`}
                aria-label={copy("View details for {tour}", {tour: copy(current.title)})}
              >
                <span>{copy("View Details")}</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <WhatsAppButton fallback={`/contact?tour=${current.slug}`} tour={current.title} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
