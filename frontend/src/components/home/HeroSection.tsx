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
  const heroImages =
    await getHeroImages();
  
  const images =
    heroImages.length > 0
      ? heroImages
      : [
          "/images/hero-placeholder.jpg",
        ];

  return (
  <section
    aria-labelledby="hero-heading"
    className="relative isolate flex min-h-[572px] items-end overflow-hidden sm:min-h-[676px] lg:min-h-[780px]"
  >
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <HeroSlider images={images} />
    </div>

    <div className="relative z-10 container mx-auto px-5 pb-8 sm:px-8 sm:pb-10 lg:pb-12">
      <h1
        id="hero-heading"
        className="inline-block max-w-full bg-rose-50 px-4 py-3 text-left font-serif text-[clamp(2.25rem,7vw,6.75rem)] font-bold leading-none text-[#D88C9A] sm:px-6 sm:py-4"
      >
        BANDHON NOORS
      </h1>
    </div>
  </section>
);
}
