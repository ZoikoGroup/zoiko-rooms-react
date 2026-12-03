"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Container, Reveal, EvidenceBadge, ImageFade } from "@/components/ui";
import { easeOut } from "@/lib/motion";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { Eyebrow } from "./shared";

// Responsive bento placement:
// - Mobile (< sm): 2-column grid matching Figma 419:805 (address, dimensions, and furnishings span 2 cols; lockability/bathroom and internet/household sit side by side).
// - Desktop (sm+): 3-column bento grid.
const placement: Record<string, string> = {
  address: "col-span-2 aspect-[601/274] sm:aspect-auto sm:col-span-1 sm:col-start-1 sm:row-start-1 sm:row-span-2",
  dimensions: "col-span-2 aspect-[601/130] sm:aspect-auto sm:col-start-2 sm:col-span-2 sm:row-start-1",
  lockability: "col-span-1 aspect-[294/130] sm:aspect-auto sm:col-start-2 sm:row-start-2",
  bathroom: "col-span-1 aspect-[294/130] sm:aspect-auto sm:col-start-3 sm:row-start-2",
  furnishings: "col-span-2 aspect-[601/130] sm:aspect-auto sm:col-span-1 sm:col-start-1 sm:row-start-3",
  internet: "col-span-1 aspect-[294/130] sm:aspect-auto sm:col-start-2 sm:row-start-3",
  household: "col-span-1 aspect-[294/130] sm:aspect-auto sm:col-start-3 sm:row-start-3",
};

const fields = [
  {
    key: "address",
    label: "Address & location",
    tier: "Inspected",
    tone: "green" as const,
    source: "Confirmed via in-person visit, reviewed Jun 2026.",
    image: "/images/room-passport/field-address-location.png",
  },
  {
    key: "dimensions",
    label: "Room dimensions",
    tier: "Documented",
    tone: "amber" as const,
    source: "Confirmed against the floor plan document, reviewed Jun 2026.",
    image: "/images/room-passport/field-room-dimensions.png",
  },
  {
    key: "lockability",
    label: "Lockability",
    tier: "Inspected",
    tone: "green" as const,
    source: "Confirmed via in-person visit, reviewed Jun 2026.",
    image: "/images/room-passport/field-lockability.png",
  },
  {
    key: "bathroom",
    label: "Bathroom arrangement",
    tier: "Documented",
    tone: "amber" as const,
    source: "Confirmed against the listing document, reviewed May 2026.",
    image: "/images/room-passport/field-bathroom-arrangement.png",
  },
  {
    key: "furnishings",
    label: "Furnishings",
    tier: "Declared",
    tone: "gray" as const,
    source: "Entered by the provider, not independently checked.",
    image: "/images/room-passport/field-furnishings.png",
  },
  {
    key: "internet",
    label: "Internet speed",
    tier: "Declared",
    tone: "gray" as const,
    source: "Entered by the provider, not independently checked.",
    image: "/images/room-passport/field-internet-speed.png",
  },
  {
    key: "household",
    label: "Household composition",
    tier: "Inspected",
    tone: "green" as const,
    source: "Confirmed via live remote walkthrough, reviewed Jun 2026.",
    image: "/images/room-passport/field-household-composition.png",
  },
];

export function ExplorePassportSection() {
  const { t } = useLanguage();
  const [selectedKey, setSelectedKey] = useState(fields[0].key);
  const selected = fields.find((field) => field.key === selectedKey) ?? fields[0];

  return (
    <section className="border-b border-[#E9E0D3] py-16 sm:py-24">
      <Container>
        <Reveal className="flex flex-col gap-10">
          <div className="flex flex-col gap-4">
            <Eyebrow>{t("Explore a Real Passport")}</Eyebrow>
            <h2 className="max-w-2xl font-heading text-3xl font-medium text-brand-navy sm:text-4xl">
              {t("Click any field to see its evidence level and source")}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-[2fr_1fr_1fr] sm:[grid-auto-rows:180px]">
            {fields.map(({ key, label, image }) => {
              const isSelected = selectedKey === key;
              return (
                <motion.button
                  key={key}
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  transition={{ duration: 0.2, ease: easeOut }}
                  onClick={() => setSelectedKey(key)}
                  aria-label={t(label)}
                  className={`relative overflow-hidden rounded-2xl transition-shadow ${
                    isSelected ? "ring-2 ring-brand-navy" : "ring-transparent"
                  } ${placement[key]}`}
                >
                  <ImageFade
                    src={image}
                    alt={t(label)}
                    fill
                    sizes="(min-width: 640px) 33vw, 50vw"
                    className="object-cover"
                  />
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={selected.key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-2  p-6"
            >
              <div className="flex items-center gap-3">
                <span className="font-heading text-base font-medium text-brand-navy">{t(selected.label)}</span>
                <EvidenceBadge label={t(selected.tier)} tone={selected.tone} variant="outline" />
              </div>
              <p className="text-sm leading-relaxed text-neutral-600">{t(selected.source)}</p>
            </motion.div>
          </AnimatePresence>
        </Reveal>
      </Container>
    </section>
  );
}
