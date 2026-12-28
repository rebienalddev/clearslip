export const CURRENCIES = {
  PHP: { code: "PHP", symbol: "₱", locale: "en-PH", label: "PHP (₱)" },
  USD: { code: "USD", symbol: "$", locale: "en-US", label: "USD ($)" },
  EUR: { code: "EUR", symbol: "€", locale: "de-DE", label: "EUR (€)" },
  GBP: { code: "GBP", symbol: "£", locale: "en-GB", label: "GBP (£)" },
  SGD: { code: "SGD", symbol: "S$", locale: "en-SG", label: "SGD (S$)" },
  AUD: { code: "AUD", symbol: "A$", locale: "en-AU", label: "AUD (A$)" },
};

export const PAYMENT_PRESETS = {
  gcash: {
    id: "gcash",
    label: "GCash",
    accountLabel: "GCash mobile number",
    placeholder: "09XX XXX XXXX",
  },
  maya: {
    id: "maya",
    label: "Maya",
    accountLabel: "Maya mobile number",
    placeholder: "09XX XXX XXXX",
  },
  bpi: {
    id: "bpi",
    label: "BPI",
    accountLabel: "BPI account number",
    placeholder: "XXXX-XXXX-XX",
  },
  bdo: {
    id: "bdo",
    label: "BDO",
    accountLabel: "BDO account number",
    placeholder: "XXXX XXXX XXXX",
  },
  unionbank: {
    id: "unionbank",
    label: "UnionBank",
    accountLabel: "UnionBank account number",
    placeholder: "XXXX XXXX XXXX",
  },
  wise: {
    id: "wise",
    label: "Wise",
    accountLabel: "Wise email or account",
    placeholder: "name@email.com",
  },
  paypal: {
    id: "paypal",
    label: "PayPal",
    accountLabel: "PayPal email",
    placeholder: "name@email.com",
  },
  custom: {
    id: "custom",
    label: "Custom",
    accountLabel: "Account number or handle",
    placeholder: "Account details",
  },
};

export function round2(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function formatMoney(amount, currencyCode) {
  const currency = CURRENCIES[currencyCode] || CURRENCIES.PHP;
  const value = round2(amount);
  const sign = value < 0 ? "−" : "";
  try {
    const number = new Intl.NumberFormat(currency.locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Math.abs(value));
    if (currency.code === "EUR") {
      return `${sign}${number}\u00a0${currency.symbol}`;
    }
    return `${sign}${currency.symbol}${number}`;
  } catch {
    return `${sign}${currency.symbol}${Math.abs(value).toFixed(2)}`;
  }
}

export function formatDate(iso, currencyCode) {
  if (!iso) return "—";
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  const locale = (CURRENCIES[currencyCode] || CURRENCIES.PHP).locale;
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysISO(iso, days) {
  const date = iso ? new Date(`${iso}T00:00:00`) : new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function lineAmount(item) {
  return round2(toNumber(item.qty) * toNumber(item.rate));
}

/**
 * Discount applies to subtotal.
 * VAT / Tax applies to the net amount after discount.
 * PH EWT is withheld on professional fees exclusive of VAT
 * (net after discount) and subtracted from the amount due.
 * Deposit split is computed from the grand total.
 */
export function calculate(draft) {
  const items = Array.isArray(draft.items) ? draft.items : [];
  const lines = items.map((item) => ({
    ...item,
    amount: lineAmount(item),
  }));

  const subtotal = round2(lines.reduce((sum, line) => sum + line.amount, 0));

  let discountAmount = 0;
  if (draft.discountEnabled) {
    const value = Math.max(0, toNumber(draft.discountValue));
    if (draft.discountType === "flat") {
      discountAmount = round2(Math.min(value, subtotal));
    } else {
      discountAmount = round2(subtotal * (Math.min(value, 100) / 100));
    }
  }

  const net = round2(Math.max(0, subtotal - discountAmount));

  let taxAmount = 0;
  const taxRate = Math.max(0, toNumber(draft.taxRate));
  if (draft.taxEnabled) {
    taxAmount = round2(net * (taxRate / 100));
  }

  const totalBeforeEwt = round2(net + taxAmount);

  let ewtAmount = 0;
  const ewtRate = Math.max(0, toNumber(draft.ewtRate));
  if (draft.ewtEnabled) {
    ewtAmount = round2(net * (ewtRate / 100));
  }

  const grandTotal = round2(Math.max(0, totalBeforeEwt - ewtAmount));

  let depositDue = 0;
  let balanceDue = 0;
  const depositPercent = Math.min(100, Math.max(0, toNumber(draft.depositPercent)));
  if (draft.depositEnabled) {
    depositDue = round2(grandTotal * (depositPercent / 100));
    balanceDue = round2(grandTotal - depositDue);
  }

  return {
    lines,
    subtotal,
    discountAmount,
    net,
    taxAmount,
    taxRate,
    totalBeforeEwt,
    ewtAmount,
    ewtRate,
    grandTotal,
    depositPercent,
    depositDue,
    balanceDue,
  };
}

export function maskLicense(key) {
  const raw = String(key || "").trim();
  if (!raw) return "";
  if (raw.length <= 8) return `${raw.slice(0, 2)}••••${raw.slice(-2)}`;
  return `${raw.slice(0, 4)}••••••••${raw.slice(-4)}`;
}

export function isConfiguredProductId(productId) {
  const id = String(productId || "").trim();
  if (!id) return false;
  if (/^YOUR_/i.test(id)) return false;
  if (/placeholder/i.test(id)) return false;
  return true;
}
