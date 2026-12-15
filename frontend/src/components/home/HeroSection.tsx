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


import Link from "next/link";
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
    className="relative isolate grid min-h-[440px] items-center overflow-hidden sm:min-h-[520px] lg:min-h-[600px]"
  >
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <HeroSlider images={images} />
      
    </div>

    <div className="relative z-10 container mx-auto px-5 py-16 text-left sm:px-8">
      <h1
        id="hero-heading"
        className="font-serif text-[clamp(2.5rem,8vw,6.75rem)] font-bold leading-[0.95] text-rose-500"
      >
        BANDHON NOORS
      </h1>

      <h2 className="mt-4 text-xl font-semibold leading-tight text-[#3F312B] sm:text-3xl lg:text-4xl">
        Timeless Bengali Elegance
      </h2>

      <p className="mt-4 max-w-lg text-sm leading-relaxed text-gray-600 sm:text-base">
        Discover premium traditional clothing designed with heritage,
        craftsmanship, and modern elegance.
      </p>

      <Link
        href="/collections"
        className="mt-7 inline-flex rounded-full bg-[#D88C9A] text-white hover:bg-[#C97B89] focus-visible:outline-[#3F312B]  px-7 py-3 font-semibold  transition-colors "
      >
        Shop Collection
      </Link>
    </div>
  </section>
);
}
