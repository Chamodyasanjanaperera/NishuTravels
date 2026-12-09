"use client";

import {useEffect, useState} from "react";
import Image from "next/image";
import {AnimatePresence, motion, useReducedMotion} from "motion/react";
import {ChevronLeft, ChevronRight, ImageIcon, Maximize2, X} from "lucide-react";
import {useCopy} from "@/i18n/copy";
import {EDITORIAL_EASE} from "./TravelMotion";
import type {GalleryCategory, GalleryPhoto} from "@/lib/gallery-types";

const FILTER_TABS = ["All", "Destinations", "Tour Experiences", "Vehicle", "Happy Guests"] as const;
type FilterTab = (typeof FILTER_TABS)[number];

export function Gallery({items}: {items: GalleryPhoto[]}) {
  const copy = useCopy();
  const reducedMotion = Boolean(useReducedMotion());
  const [category, setCategory] = useState<FilterTab>("All");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visibleItems = category === "All"
    ? items
    : items.filter((item) => item.category === (category as GalleryCategory));

  const activePhoto = lightboxIndex !== null ? visibleItems[lightboxIndex] ?? null : null;

  useEffect(() => {
    if (lightboxIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % visibleItems.length));
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((i) => (i === null ? null : (i - 1 + visibleItems.length) % visibleItems.length));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, visibleItems.length]);

  const countFor = (tab: FilterTab) =>
    tab === "All" ? items.length : items.filter((item) => item.category === tab).length;

  return (
    <div>
      <div className="filters gallery-filters" role="group" aria-label={copy("Photo categories")}>
        {FILTER_TABS.map((tab) => (
          <button
            key={tab}
            className="button button-outline"
            type="button"
            aria-pressed={category === tab}
            aria-controls="gallery-results"
            onClick={() => {
              setCategory(tab);
              setLightboxIndex(null);
            }}
          >
            <span>{copy(tab)}</span>
            <span className="gallery-tab-count">{countFor(tab)}</span>
          </button>
        ))}
      </div>

      {visibleItems.length === 0 ? (
        <div id="gallery-results" className="feedback-empty" aria-live="polite">
          <ImageIcon size={24} aria-hidden="true" />
          <p>
            {category === "Happy Guests"
              ? copy("Guest photos will appear here after publication approval.")
              : copy("No photos in this category yet.")}
          </p>
        </div>
      ) : (
        <motion.div
          key={category}
          id="gallery-results"
          className="grid cards gallery-grid"
          aria-live="polite"
          initial={reducedMotion ? false : {opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.45, ease: EDITORIAL_EASE}}
        >
          {visibleItems.map((item, index) => (
            <motion.figure
              key={item.id}
              className="gallery-item"
              initial={reducedMotion ? false : {opacity: 0, y: 14}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.5, delay: Math.min(index * 0.045, 0.25), ease: EDITORIAL_EASE}}
            >
              <button
                type="button"
                className="media gallery-trigger"
                aria-label={`${copy("Open fullscreen")}: ${copy(item.title)}`}
                onClick={() => setLightboxIndex(index)}
              >
                <Image
                  src={item.src}
                  alt={copy(item.alt)}
                  fill
                  sizes="(max-width: 650px) 92vw, (max-width: 1000px) 45vw, 380px"
                />
                <span className="gallery-zoom-pill" aria-hidden="true">
                  <Maximize2 size={14} />
                </span>
              </button>
              <figcaption>
                <strong>{copy(item.title)}</strong>
                <span className="gallery-caption-meta">
                  {[
                    item.location ? copy(item.location) : copy(item.category),
                    item.isIllustration ? copy("Illustration") : "",
                  ].filter(Boolean).join(" · ")}
                </span>
              </figcaption>
            </motion.figure>
          ))}
        </motion.div>
      )}

      {/* Fullscreen Editorial Lightbox */}
      <AnimatePresence>
        {activePhoto && lightboxIndex !== null && (
          <motion.div
            className="lightbox-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={copy(activePhoto.title)}
            initial={reducedMotion ? false : {opacity: 0}}
            animate={{opacity: 1}}
            exit={reducedMotion ? undefined : {opacity: 0}}
            transition={{duration: 0.25, ease: EDITORIAL_EASE}}
            onClick={() => setLightboxIndex(null)}
          >
            <div className="lightbox-shell" onClick={(e) => e.stopPropagation()}>
              <div className="lightbox-topbar">
                <div className="lightbox-meta">
                  <span className="lightbox-counter">
                    {String(lightboxIndex + 1).padStart(2, "0")} / {String(visibleItems.length).padStart(2, "0")}
                  </span>
                  <span className="lightbox-cat">{copy(activePhoto.category)}</span>
                </div>
                <button
                  type="button"
                  className="lightbox-icon-btn"
                  aria-label={copy("Close fullscreen")}
                  onClick={() => setLightboxIndex(null)}
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              <div className="lightbox-stage">
                {visibleItems.length > 1 && (
                  <button
                    type="button"
                    className="lightbox-nav lightbox-prev"
                    aria-label={copy("Previous photo")}
                    onClick={() =>
                      setLightboxIndex((i) => (i === null ? 0 : (i - 1 + visibleItems.length) % visibleItems.length))
                    }
                  >
                    <ChevronLeft size={24} aria-hidden="true" />
                  </button>
                )}

                <motion.div
                  key={activePhoto.id}
                  className="lightbox-image-frame"
                  initial={reducedMotion ? false : {opacity: 0, scale: 0.97}}
                  animate={{opacity: 1, scale: 1}}
                  transition={{duration: 0.32, ease: EDITORIAL_EASE}}
                >
                  <img src={activePhoto.src} alt={copy(activePhoto.alt)} />
                </motion.div>

                {visibleItems.length > 1 && (
                  <button
                    type="button"
                    className="lightbox-nav lightbox-next"
                    aria-label={copy("Next photo")}
                    onClick={() =>
                      setLightboxIndex((i) => (i === null ? 0 : (i + 1) % visibleItems.length))
                    }
                  >
                    <ChevronRight size={24} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="lightbox-caption">
                <strong>{copy(activePhoto.title)}</strong>
                <span>
                  {[
                    activePhoto.location ? copy(activePhoto.location) : "",
                    activePhoto.isIllustration ? copy("Illustration") : "",
                  ].filter(Boolean).join(" · ")}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
