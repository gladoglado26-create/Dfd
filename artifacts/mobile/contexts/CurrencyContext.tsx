import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

import { CURRENCIES, formatPrice, supabase } from "@/lib/supabase";

type ExchangeRates = Record<string, number>;

type CurrencyContextType = {
  userCurrency: string;
  setUserCurrency: (code: string) => Promise<void>;
  rates: ExchangeRates;
  formatInUserCurrency: (amount: number, fromCurrency: string) => string;
  formatBoth: (amount: number, fromCurrency: string) => { original: string; converted: string | null };
  supportedCurrencies: typeof CURRENCIES;
};

const CurrencyContext = createContext<CurrencyContextType | null>(null);

const STORAGE_KEY = "@sellora_currency";

const FALLBACK_RATES: ExchangeRates = {
  USD: 1, EUR: 0.92, GBP: 0.79, KES: 129.5, UGX: 3720, NGN: 1540,
  ZAR: 18.6, AED: 3.67, INR: 83.2, CAD: 1.36, AUD: 1.53,
  JPY: 149.5, GHS: 12.1, TZS: 2520, EGP: 30.9, MAD: 10.1,
  CNY: 7.24, BRL: 4.97, MXN: 17.2, SGD: 1.34, CHF: 0.88,
  SEK: 10.4, NOK: 10.6, DKK: 6.88, PLN: 3.97, CZK: 23.2,
  HUF: 358, RON: 4.57, BGN: 1.80, HRK: 6.93, RSD: 107.5,
  TRY: 32.1, RUB: 91.5, UAH: 37.8, IDR: 15600, PHP: 56.4,
  THB: 35.1, VND: 24000, MYR: 4.72, BDT: 109.5, PKR: 278,
  LKR: 322, NPR: 133, QAR: 3.64, SAR: 3.75, KWD: 0.307,
  BHD: 0.376, OMR: 0.385, JOD: 0.709, ILS: 3.73,
};

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [userCurrency, setUserCurrencyState] = useState("USD");
  const [rates, setRates] = useState<ExchangeRates>(FALLBACK_RATES);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored && CURRENCIES[stored]) setUserCurrencyState(stored);
    });
    fetchRates();
  }, []);

  const fetchRates = async () => {
    try {
      const { data } = await supabase
        .from("exchange_rates")
        .select("currency_code, rate_to_usd")
        .limit(200);
      if (data && data.length > 0) {
        const fresh: ExchangeRates = { USD: 1 };
        for (const row of data) {
          if (row.currency_code && row.rate_to_usd) {
            fresh[row.currency_code] = 1 / Number(row.rate_to_usd);
          }
        }
        setRates((prev) => ({ ...prev, ...fresh }));
      }
    } catch {
      // use fallback rates
    }
  };

  const setUserCurrency = useCallback(async (code: string) => {
    await AsyncStorage.setItem(STORAGE_KEY, code);
    setUserCurrencyState(code);
  }, []);

  const convertAmount = useCallback(
    (amount: number, fromCurrency: string): number => {
      if (fromCurrency === userCurrency) return amount;
      const fromRate = rates[fromCurrency] ?? 1;
      const toRate = rates[userCurrency] ?? 1;
      const usdAmount = amount / fromRate;
      return usdAmount * toRate;
    },
    [rates, userCurrency]
  );

  const formatInUserCurrency = useCallback(
    (amount: number, fromCurrency: string): string => {
      const converted = convertAmount(amount, fromCurrency);
      return formatPrice(converted, userCurrency);
    },
    [convertAmount, userCurrency]
  );

  const formatBoth = useCallback(
    (amount: number, fromCurrency: string): { original: string; converted: string | null } => {
      const original = formatPrice(amount, fromCurrency);
      if (fromCurrency === userCurrency) return { original, converted: null };
      const converted = formatInUserCurrency(amount, fromCurrency);
      return { original, converted };
    },
    [formatInUserCurrency, userCurrency]
  );

  return (
    <CurrencyContext.Provider value={{ userCurrency, setUserCurrency, rates, formatInUserCurrency, formatBoth, supportedCurrencies: CURRENCIES }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error("useCurrency must be used inside CurrencyProvider");
  return ctx;
}
