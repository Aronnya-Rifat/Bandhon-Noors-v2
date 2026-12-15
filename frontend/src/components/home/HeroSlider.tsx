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

  return (
  <div className="absolute inset-0">
    {images.map((image, index) => (
      <img
        key={image}
        src={image}
        alt=""
        className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-1000 motion-reduce:transition-none ${
          index === active ? "opacity-100" : "opacity-0"
        }`}
      />
    ))}
  </div>
);
}
