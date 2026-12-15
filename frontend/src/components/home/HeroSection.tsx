/**
 * Bandhon Noors Hero Section
 *
 * Main homepage banner.
 *
 * Contains:
 * - Brand message
 * - Call to action
 * - Fashion visual
 */

import { getHeroImages } from "@/services/homepage-service";
import HeroSlider from "./HeroSlider";

export default async function HeroSection() {
  const heroImages = await getHeroImages();

  const images =
    heroImages.length > 0 ? heroImages : ["/images/hero-placeholder.jpg"];

  return (
  <section
    aria-labelledby="hero-heading"
    className="bg-[var(--color-soft)] py-3 sm:py-5"
  >
    <div className="container">
      <div className="relative">
        <HeroSlider images={images} />

        <div className="absolute inset-x-0 top-4 z-20 flex justify-center px-3 sm:top-6">
          <h1
            id="hero-heading"
            className="max-w-full rounded-full border border-[#E8C0CC] bg-rose-50/95 px-5 py-2.5 text-center text-[clamp(1.5rem,4vw,2.75rem)] font-semibold leading-tight tracking-tight text-[#884656] sm:px-9 sm:py-3"
          >
            Bandhon <span className="italic">Noors</span>
          </h1>
        </div>
      </div>
    </div>
  </section>
);
}
