"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export const FINANCIAL_CURRENCIES = [
  { code: "USD", name: "US Dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British Pound" },
  { code: "CHF", name: "Swiss Franc" },
  { code: "INR", name: "Indian Rupee" },
  { code: "NOK", name: "Norwegian Krone" },
  { code: "CAD", name: "Canadian Dollar" },
  { code: "AUD", name: "Australian Dollar" },
  { code: "JPY", name: "Japanese Yen" },
  { code: "CNY", name: "Chinese Yuan" },
  { code: "SGD", name: "Singapore Dollar" },
  { code: "SEK", name: "Swedish Krona" },
  { code: "DKK", name: "Danish Krone" },
  { code: "PLN", name: "Polish Zloty" },
  { code: "ZAR", name: "South African Rand" },
] as const;

export type FinancialCurrencyCode = (typeof FINANCIAL_CURRENCIES)[number]["code"];

type RatesCache = {
  date: string;
  savedAt: number;
  rates: Record<string, number>;
};

type FinancialMetricLike = {
  value: number | null;
  currency?: string;
  unit?: string;
} | null;

type CurrencyContextValue = {
  currency: FinancialCurrencyCode;
  setCurrency: (value: FinancialCurrencyCode) => void;
  rateDate: string | null;
  ratesLoading: boolean;
  ratesError: string | null;
  convertAmount: (value: number, fromCurrency?: string | null) => number | null;
  formatMoney: (value: number | null, fromCurrency?: string | null, options?: { maximumFractionDigits?: number; compact?: boolean }) => string;
  formatMetric: (metric: FinancialMetricLike, options?: { decimals?: number }) => string;
  formatMillions: (metric: FinancialMetricLike) => string;
};

const CURRENCY_KEY = "rivalmap:financial-display-currency:v1";
const RATES_KEY = "rivalmap:financial-fx-rates:v1";
const RATES_MAX_AGE = 6 * 60 * 60 * 1000;
const QUOTE_CODES = FINANCIAL_CURRENCIES.map((item) => item.code).filter((code) => code !== "EUR");

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

function isCurrency(value: string | null): value is FinancialCurrencyCode {
  return Boolean(value && FINANCIAL_CURRENCIES.some((item) => item.code === value));
}

function currencySymbol(code: string) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: code, maximumFractionDigits: 0 })
      .formatToParts(1)
      .find((part) => part.type === "currency")?.value ?? code + " ";
  } catch {
    return code + " ";
  }
}

