"use client";

import { CirclePlus, Search } from "lucide-react";
import { useSearchModal } from "@/components/search";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export default function NavActions() {
  const { open } = useSearchModal();
  const { t } = useLanguage();

  return (
    <div className="flex shrink-0 items-center gap-3">
      <button
        type="button"
        onClick={open}
        aria-label="Open search"
        className="flex h-11 w-11 items-center justify-center rounded-full border border-[#D5DCE8] text-[#071D3A] hover:bg-[#F5F7FB]"
      >
        <Search className="h-5 w-5" />
      </button>
      <a
        href="https://app.zoikorooms.com/account/login"
        className="hidden h-11 items-center gap-2.5 whitespace-nowrap rounded-lg bg-[#D80B0B] px-5 text-sm font-semibold text-white hover:bg-[#B90909] sm:flex"
      >
        <CirclePlus className="h-[18px] w-[18px]" /> {t("List Your Room")}
      </a>
    </div>
  );
}
