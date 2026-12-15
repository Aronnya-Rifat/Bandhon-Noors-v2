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

export default function HeroSlider({ images }: HeroSliderProps) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActive((current) => (current + 1) % images.length);
    }, 5000);

    return () => {
      clearInterval(timer);
    };
  }, [images.length]);

  const hasPreview = images.length > 1;
  const nextImage = hasPreview ? images[(active + 1) % images.length] : null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative isolate aspect-square w-full sm:aspect-[4/3] lg:aspect-[8/5]"
    >
      {nextImage && (
        <div className="absolute inset-y-[4%] left-[5%] right-0 overflow-hidden rounded-xl bg-rose-100 sm:rounded-2xl">
          <img
            src={nextImage}
            alt=""
            className="h-full w-full scale-105 object-cover blur-[5px]"
          />
        </div>
      )}

      <div
        className={`absolute inset-y-0 left-0 z-10 overflow-hidden rounded-xl bg-rose-50 sm:rounded-2xl ${
          hasPreview ? "right-[5%]" : "right-0"
        }`}
      >
        {images.map((image, index) => (
          <img
            key={image}
            src={image}
            alt=""
            className={`absolute inset-0 h-full w-full object-contain object-center transition-opacity duration-1000 motion-reduce:transition-none md:object-cover ${
              index === active ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
