import LandingExperience from "@/components/LandingExperience";
import { MARKET_HIGHLIGHTS } from "@/lib/content";

export default function HomePage() {
  return (
    <LandingExperience>
      <section className="flex w-full flex-1 flex-col px-6 py-10 md:px-8 md:py-16">
        <h1 className="mb-14 max-w-4xl font-serif text-4xl leading-[1.06] tracking-tight sm:text-5xl md:mb-20 md:text-6xl lg:text-7xl">
          See The Market Moves
          <br />
          Long Before They Become
          <br />
          Breaking News Headlines
        </h1>

        <div className="mb-auto grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {MARKET_HIGHLIGHTS.map((item) => (
            <div key={item.id} className="text-[13px] leading-relaxed text-[#666666]">
              <p>{item.description}</p>
            </div>
          ))}
        </div>
      </section>
    </LandingExperience>
  );
}
