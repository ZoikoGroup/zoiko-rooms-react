"use client";

import type { FooterColumnData } from "./footer-data";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export default function FooterColumn({ title, links }: FooterColumnData) {
  const { t } = useLanguage();

  return (
    <div className="relative xl:before:absolute xl:before:inset-y-0 xl:before:-left-[19px] xl:before:w-px xl:before:bg-white/[0.11] xl:first:before:hidden">
      <p className="text-[13px] font-bold uppercase leading-4 text-white">
        {t(title)}
      </p>
      <span className="mt-2.5 block h-[3px] w-11 bg-[#D80B0B]" />
      <ul className="mt-3">
        {links.map((link) => (
          <li key={link.label} className="leading-7">
            <a
              href={link.href}
              className="text-sm text-[#CBD3E1] underline underline-offset-2 transition-colors hover:text-white xl:whitespace-nowrap"
            >
              {t(link.label)}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
