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
    className="relative isolate grid min-h-[440px] place-items-center overflow-hidden sm:min-h-[520px] lg:min-h-[600px]"
  >
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <HeroSlider images={images} />
      <div className="absolute inset-0 bg-black/55" />
    </div>

    <div className="relative z-10 mx-auto max-w-4xl px-5 py-16 text-center text-white sm:px-8">
      <h1
        id="hero-heading"
        className="font-serif text-[clamp(2.5rem,8vw,6.75rem)] font-bold leading-[0.95] text-[#fff5e6] drop-shadow-lg"
      >
        BANDHON NOORS
      </h1>

      <h2 className="mt-4 text-xl font-semibold leading-tight drop-shadow-md sm:text-3xl lg:text-4xl">
        Timeless Bengali Elegance
      </h2>

      <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/90 sm:text-base">
        Discover premium traditional clothing designed with heritage,
        craftsmanship, and modern elegance.
      </p>

      <Link
        href="/collections"
        className="mt-7 inline-flex rounded-full bg-[#fff5e6] px-7 py-3 font-semibold text-[#320f45] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      >
        Shop Collection
      </Link>
    </div>
  </section>
);
}
