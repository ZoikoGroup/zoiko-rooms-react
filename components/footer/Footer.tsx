"use client";

import { Database, Globe, MapPin } from "lucide-react";
import {
  regionOptions,
  languageOptions,
  currencyOptions,
} from "@/lib/nav-data";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useCurrency } from "@/lib/currency/CurrencyProvider";
import { footerColumns } from "./footer-data";
import FooterCta from "./FooterCta";
import FooterBrand from "./FooterBrand";
import FooterPillDropdown from "./FooterPillDropdown";
import FooterColumn from "./FooterColumn";
import FooterTrustBadges from "./FooterTrustBadges";
import FooterOffices from "./FooterOffices";
import FooterBottomBar from "./FooterBottomBar";

export default function Footer() {
  const { language, setLanguage } = useLanguage();
  const { currency, setCurrency } = useCurrency();

  return (
    <footer className="mt-auto bg-[#071D3A] text-white antialiased">
      <FooterCta />

      <div className="mx-auto w-full max-w-[1272px] px-4">
        <div className="flex flex-col gap-5 border-b border-white/[0.13] pb-[21px] pt-[22px] lg:flex-row lg:items-center lg:justify-between">
          <FooterBrand />
          <div className="flex w-fit max-w-full flex-wrap rounded-[10px] border border-white/30">
            <FooterPillDropdown
              storageKey="zoiko-region"
              ariaLabel="Select region"
              options={regionOptions}
              icon={MapPin}
              className="min-w-[167px]"
            />
            <FooterPillDropdown
              storageKey="zoiko-language"
              ariaLabel="Select language"
              options={languageOptions}
              value={language}
              onSelect={setLanguage}
              icon={Globe}
              className="min-w-[126px] border-l border-white/30"
            />
            <FooterPillDropdown
              storageKey="zoiko-currency"
              ariaLabel="Select currency"
              options={currencyOptions}
              value={currency}
              onSelect={setCurrency}
              icon={Database}
              showCode
              className="min-w-[105px] border-l border-white/30"
            />
          </div>
        </div>

        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-6 gap-y-8 pb-7 pt-8 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-[166fr_191fr_189fr_175fr_164fr_208fr_147fr] xl:gap-0"
        >
          {footerColumns.map((column) => (
            <FooterColumn
              key={column.title}
              title={column.title}
              links={column.links}
            />
          ))}
        </nav>

        <FooterTrustBadges />
        <FooterOffices />
        <FooterBottomBar />
      </div>

      <svg
        viewBox="0 455 1504 95"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="block h-[60px] w-full md:h-[91px]"
      >
        <defs>
          <linearGradient id="footerRed" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#D80B0B" />
            <stop offset="1" stopColor="#760712" />
          </linearGradient>
          <linearGradient
            id="footerGold"
            x1="0"
            y1="0"
            x2="1504"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#F2C66D" />
            <stop offset="0.25" stopColor="#D9B875" />
            <stop offset="0.5" stopColor="#4C515A" />
            <stop offset="0.75" stopColor="#D9B875" />
            <stop offset="1" stopColor="#F2C66D" />
          </linearGradient>
        </defs>
        <path
          d="M0 470C45 486 100 495 165 498C105 505 50 513 0 523Z"
          fill="url(#footerRed)"
        />
        <path
          d="M1504 458C1420 474 1330 485 1240 485C1330 496 1420 509 1504 509Z"
          fill="url(#footerRed)"
        />
        <path
          d="M0 522C110 504 240 482 360 482C500 482 610 508 725 508C850 508 940 473 1065 473C1220 473 1360 509 1504 509"
          fill="none"
          stroke="url(#footerGold)"
          strokeWidth="2.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </footer>
  );
}

export { Footer };
