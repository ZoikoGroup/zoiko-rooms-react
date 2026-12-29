"use client";

import { Info } from "lucide-react";
import {
  LinkedinIcon,
  YoutubeIcon,
  XIcon,
  InstagramIcon,
  FacebookIcon,
} from "./SocialIcons";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const socialLinks = [
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/zoiko-rooms",
    Icon: LinkedinIcon,
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/@ZoikoRooms",
    Icon: YoutubeIcon,
  },
  { label: "X", href: "https://x.com/ZoikoRoom", Icon: XIcon },
  {
    label: "Instagram",
    href: "https://www.instagram.com/zoikorooms/",
    Icon: InstagramIcon,
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/zoikorooms/",
    Icon: FacebookIcon,
  },
] as const;

export default function FooterBottomBar() {
  const { t } = useLanguage();

  return (
    <div className="grid grid-cols-1 items-center gap-6 border-t border-white/[0.13] pb-1 pt-[22px] xl:grid-cols-[463fr_314fr_463fr] xl:gap-0">
      <p className="max-w-[420px] text-xs leading-[19px] text-[#CBD3E1]">
        {t(
          "© 2026 Zoiko Rooms. Zoiko Rooms is a trading name of Zoiko Realty Group Inc., a Zoiko Group company. All rights reserved.",
        )}
      </p>

      <div className="flex h-12 items-center gap-3 xl:justify-center xl:border-x xl:border-white/[0.11]">
        {socialLinks.map(({ label, href, Icon }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            className="flex h-[42px] w-[42px] items-center justify-center rounded-[10px] border border-white/30 text-white transition-colors hover:bg-white/10"
          >
            <Icon className="h-[17px] w-[17px]" />
          </a>
        ))}
      </div>

      <div className="flex items-center gap-3 xl:pl-8">
        <Info className="h-5 w-5 shrink-0 text-white" strokeWidth={1.8} />
        <p className="text-xs leading-[19px] text-[#CBD3E1]">
          {t(
            "Verification applies only to the specific checks shown. Listing details and availability may change.",
          )}
        </p>
      </div>
    </div>
  );
}
