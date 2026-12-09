"use client";

import {useEffect, useRef, useState, type ReactNode} from "react";
import {motion, useInView, useReducedMotion, useScroll, useTransform} from "motion/react";
import {usePathname} from "@/i18n/navigation";

export const EDITORIAL_EASE = [0.16, 1, 0.3, 1] as const;

type AnimationProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

export function Entrance({children, className, delay = 0}: AnimationProps) {
  const reducedMotion = useReducedMotion();
  return <motion.div
    className={`motion-content ${className ?? ""}`}
    initial={reducedMotion ? false : {opacity: 0, y: 18}}
    animate={{opacity: 1, y: 0}}
    transition={{duration: reducedMotion ? 0 : 0.78, delay: reducedMotion ? 0 : delay, ease: EDITORIAL_EASE}}
  >{children}</motion.div>;
}

export function Reveal({children, className, delay = 0}: AnimationProps) {
  const reducedMotion = useReducedMotion();
  return <motion.div
    className={`motion-content ${className ?? ""}`}
    initial={reducedMotion ? false : {opacity: 0, y: 14}}
    whileInView={{opacity: 1, y: 0}}
    viewport={{once: true, amount: "some", margin: "0px 0px 40px 0px"}}
    transition={{duration: reducedMotion ? 0 : 0.52, delay: reducedMotion ? 0 : delay, ease: EDITORIAL_EASE}}
  >{children}</motion.div>;
}

export function ParallaxPhoto({children, hero = false}: {children: ReactNode; hero?: boolean}) {
  const target = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const {scrollYProgress} = useScroll({
    target,
    offset: hero ? ["start start", "end start"] : ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "5%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.03, 1.13]);

  return <div className="parallax-frame" ref={target}>
    <motion.div className="parallax-layer" style={reducedMotion ? undefined : hero ? {y, scale: 1.12} : {scale}}>
      {children}
    </motion.div>
  </div>;
}

/**
 * Progressive character-by-character editorial reveal inspired by baptistebouault.com.
 * Reserves exact layout geometry via an invisible clone so there is zero layout shift.
 */
export function TypewriterText({
  text,
  active = true,
  className,
  speedMs = 18,
  delayMs = 0,
  cursor = false,
}: {
  text: string;
  active?: boolean;
  className?: string;
  speedMs?: number;
  delayMs?: number;
  cursor?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, {once: true, amount: "some"});
  const shouldRun = active && inView;
  const [count, setCount] = useState(reducedMotion ? text.length : 0);

  useEffect(() => {
    if (reducedMotion) {
      setCount(text.length);
      return;
    }
    if (!shouldRun) {
      setCount(0);
      return;
    }

    setCount(0);
    let rafId = 0;
    let startTime = 0;
    const totalDuration = Math.max(180, Math.min(text.length * speedMs, 950));

    const tick = (now: number) => {
      if (!startTime) startTime = now;
      const elapsed = now - startTime - delayMs;
      if (elapsed < 0) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const progress = Math.min(1, elapsed / totalDuration);
      // Exponential ease-out character reveal
      const eased = 1 - Math.pow(1 - progress, 2.2);
      const nextCount = Math.max(1, Math.round(eased * text.length));
      setCount(nextCount);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [text, shouldRun, reducedMotion, speedMs, delayMs]);

  const visible = reducedMotion ? text : text.slice(0, count);
  const typing = !reducedMotion && shouldRun && count < text.length;

  return (
    <span ref={ref} className={`typewriter-wrap ${className ?? ""}`}>
      <span className="typewriter-ghost" aria-hidden="true">{text}</span>
      <span className="typewriter-live" aria-label={text}>
        {visible}
        {cursor && typing && <span className="typewriter-caret" aria-hidden="true" />}
      </span>
    </span>
  );
}

/**
 * Top 1px hairline route transition progress bar.
 */
export function RouteProgressBar() {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const [navKey, setNavKey] = useState(0);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setNavKey((k) => k + 1);
  }, [pathname]);

  if (reducedMotion || navKey === 0) return null;

  return (
    <motion.div
      key={navKey}
      className="route-progress"
      aria-hidden="true"
      initial={{scaleX: 0, opacity: 1}}
      animate={{scaleX: [0, 0.85, 1], opacity: [1, 1, 0]}}
      transition={{duration: 0.65, times: [0, 0.65, 1], ease: EDITORIAL_EASE}}
    />
  );
}
