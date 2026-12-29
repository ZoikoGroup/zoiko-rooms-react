"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import type { PillOption } from "@/lib/nav-data";

type FooterPillDropdownProps = {
  storageKey: string;
  options: PillOption[];
  ariaLabel: string;
  icon: LucideIcon;
  className?: string;
  showCode?: boolean;
  onSelect?: (code: string) => void;
  value?: string;
};

export default function FooterPillDropdown({
  storageKey,
  options,
  ariaLabel,
  icon: Icon,
  className = "",
  showCode = false,
  onSelect,
  value,
}: FooterPillDropdownProps) {
  const [internalSelected, setInternalSelected] = useState(options[0].code);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = value ?? internalSelected;

  useEffect(() => {
    if (value !== undefined) return;
    const stored = window.localStorage.getItem(storageKey);
    if (stored && options.some((option) => option.code === stored)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from localStorage
      setInternalSelected(stored);
      onSelect?.(stored);
    } else {
      onSelect?.(options[0].code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleSelect(code: string) {
    if (value === undefined) setInternalSelected(code);
    setOpen(false);
    window.localStorage.setItem(storageKey, code);
    onSelect?.(code);
  }

  const current =
    options.find((option) => option.code === selected) ?? options[0];

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
        className="flex h-11 w-full items-center justify-between gap-2.5 px-[15px] text-sm font-medium text-white transition-colors hover:bg-white/[0.08]"
      >
        <span className="flex items-center gap-2.5 whitespace-nowrap">
          <Icon className="h-[17px] w-[17px]" strokeWidth={1.8} />
          {showCode ? current.code : current.label}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute bottom-auto left-0 top-full z-50 mt-2 w-48 rounded-xl border border-white/10 bg-[#0B2547] py-1 shadow-lg sm:left-auto sm:right-0"
        >
          {options.map((option) => (
            <button
              key={option.code}
              type="button"
              role="option"
              aria-selected={option.code === selected}
              onClick={() => handleSelect(option.code)}
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm text-white/80 hover:bg-white/10"
            >
              {option.label}
              {option.code === selected && (
                <Check className="h-3.5 w-3.5 text-[#D80B0B]" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
