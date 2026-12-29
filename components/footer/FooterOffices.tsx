"use client";

import { footerOffices } from "./footer-data";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export default function FooterOffices() {
  const { t } = useLanguage();

  return (
    <div className="grid grid-cols-1 gap-8 border-t border-white/[0.13] py-[31px] sm:grid-cols-2 xl:grid-cols-[333fr_310fr_310fr_287fr] xl:gap-0">
      {footerOffices.map(({ title, city, lines }) => (
        <div
          key={title}
          className="relative flex min-h-[147px] items-start gap-[13px] xl:before:absolute xl:before:inset-y-0 xl:before:-left-[23px] xl:before:w-px xl:before:bg-white/[0.11] xl:first:before:hidden"
        >
          <svg
            viewBox="0 0 22 30"
            aria-hidden="true"
            className="h-[30px] w-[22px] shrink-0"
          >
            <path
              d="M11 0C4.900 0 0 4.800 0 10.800 0 18.500 11 30 11 30s11-11.500 11-19.200C22 4.800 17.100 0 11 0Z"
              fill="#D80B0B"
            />
            <circle cx="11" cy="11" r="4" fill="#FFFFFF" />
          </svg>
          <address className="not-italic">
            <p className="text-[13px] font-semibold uppercase leading-[18px] text-white">
              {t(title)}
            </p>
            <p className="mt-1.5 text-[19px] font-bold leading-6 text-white">
              {t(city)}
            </p>
            <p className="mt-2.5 text-sm leading-[23px] text-[#CBD3E1]">
              {lines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </p>
          </address>
        </div>
      ))}
    </div>
  );
}
