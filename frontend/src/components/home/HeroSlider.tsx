/**
 * Bandhon Noors Hero Slider
 *
 * Premium stacked image carousel.
 *
 * Handles:
 * - Automatic rotation
 * - 3 second interval
 * - Layered images
 */

"use client";

import { useEffect, useState } from "react";

interface HeroSliderProps {
  images: string[];
}

const SLIDE_MS = 650;

export default function HeroSlider({ images }: HeroSliderProps) {
  const [active, setActive] = useState(0);
  const [isSliding, setIsSliding] = useState(false);
  const count = images.length;

  useEffect(() => {
    if (count < 2) return;

    let finishSlide: number | undefined;
    const timer = window.setInterval(() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setActive((index) => (index + 1) % count);
        return;
      }

      setIsSliding(true);
      finishSlide = window.setTimeout(() => {
        setActive((index) => (index + 1) % count);
        setIsSliding(false);
      }, SLIDE_MS);
    }, 5000);

    return () => {
      window.clearInterval(timer);
      window.clearTimeout(finishSlide);
    };
  }, [count]);

  const next = count > 1 ? (active + 1) % count : -1;
  const peek = count > 1
    ? "[--hero-peek:clamp(12px,4vw,48px)]"
    : "[--hero-peek:0px]";
  const motion = {
    transitionDuration: isSliding ? `${SLIDE_MS}ms` : "0ms",
  };

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative isolate aspect-square w-full overflow-hidden sm:aspect-[4/3] lg:aspect-[8/5] ${peek}`}
    >
      {images.map((image, index) => {
        let position = "invisible";

        if (index === active) {
          position = isSliding
            ? "z-20 -translate-x-full"
            : "z-20 translate-x-0";
        } else if (index === next) {
          position = isSliding
            ? "z-10 translate-x-0"
            : "z-10 translate-x-[var(--hero-peek)]";
        }

        return (
          <div
            key={`${index}-${image}`}
            style={motion}
            className={`absolute inset-y-0 left-0 right-[var(--hero-peek)] overflow-hidden rounded-xl transition-transform ease-in-out sm:rounded-2xl ${position}`}
          >
            <img
              src={image}
              alt=""
              style={motion}
              className={`block h-full w-full object-cover object-center transition-[filter] ease-out ${
                index === next && !isSliding ? "blur-[4px]" : "blur-none"
              }`}
            />
          </div>
        );
      })}
    </div>
  );
}
