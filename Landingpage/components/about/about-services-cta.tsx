import { Section } from "@/components/layout/section";
import Button from "@/components/ui/button";

export default function AboutServicesCta() {
  return (
    <Section tone="raised">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between lg:gap-16">
        <h2 className="max-w-3xl text-3xl font-extrabold leading-[1.12] tracking-tight text-balance text-zinc-950 sm:text-4xl lg:text-[2.75rem] dark:text-white">
          24/7 mobile tire and roadside service, delivered wherever you are.
        </h2>
        <Button href="/services" arrow className="self-start lg:self-auto">
          Our Services
        </Button>
      </div>
    </Section>
  );
}
