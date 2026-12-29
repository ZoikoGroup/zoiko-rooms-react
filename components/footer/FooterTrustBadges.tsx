"use client";

import { trustBadges } from "./footer-data";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export default function FooterTrustBadges() {
  const { t } = useLanguage();

  return (
    <div className="grid grid-cols-1 gap-6 border-t border-white/[0.13] py-[23px] sm:grid-cols-2 xl:grid-cols-[333fr_310fr_310fr_287fr] xl:gap-0">
      {trustBadges.map(({ Icon, title, description, href }) => (
        <div
          key={title}
          className="relative flex min-h-[86px] items-start gap-[15px] xl:pr-6 xl:before:absolute xl:before:inset-y-0 xl:before:-left-[23px] xl:before:w-px xl:before:bg-white/[0.11] xl:first:before:hidden"
        >
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#122F5E]">
            <Icon className="h-8 w-8" />
          </span>
          <div className="pt-0.5">
            <a
              href={href}
              className="block text-base font-semibold leading-5 text-white underline underline-offset-4"
            >
              {t(title)}
            </a>
            <p className="mt-1.5 max-w-[215px] text-[13px] leading-5 text-[#CBD3E1]">
              {t(description)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
