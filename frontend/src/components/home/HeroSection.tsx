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
    className="bg-[var(--color-soft)]"
  >
    <div className="container">
      <div className="relative">
        <HeroSlider key={JSON.stringify(images)} images={images} />

        <div className="absolute inset-x-0 top-4 z-20 flex justify-center px-3 sm:top-6">
          <h1
            id="hero-heading"

            style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
            className="max-w-full rounded-full bg-linear-to-br from-[#FFF8F7]/70 to-[#F7DDE6]/70 px-5 py-2.5 text-center text-[clamp(1.5rem,4vw,2.75rem)] font-semibold leading-tight tracking-tight text-[#884656] transition-[translate,filter] duration-300 hover:brightness-105 motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none sm:px-9 sm:py-3">
            Bandhon <span className="italic">Noors</span>
          </h1>
        </div>
      </div>
    </div>
  </section>
);
}
