"use client";

import { Logo } from "@/components/ui";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export default function FooterBrand() {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-[27px]">
      <div className="flex h-[57px] w-full max-w-[347px] items-center justify-center overflow-hidden rounded-lg bg-white px-5 sm:w-[347px]">
        <Logo width={300} height={46} />
      </div>
      <div className="flex items-center sm:h-[67px] sm:border-l sm:border-white/20 sm:pl-[26px]">
        <p className="max-w-[260px] text-[15px] font-medium leading-[23px] text-white">
          {t(
            "A clearer way to find, evaluate, secure, and manage a private room.",
          )}
        </p>
      </div>
    </div>
  );
}
