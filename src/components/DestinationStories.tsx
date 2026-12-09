"use client";

import {useEffect, useRef, useState} from "react";
import Image from "next/image";
import {motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue} from "motion/react";
import {ArrowRight} from "lucide-react";
import {useCopy} from "@/i18n/copy";
import {Link} from "@/i18n/navigation";
import {destinations} from "@/data/destinations";
import {photos} from "@/data/photos";
import {EDITORIAL_EASE, ParallaxPhoto, Reveal, TypewriterText} from "./TravelMotion";
import {SectionHeading} from "./SectionHeading";

const stories = [
  {
    code: "01",
    name: "Sigiriya",
    region: "Cultural Triangle",
    description: "Ancient water gardens lead to a rock fortress high above the forest.",
    photo: photos.cultural,
    href: "/tours/sigiriya-dambulla",
    action: "Explore the Cultural Route",
  },
  {
    code: "02",
    name: "Ella",
    region: "Central Highlands",
    description: "Follow hill-country roads to the railway arches and tea-covered slopes around Ella.",
    photo: photos.ella,
    href: "/tours/kandy-ella",
    action: "Explore the Hill Country",
  },
  {
    code: "03",
    name: "Yala",
    region: "Southeastern Sri Lanka",
    description: "Make time for dry-zone landscapes and wildlife spotting. Ask about adding Yala to a custom itinerary.",
    photo: photos.yala,
    href: "/contact",
    action: "Ask About Yala",
  },
  {
    code: "04",
    name: "Southern Coast",
    region: "Indian Ocean",
    description: "Wander the lanes of Galle Fort, then slow down by the water around Mirissa.",
    photo: photos.mirissa,
    href: "/tours/southern-coast",
    action: "Explore the Coast",
  },
];

function ChapterBackdrop({
  index,
  total,
  progress,
  src,
  alt,
  reducedMotion,
  activeIndex,
}: {
  index: number;
  total: number;
  progress: MotionValue<number>;
  src: string;
  alt: string;
  reducedMotion: boolean;
  activeIndex: number;
}) {
  const seg = 1 / total;
  const start = index * seg;
  const end = (index + 1) * seg;
  const fade = seg * 0.28;

  const opacity = useTransform(
    progress,
    index === 0
      ? [0, end - fade, end + fade * 0.4]
      : index === total - 1
        ? [start - fade * 0.4, start + fade, 1]
        : [start - fade * 0.4, start + fade, end - fade, end + fade * 0.4],
    index === 0 ? [1, 1, 0] : index === total - 1 ? [0, 1, 1] : [0, 1, 1, 0],
  );

  const scale = useTransform(progress, [Math.max(0, start - seg * 0.2), Math.min(1, end + seg * 0.2)], [1.09, 1.01]);
  const y = useTransform(progress, [Math.max(0, start - seg * 0.2), Math.min(1, end + seg * 0.2)], ["2.5%", "-2.5%"]);

  return (
    <motion.div
      className="chapter-backdrop"
      style={
        reducedMotion
          ? {opacity: activeIndex === index ? 1 : 0}
          : {opacity, scale, y}
      }
      aria-hidden={activeIndex !== index}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes="100vw"
        priority={index === 0}
        className="chapter-photo"
      />
    </motion.div>
  );
}

