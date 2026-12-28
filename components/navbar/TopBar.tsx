"use client";

import Link from "next/link";
import { Bed, Building2, CircleHelp, Globe, MapPin, User } from "lucide-react";
import { Container } from "@/components/ui";
import { currencyOptions, languageOptions } from "@/lib/nav-data";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useCurrency } from "@/lib/currency/CurrencyProvider";
import { NavPillDropdown } from "./NavPillDropdown";

const countryOptions = [
  "United States",
  "United Kingdom",
  "India",
  "South Africa",
].map((name) => ({ code: name, label: name }));

export default function TopBar() {
  const { language, setLanguage, t } = useLanguage();
  const { currency, setCurrency } = useCurrency();
  const link = "flex items-center gap-2 whitespace-nowrap hover:text-white/80";

  return (
    <div className="hidden bg-[#071D3A] text-[13px] font-medium text-white lg:block">
      <Container
        wide
        className="flex h-10 items-center justify-between lg:px-6"
      >
        <div className="flex items-center gap-4">
          <span className={link}>
            <Bed className="h-4 w-4" /> {t("Rooms for 30+ nights")}
          </span>
          <span className="h-4 w-px bg-white/25" />
          <span className={link}>
            <Globe className="h-4 w-4" /> {t("Global room rental platform")}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/organizations" className={link}>
            <Building2 className="h-4 w-4" /> {t("For Organizations")}
          </Link>
          <span className="h-4 w-px bg-white/25" />
          <Link href="/resources/help-center" className={link}>
            <CircleHelp className="h-4 w-4" /> {t("Help Center")}
          </Link>
          <NavPillDropdown
            tone="dark"
            icon={MapPin}
            storageKey="zoiko-country"
            ariaLabel="Select country"
            options={countryOptions}
          />
          <NavPillDropdown
            tone="dark"
            icon={Globe}
            storageKey="zoiko-language"
            ariaLabel="Select language"
            options={languageOptions}
            value={language}
            onSelect={setLanguage}
          />
          <NavPillDropdown
            tone="dark"
            icon={CircleHelp}
            hideIcon
            storageKey="zoiko-currency"
            ariaLabel="Select currency"
            options={currencyOptions}
            value={currency}
            onSelect={setCurrency}
          />
          <a
            href="https://app.zoikorooms.com/account/login"
            target="_blank"
            rel="noopener noreferrer"
            className={link}
          >
            <User className="h-4 w-4" /> {t("Sign In")}
          </a>
        </div>
      </Container>
    </div>
  );
}
