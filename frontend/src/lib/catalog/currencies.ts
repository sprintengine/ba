import { currencyNames } from "@/lib/copy/services";

/** Currencies a business can pick, in picker order (the backend accepts any ISO 4217 code). */
export const CURRENCIES: readonly { code: string; name: string }[] = [
  { code: "EUR", name: currencyNames.EUR },
  { code: "GBP", name: currencyNames.GBP },
  { code: "USD", name: currencyNames.USD },
  { code: "CAD", name: currencyNames.CAD },
  { code: "AUD", name: currencyNames.AUD },
  { code: "NZD", name: currencyNames.NZD },
  { code: "CHF", name: currencyNames.CHF },
  { code: "SEK", name: currencyNames.SEK },
  { code: "NOK", name: currencyNames.NOK },
  { code: "DKK", name: currencyNames.DKK },
  { code: "PLN", name: currencyNames.PLN },
  { code: "CZK", name: currencyNames.CZK },
];
