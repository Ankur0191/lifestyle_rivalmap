"use client";

import { useId } from "react";
import { ChevronDown, CircleDollarSign, LoaderCircle } from "lucide-react";
import { FINANCIAL_CURRENCIES, useFinancialCurrency } from "@/lib/financial-currency/FinancialCurrencyContext";

export default function GlobalFinancialCurrencyBar() {
  const { currency, setCurrency, rateDate, ratesLoading, ratesError } = useFinancialCurrency();
  const hintId = useId();
  const rateStatus = ratesLoading ? "Loading reference exchange rates" : ratesError ? "Reference exchange rates unavailable" : rateDate ? "Frankfurter reference rates · " + rateDate : "Reference exchange rates";
  return (
    <label title={"Financial display currency: " + currency + " · " + rateStatus}
      className="relative inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg border border-transparent px-1.5 text-slate-100 hover:border-[#38516F] hover:bg-[#1A2E48] focus-within:ring-2 focus-within:ring-blue-300 sm:gap-1.5 sm:px-2">
      {ratesLoading ? <LoaderCircle className="size-[18px] shrink-0 animate-spin" aria-hidden="true"/> : <CircleDollarSign className="size-[18px] shrink-0" aria-hidden="true"/>}
      <span className="hidden text-xs font-bold tabular-nums sm:inline">{currency}</span>
      <ChevronDown className="hidden size-3 shrink-0 text-slate-300 sm:block" aria-hidden="true"/>
      <select aria-label="Financial display currency" aria-describedby={hintId} value={currency} onChange={e=>setCurrency(e.target.value as typeof currency)}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
        {FINANCIAL_CURRENCIES.map(item=><option key={item.code} value={item.code}>{item.code} · {item.name}</option>)}
      </select>
      <span id={hintId} className="sr-only" role="status">{rateStatus}</span>
    </label>
  );
}
