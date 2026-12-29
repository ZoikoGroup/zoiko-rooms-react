"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Source_Serif_4 } from "next/font/google";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  FileText,
  Headphones,
  MapPin,
  MessageCircleMore,
  ShieldCheck,
} from "lucide-react";
import { menuSections, type MenuAside, type MenuSection } from "@/lib/nav-menu";
import { useOnClickOutside } from "@/lib/hooks/useOnClickOutside";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const serif = Source_Serif_4({ subsets: ["latin"], weight: ["600", "700"] });
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const panelVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.2, ease: EASE } },
  exit: { opacity: 0, y: 6, transition: { duration: 0.14, ease: EASE } },
};

const trust = [
  { label: "Verification details, where available", icon: ShieldCheck },
  { label: "Clear rental records", icon: FileText },
  { label: "In-platform messaging", icon: MessageCircleMore },
  { label: "Support when needed", icon: Headphones },
];

function ActionLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: React.ReactNode;
}) {
  if (href === "#") {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  }

  if (href.startsWith("http")) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function Doors() {
  return (
    <svg viewBox="0 0 274 96" className="w-full" fill="none" aria-hidden="true">
      {[2, 75, 148, 219].map((x, index) => (
        <g key={x}>
          <path
            d={`M${x} 95V28a26 26 0 0 1 52 0v67`}
            fill={index === 2 ? "#D80B0B" : "none"}
            stroke={index === 2 ? "#D80B0B" : "#4A619A"}
            strokeWidth="2"
          />
          <circle
            cx={x + 40}
            cy="56"
            r="3.5"
            fill={index === 2 ? "#fff" : "#4A619A"}
          />
        </g>
      ))}
      <path d="M0 95h274" stroke="#4A619A" strokeWidth="2" />
    </svg>
  );
}

function Aside({ aside }: { aside: MenuAside }) {
  const { t } = useLanguage();

  if (aside.type === "image") {
    return (
      <div className="flex w-[314px] shrink-0 flex-col overflow-hidden rounded-xl bg-[#071D3A]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={aside.image}
          alt=""
          className={`w-full object-cover ${aside.text ? "h-[140px]" : "h-[162px]"}`}
        />
        <div className="flex flex-1 flex-col items-start p-[22px]">
          <p
            className={`${serif.className} text-[22px] font-bold leading-[28px] text-white`}
          >
            {aside.title.map((line) => (
              <span key={line} className="block">
                {t(line)}
              </span>
            ))}
          </p>
          {aside.text && (
            <p className="mt-3 text-[13px] leading-5 text-white/80">
              {t(aside.text)}
            </p>
          )}
          <ActionLink
            href={aside.ctaHref}
            className="mt-4 flex h-[42px] items-center gap-3 rounded-lg bg-[#D80B0B] px-[18px] text-sm font-semibold text-white hover:bg-[#B90909]"
          >
            {t(aside.cta)} <ArrowRight className="h-4 w-4" />
          </ActionLink>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-[320px] shrink-0 flex-col rounded-xl bg-[#0E2F73] p-[22px]">
      <div className="pt-6">
        <Doors />
      </div>
      {aside.heading && (
        <p
          className={`${serif.className} mt-5 text-[22px] font-bold text-white`}
        >
          {t(aside.heading)}
        </p>
      )}
      <div
        className={`flex flex-col gap-[9px] ${aside.heading ? "mt-4" : "mt-8"}`}
      >
        {aside.buttons.map((button) => (
          <ActionLink
            key={button.label}
            href={button.href}
            className={`flex h-[43px] items-center justify-between rounded-lg border px-[18px] text-sm font-medium text-white transition-colors ${
              button.primary
                ? "border-[#D80B0B] bg-[#D80B0B] hover:bg-[#B90909]"
                : "border-white/25 hover:bg-white/10"
            }`}
          >
            {t(button.label)} <ArrowRight className="h-4 w-4" />
          </ActionLink>
        ))}
      </div>
    </div>
  );
}

function Panel({
  section,
  onClose,
}: {
  section: MenuSection;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const HeadingIcon = section.icon;
  const isThreeCol =
    section.columns.length === 3 &&
    section.key !== "how" &&
    section.key !== "resources";
  return (
    <div
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("a")) onClose();
      }}
      className="max-h-[calc(100dvh-8rem)] overflow-y-auto rounded-2xl border border-black/5 bg-white p-[22px] shadow-[0_16px_40px_rgba(7,29,58,0.14)]"
    >
      <div className="flex items-stretch gap-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-4 pt-2">
            <HeadingIcon
              className="h-9 w-9 shrink-0 text-[#D80B0B]"
              strokeWidth={1.8}
            />
            <div>
              <p
                className={`${serif.className} text-2xl font-bold leading-7 text-[#071D3A]`}
              >
                {t(section.heading)}
              </p>
              {section.subtitle && (
                <p className="mt-1 text-sm text-neutral-600">
                  {t(section.subtitle)}
                </p>
              )}
            </div>
          </div>

          <div
            className={`mt-6 grid divide-x divide-[#E3E8F0] ${
              isThreeCol
                ? "grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)_minmax(0,1fr)]"
                : "auto-cols-fr grid-flow-col"
            }`}
          >
            {section.columns.map((column, colIndex) => {
              const isMiddleCol = isThreeCol && colIndex === 1;
              return (
                <div
                  key={column.title}
                  className="min-w-0 px-[14px] first:pl-0 last:pr-0"
                >
                  <p className="mb-3 text-[13px] font-bold uppercase leading-4 text-[#0E2F73]">
                    {t(column.title)}
                  </p>
                  <ul className="flex flex-col gap-[9px]">
                    {column.items.map((item) => {
                      const Icon = item.icon ?? MapPin;
                      return (
                        <li key={item.label}>
                          <ActionLink
                            href={item.href}
                            className={`group flex h-9 items-center rounded-lg font-medium text-[#071D3A] hover:bg-[#F5F7FB] hover:text-[#D80B0B] ${
                              isMiddleCol
                                ? "gap-2.5 text-[13px]"
                                : "gap-3 text-sm"
                            }`}
                          >
                            {item.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.image}
                                alt="image"
                                className="h-9 w-14 shrink-0 rounded-md object-cover"
                              />
                            ) : (
                              <span
                                className={`flex h-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2F8] text-[#071D3A] ${
                                  section.key === "find" &&
                                  column.title === "Popular Locations"
                                    ? "w-14"
                                    : "w-9"
                                }`}
                              >
                                <Icon
                                  className="h-[18px] w-[18px]"
                                  strokeWidth={1.8}
                                />
                              </span>
                            )}
                            <span
                              className={`min-w-0 flex-1 leading-[18px] ${
                                section.key !== "how" ? "whitespace-nowrap" : ""
                              }`}
                            >
                              {t(item.label)}
                            </span>
                            <ChevronRight className="mr-1 h-4 w-4 shrink-0 text-[#0E2F73] transition-transform group-hover:translate-x-0.5" />
                          </ActionLink>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
        {section.aside && <Aside aside={section.aside} />}
      </div>

      <ul className="mt-5 flex min-h-[42px] items-center justify-around divide-x divide-[#D5DCE8] rounded-lg bg-[#EEF2F8] py-2">
        {trust.map(({ label, icon: Icon }) => (
          <li
            key={label}
            className="flex flex-1 items-center justify-center gap-2.5 px-3 text-[13px] font-medium text-[#071D3A]"
          >
            <Icon className="h-[18px] w-[18px] shrink-0 text-[#D80B0B]" />{" "}
            {t(label)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function NavLinks() {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { t } = useLanguage();
  useOnClickOutside(navRef, () => setOpenKey(null));

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  const scheduleClose = () => {
    cancel();
    timer.current = setTimeout(() => setOpenKey(null), 200);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenKey(null);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <nav ref={navRef} className="hidden h-full items-center gap-1 xl:flex">
      {menuSections.map((section) => {
        const isOpen = openKey === section.key;
        return (
          <div
            key={section.key}
            className="flex h-full items-center"
            onMouseEnter={() => {
              cancel();
              setOpenKey(section.key);
            }}
            onMouseLeave={scheduleClose}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenKey(isOpen ? null : section.key)}
              className={`relative flex h-11 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-sm font-semibold ${
                isOpen
                  ? "bg-[#FDECEC] text-[#D80B0B]"
                  : "text-[#071D3A] hover:bg-[#F5F7FB]"
              }`}
            >
              {t(section.label)}
              <ChevronDown
                className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
              />
              {isOpen && (
                <span className="absolute inset-x-2.5 -bottom-1.5 h-[3px] rounded-full bg-[#D80B0B]" />
              )}
            </button>

            <AnimatePresence>
              {isOpen && (
                <motion.div
                  variants={panelVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="absolute inset-x-0 top-full mx-auto max-w-[calc(100vw-2rem)] pt-2"
                  style={{ width: section.width }}
                >
                  <Panel section={section} onClose={() => setOpenKey(null)} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </nav>
  );
}
