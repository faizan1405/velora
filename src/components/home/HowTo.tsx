import { editorial } from "@/lib/products";

export function HowTo() {
  return (
    <section className="grid bg-white md:min-h-[100svh] md:grid-cols-[1.35fr_1fr]">
      <div className="relative min-h-[78svh] overflow-hidden">
        <img
          src={editorial.edSkin}
          alt="Close view of skin with one drop of serum running down the cheek"
          width={1024}
          height={1280}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(transparent_45%,rgb(40_8_20/.72))]" />
        <h2 className="disp absolute bottom-[6svh] left-[5vw] text-[clamp(3rem,7.4vw,8.2rem)] text-white">
          Sinks in
          <br />
          within seconds
        </h2>
      </div>
      <div className="flex flex-col">
        <div className="relative min-h-[46svh] flex-1 overflow-hidden">
          <img
            src={editorial.edApply}
            alt="A dropper letting serum fall into an open palm"
            width={1024}
            height={1280}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
        <div className="bg-[#ffb545] px-[5vw] py-12 md:px-[3.2vw] md:py-14">
          <h3 className="disp text-[clamp(2rem,3vw,3.2rem)]">Press, don't rub</h3>
          <p className="mt-4 max-w-[38ch] text-lg leading-snug">
            Warm 3 to 4 drops between your fingertips and press them into clean skin, morning and
            evening. Follow with moisturiser, and SPF in the morning.
          </p>
        </div>
      </div>
    </section>
  );
}
