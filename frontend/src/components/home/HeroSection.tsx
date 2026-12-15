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
      className="relative isolate flex min-h-[572px] items-end overflow-hidden sm:min-h-[676px] lg:min-h-[780px]"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <HeroSlider images={images} />
      </div>

      <div className="relative z-10 flex w-full justify-center px-4 pb-8 sm:pb-10 lg:pb-12">
        <h1
          id="hero-heading"
          className="max-w-full rounded-full border border-[#E8C0CC] bg-rose-50/95 px-6 py-3 text-center text-[clamp(1.5rem,4vw,2.75rem)] font-semibold leading-tight tracking-tight text-[#884656] shadow-[0_4px_18px_rgba(99,51,72,0.14)] sm:px-9"
        >
          Bandhon <span className="italic">Noors</span>
        </h1>
      </div>
    </section>
  );
}