export function DestinationStories() {
  const copy = useCopy();
  const reducedMotion = Boolean(useReducedMotion());
  const pinRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 760px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const {scrollYProgress} = useScroll({
    target: pinRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const idx = Math.min(stories.length - 1, Math.max(0, Math.floor(latest * stories.length)));
    if (idx !== activeIndex) setActiveIndex(idx);
  });

  const jumpToChapter = (index: number) => {
    const el = pinRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const top = window.scrollY + rect.top;
    const scrollable = Math.max(0, el.offsetHeight - window.innerHeight);
    const targetProgress = stories.length > 1 ? (index + 0.12) / stories.length : 0;
    window.scrollTo({
      top: top + scrollable * Math.min(1, targetProgress),
      behavior: reducedMotion ? "auto" : "smooth",
    });
    setActiveIndex(index);
  };

  const activeStory = stories[activeIndex];

  return (
    <section id="destinations" tabIndex={-1} className="destination-stories" aria-label={copy("Destination stories")}>
      {/* Desktop pinned scroll-driven chapters */}
      {!isMobile && <div className="chapter-desktop">
        <div className="chapter-pin" ref={pinRef}>
          <div className="chapter-stage">
            <div className="chapter-media" aria-hidden="true">
              {stories.map((story, index) => (
                <ChapterBackdrop
                  key={story.name}
                  index={index}
                  total={stories.length}
                  progress={scrollYProgress}
                  src={story.photo.src}
                  alt={copy(story.photo.alt)}
                  reducedMotion={reducedMotion}
                  activeIndex={activeIndex}
                />
              ))}
              <div className="chapter-veil" />
            </div>

            <div className="wrap chapter-hud">
              <div className="chapter-top">
                <div>
                  <p className="eyebrow">{copy("Destination stories")}</p>
                  <p className="chapter-subtitle">{copy("Four stops, four sides of Sri Lanka")}</p>
                </div>
                <div className="chapter-hint" aria-hidden="true">
                  <span>{copy("Scroll")}</span>
                  <span className="chapter-hint-dot" />
                  <span>{activeStory.code} · {copy(activeStory.name)}</span>
                </div>
              </div>

              <div className="chapter-bottom">
                <div className="chapter-cap">
                  <div className="chapter-meta">
                    <span className="chapter-counter">{activeStory.code} / 0{stories.length}</span>
                    <span className="chapter-sep" aria-hidden="true" />
                    <span className="chapter-region">{copy(activeStory.region)}</span>
                  </div>

                  <h2 className="chapter-title">
                    <TypewriterText
                      key={`title-${activeIndex}`}
                      text={copy(activeStory.name)}
                      speedMs={26}
                      cursor
                    />
                  </h2>

                  <p className="chapter-desc">
                    <TypewriterText
                      key={`desc-${activeIndex}`}
                      text={copy(activeStory.description)}
                      speedMs={9}
                      delayMs={110}
                    />
                  </p>

                  <motion.div
                    key={`cta-${activeIndex}`}
                    className="chapter-actions"
                    initial={reducedMotion ? false : {opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    transition={{duration: 0.45, delay: 0.14, ease: EDITORIAL_EASE}}
                  >
                    <Link className="button button-gold" href={activeStory.href}>
                      <span>{copy(activeStory.action)}</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </motion.div>
                </div>
              </div>
            </div>

            {/* Right-edge chapter progress rail */}
            <nav className="chapter-steps" aria-label={copy("Destination chapters")}>
              <div className="chapter-rail" aria-hidden="true">
                <motion.div
                  className="chapter-rail-fill"
                  style={reducedMotion ? {scaleY: (activeIndex + 1) / stories.length} : {scaleY: scrollYProgress}}
                />
              </div>
              {stories.map((story, index) => (
                <button
                  key={story.name}
                  type="button"
                  className={`chapter-step ${index === activeIndex ? "is-active" : ""}`}
                  aria-current={index === activeIndex ? "step" : undefined}
                  aria-label={`${story.code} ${copy(story.name)}`}
                  onClick={() => jumpToChapter(index)}
                >
                  <span className="chapter-step-label">{copy(story.name)}</span>
                  <span className="chapter-step-tick" aria-hidden="true" />
                </button>
              ))}
            </nav>
          </div>
        </div>
      </div>}

      {/* Mobile stacked fallback */}
      {isMobile && <div className="section chapter-mobile">
        <div className="wrap">
          <Reveal>
            <SectionHeading eyebrow={copy("Destination stories")} title={copy("Four stops, four sides of Sri Lanka")}>
              {copy("From the Cultural Triangle to the Indian Ocean. The scenes below are destination illustrations.")}
            </SectionHeading>
          </Reveal>
          <div className="story-grid">
            {stories.map(({name, region, description, photo, href, action}) => (
              <article className="story" key={name}>
                <ParallaxPhoto>
                  <Image src={photo.src} alt={copy(photo.alt)} fill sizes="(max-width: 760px) 92vw, 690px" className="story-photo" />
                </ParallaxPhoto>
                <div className="story-copy">
                  <Reveal>
                    <p className="eyebrow">{copy(region)}</p>
                    <h3>{copy(name)}</h3>
                    <p>{copy(description)}</p>
                    <Link className="button button-light" href={href}>{copy(action)}</Link>
                  </Reveal>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>}

      {/* Secondary destination links strip */}
      <div className="chapter-more-strip">
        <div className="wrap">
          <div className="home-destination-links">
            {destinations.filter(item => item.name === "Galle" || item.name === "Udawalawe").map(item =>
              <Link key={item.tour} href={"/tours/" + item.tour}>
                <strong>{copy(item.name)}</strong>
                <span>{copy(item.description)}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
