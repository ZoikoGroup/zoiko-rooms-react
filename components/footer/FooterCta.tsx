"use client";

import { ArrowRight, CirclePlus, Search } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export default function FooterCta() {
  const { t } = useLanguage();

  return (
    <div className="relative overflow-hidden bg-[#FBF8F3]">
      <svg
        viewBox="0 0 1440 140"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M564 140Q700 107 836 140M1300 140Q1380 127 1440 99V140Z"
          fill="#F5E9CF"
        />
        <path
          d="M564 140Q700 107 836 140M1300 140Q1380 127 1440 99"
          fill="none"
          stroke="#D9B366"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <div className="relative mx-auto flex min-h-[140px] w-full max-w-[1272px] flex-col justify-center gap-5 px-4 py-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="border-l-[5px] border-[#D80B0B] pl-[21px]">
          <h2 className="text-2xl font-bold leading-[42px] tracking-[-0.02em] text-[#071D3A] md:text-[34px]">
            {t("Find your next room with greater confidence.")}
          </h2>
          <p className="mt-1 text-[17px] leading-6 text-[#1D3B70]">
            {t("Private rooms for stays of 30 nights or longer.")}
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row">
          <a
            href="/find-a-room/search-rooms"
            className="flex h-[53px] min-w-[205px] items-center justify-center gap-3.5 rounded-full bg-[#D80B0B] px-6 text-base font-semibold text-white transition-colors hover:bg-[#B90909]"
          >
            <Search className="h-5 w-5" />
            {t("Find a Room")}
            <ArrowRight className="h-[18px] w-[18px]" />
          </a>
          <a
            href="/list-a-room/start-a-listing"
            className="flex h-[53px] min-w-[226px] items-center justify-center gap-3.5 rounded-full bg-[#071D3A] px-6 text-base font-semibold text-white transition-colors hover:bg-[#122F5E]"
          >
            <CirclePlus className="h-5 w-5" />
            {t("List Your Room")}
            <ArrowRight className="h-[18px] w-[18px]" />
          </a>
        </div>
      </div>
    </div>
  );
}
