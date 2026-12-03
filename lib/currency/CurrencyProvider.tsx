"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type CurrencyCode = "USD" | "EUR" | "GBP";

const STORAGE_KEY = "zoiko-currency";
const CURRENCY_CODES: CurrencyCode[] = ["USD", "EUR", "GBP"];

const CURRENCY_CONFIG: Record<CurrencyCode, { symbol: string; rateFromUsd: number }> = {
  USD: { symbol: "$", rateFromUsd: 1 },
  EUR: { symbol: "€", rateFromUsd: 0.92 },
  GBP: { symbol: "£", rateFromUsd: 0.79 },
};

function isCurrencyCode(value: string): value is CurrencyCode {
  return (CURRENCY_CODES as string[]).includes(value);
}

type CurrencyContextValue = {
  currency: CurrencyCode;
  setCurrency: (code: string) => void;
  formatPrice: (usdAmount: number, suffix?: string) => string;
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("USD");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored && isCurrencyCode(stored)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from localStorage on mount, not a render loop
      setCurrencyState(stored);
    }
  }, []);

  const setCurrency = useCallback((code: string) => {
    if (!isCurrencyCode(code)) return;
    setCurrencyState(code);
    window.localStorage.setItem(STORAGE_KEY, code);
  }, []);

  const formatPrice = useCallback(
    (usdAmount: number, suffix = "") => {
      const { symbol, rateFromUsd } = CURRENCY_CONFIG[currency];
      const converted = Math.round(usdAmount * rateFromUsd);
      return `${symbol}${converted.toLocaleString("en-US")}${suffix}`;
    },
    [currency],
  );

  const value = useMemo(
    () => ({ currency, setCurrency, formatPrice }),
    [currency, setCurrency, formatPrice],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error("useCurrency must be used within a CurrencyProvider");
  return context;
}