export function FinancialCurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<FinancialCurrencyCode>("USD");
  const [rates, setRates] = useState<Record<string, number> | null>(null);
  const [rateDate, setRateDate] = useState<string | null>(null);
  const [ratesLoading, setRatesLoading] = useState(true);
  const [ratesError, setRatesError] = useState<string | null>(null);

  const setCurrency = useCallback((value: FinancialCurrencyCode) => {
    setCurrencyState(value);
    try {
      window.localStorage.setItem(CURRENCY_KEY, value);
    } catch {
      // The selected currency still works for the current session.
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    try {
      const savedCurrency = window.localStorage.getItem(CURRENCY_KEY);
      if (isCurrency(savedCurrency)) setCurrencyState(savedCurrency);

      const cached = window.localStorage.getItem(RATES_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as RatesCache;
        if (
          parsed &&
          parsed.rates &&
          parsed.date &&
          Date.now() - parsed.savedAt < RATES_MAX_AGE
        ) {
          setRates({ EUR: 1, ...parsed.rates });
          setRateDate(parsed.date);
          setRatesLoading(false);
        }
      }
    } catch {
      // Continue with a fresh rates request.
    }

    const loadRates = async () => {
      try {
        const response = await fetch(
          "https://api.frankfurter.dev/v2/rates?base=EUR&quotes=" + QUOTE_CODES.join(","),
          { headers: { Accept: "application/json" }, cache: "no-store" }
        );
        if (!response.ok) throw new Error("Exchange-rate service returned " + response.status);
        const rows = await response.json() as Array<{ date?: string; base?: string; quote?: string; rate?: number }>;
        if (!Array.isArray(rows) || rows.length === 0) throw new Error("No reference exchange rates were returned");

        const nextRates: Record<string, number> = { EUR: 1 };
        let latestDate: string | null = null;
        for (const row of rows) {
          if (row.quote && typeof row.rate === "number" && Number.isFinite(row.rate) && row.rate > 0) {
            nextRates[row.quote.toUpperCase()] = row.rate;
          }
          if (row.date && (!latestDate || row.date > latestDate)) latestDate = row.date;
        }
        for (const code of FINANCIAL_CURRENCIES.map((item) => item.code)) {
          if (nextRates[code] == null) throw new Error("Reference rate unavailable for " + code);
        }
        if (!latestDate) throw new Error("The exchange-rate response did not include an observation date");
        if (cancelled) return;

        setRates(nextRates);
        setRateDate(latestDate);
        setRatesError(null);
        setRatesLoading(false);
        try {
          window.localStorage.setItem(RATES_KEY, JSON.stringify({
            date: latestDate,
            savedAt: Date.now(),
            rates: nextRates,
          } satisfies RatesCache));
        } catch {
          // Rates remain available in memory for this session.
        }
      } catch (error) {
        if (cancelled) return;
        setRatesError(error instanceof Error ? error.message : "Could not load exchange rates");
        setRatesLoading(false);
      }
    };

    void loadRates();
    return () => { cancelled = true; };
  }, []);

  const convertAmount = useCallback((value: number, fromCurrency?: string | null) => {
    const from = (fromCurrency || currency).toUpperCase();
    if (from === currency) return value;
    if (!rates) return null;
    const fromRate = rates[from];
    const targetRate = rates[currency];
    if (!fromRate || !targetRate) return null;
    return value / fromRate * targetRate;
  }, [currency, rates]);

  const formatMoney = useCallback((
    value: number | null,
    fromCurrency?: string | null,
    options: { maximumFractionDigits?: number; compact?: boolean } = {}
  ) => {
    if (value == null || !Number.isFinite(value)) return "—";
    const from = (fromCurrency || currency).toUpperCase();
    const converted = convertAmount(value, from);
    const displayCode = converted == null ? from : currency;
    const amount = converted == null ? value : converted;
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: displayCode,
        notation: options.compact === false ? "standard" : "compact",
        maximumFractionDigits: options.maximumFractionDigits ?? (options.compact === false ? 2 : 2),
      }).format(amount);
    } catch {
      return currencySymbol(displayCode) + amount.toLocaleString("en-US", { maximumFractionDigits: options.maximumFractionDigits ?? 2 });
    }
  }, [convertAmount, currency]);

  const formatMetric = useCallback((metric: FinancialMetricLike, options?: { decimals?: number }) => {
    if (metric?.unit === "count") return metric.value?.toLocaleString("en-US") ?? "—";
    if (metric?.unit === "per_share") return formatMoney(metric.value, metric.currency, {compact:false}) + " / share";
    if (!metric || metric.value == null) return "—";
    const original = metric.currency || currency;
    const converted = convertAmount(metric.value, original);
    const code = converted == null ? original : currency;
    const amount = converted == null ? metric.value : converted;
    const decimals = options?.decimals ?? 1;
    const isBillions = Math.abs(amount) >= 1000;
    const scaled = isBillions ? amount / 1000 : amount;
    const suffix = isBillions ? "B" : "M";
    return currencySymbol(code) + scaled.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals,
    }) + suffix;
  }, [convertAmount, currency]);

  const formatMillions = useCallback((metric: FinancialMetricLike) => {
    if (!metric || metric.value == null) return "—";
    const original = metric.currency || currency;
    const converted = convertAmount(metric.value, original);
    const code = converted == null ? original : currency;
    const amount = converted == null ? metric.value : converted;
    return currencySymbol(code) + amount.toLocaleString("en-US", { maximumFractionDigits: 1 }) + "M";
  }, [convertAmount, currency]);

  const value = useMemo<CurrencyContextValue>(() => ({
    currency,
    setCurrency,
    rateDate,
    ratesLoading,
    ratesError,
    convertAmount,
    formatMoney,
    formatMetric,
    formatMillions,
  }), [currency, setCurrency, rateDate, ratesLoading, ratesError, convertAmount, formatMoney, formatMetric, formatMillions]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useFinancialCurrency() {
  const value = useContext(CurrencyContext);
  if (!value) throw new Error("useFinancialCurrency must be used inside FinancialCurrencyProvider");
  return value;
}
