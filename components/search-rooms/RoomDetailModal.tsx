"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import { EvidenceBadge } from "@/components/ui";
import { NaturalImage } from "@/components/find-a-room/NaturalImage";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useCurrency } from "@/lib/currency/CurrencyProvider";
import type { Room } from "./data";

type RoomDetailModalProps = {
  room: Room | null;
  onClose: () => void;
  platformUrl: string;
};

export function RoomDetailModal({ room, onClose, platformUrl }: RoomDetailModalProps) {
  const { t } = useLanguage();
  const { formatPrice } = useCurrency();

  useEffect(() => {
    if (!room) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [room, onClose]);

  return (
    <AnimatePresence>
      {room && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={t(room.title)}
            className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[#E9E0D3] bg-white shadow-xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label={t("Close")}
              className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-brand-navy shadow-sm transition-colors hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="max-h-60 w-full overflow-hidden">
              <NaturalImage src={room.image} alt={t(room.title)} />
            </div>

            <div className="flex flex-col gap-3 p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-heading text-xl font-semibold text-brand-navy">
                  {formatPrice(room.price, "/month")}
                  <span className="ml-2 font-sans text-sm font-normal text-neutral-400">
                    {t(room.priceNote)}
                  </span>
                </p>
                <EvidenceBadge label={t(room.statusLabel)} tone={room.statusTone} variant="outline" />
              </div>

              <h2 className="font-heading text-lg font-medium text-brand-navy">{t(room.title)}</h2>
              <p className="text-sm text-neutral-600">{t(room.facts)}</p>

              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                <span>
                  {t("Stay length")}: {room.stayLength} {t("months")}
                </span>
                {room.accessible && <span>· {t("Step-free access")}</span>}
              </div>

              <EvidenceBadge label={t(room.evidenceLabel)} tone={room.evidenceTone} variant="outline" className="w-fit" />

              <div className="mt-3 flex flex-wrap items-center justify-end gap-3 border-t border-[#E9E0D3] pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full border border-[#E9E0D3] px-4 py-2 text-xs font-semibold text-brand-navy transition-colors hover:bg-brand-cream"
                >
                  {t("Close")}
                </button>
                <a
                  href={`${platformUrl}/find-a-room`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand-navy px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-navy-dark"
                >
                  {t("Continue to listing")}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
