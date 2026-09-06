/**
 * FastKesh Shared Currency & Number Utilities
 *
 * Single source of truth for all currency display across Admin, Merchant, and Agent portals.
 * Import via: import { fmtUSD, fmtBDT, ... } from '@fastkesh/shared/utils.js'
 *
 * DISPLAY CONVENTION — USD first, BDT second, everywhere.
 * Wherever a monetary value is shown, USD ($) is the primary figure and the local
 * currency (৳ BDT) is the secondary "≈ ৳…" hint beneath or beside it. Use
 * `usdWithBdtHint()` for the canonical pairing. In labelled two-column layouts the
 * USD column comes first. The only exception is a value that is genuinely native to
 * the local currency (e.g. an agent's operational cash float, a raw wallet-SMS
 * sighting) — those show ৳ primary with an `≈ $` hint, and their column still
 * follows any USD column.
 */

/**
 * Platform FX reference rate — BDT per 1 USD.
 * This is the UI display/estimation rate only. Actual swap rates come from the backend FX table.
 * Update this when BNB adjusts its managed rate band.
 */
export const FK_FX_RATE = 112.5;

// ── Core number formatter ────────────────────────────────────────────────────

/**
 * Format a plain number with 2 decimal places and thousands separators.
 * Handles null/undefined/NaN gracefully.
 *
 * @param {number|string|null} n
 * @param {number} [decimals=2]
 * @returns {string}  e.g. "1,234.56"
 */
export const fmt = (n, decimals = 2) => {
  const v = parseFloat(n);
  if (n == null || isNaN(v)) return (0).toFixed(decimals);
  return v.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

// ── Currency formatters ──────────────────────────────────────────────────────

/**
 * Format a USD amount.
 * @param {number|string|null} n
 * @returns {string}  e.g. "$1,234.56"
 */
export const fmtUSD = (n) => `$${fmt(n)}`;

/**
 * Format a BDT (Bangladeshi Taka) amount.
 * Always uses the ৳ symbol — never the text "BDT".
 * @param {number|string|null} n
 * @returns {string}  e.g. "৳1,234.56"
 */
export const fmtBDT = (n) => `৳${fmt(n)}`;

/**
 * Format an amount dynamically based on currency code.
 * @param {number|string|null} n
 * @param {string} currency  e.g. "USD" or "BDT"
 * @returns {string}  e.g. "$1,234.56" or "৳1,234.56"
 */
export const fmtCurrency = (n, currency) => {
  switch ((currency || '').toUpperCase()) {
    case 'BDT': return fmtBDT(n);
    case 'USD': return fmtUSD(n);
    default:    return `${fmt(n)} ${currency || ''}`.trim();
  }
};

// ── FX conversion helpers ────────────────────────────────────────────────────

/**
 * Convert a USD amount to BDT using the platform reference rate.
 * @param {number|string|null} usd
 * @param {number} [rate=FK_FX_RATE]
 * @returns {number}
 */
export const usdToBdt = (usd, rate = FK_FX_RATE) => {
  const v = parseFloat(usd);
  return isNaN(v) ? 0 : v * rate;
};

/**
 * Convert a BDT amount to USD using the platform reference rate.
 * @param {number|string|null} bdt
 * @param {number} [rate=FK_FX_RATE]
 * @returns {number}
 */
export const bdtToUsd = (bdt, rate = FK_FX_RATE) => {
  const v = parseFloat(bdt);
  return isNaN(v) ? 0 : v / rate;
};

/**
 * Format a USD amount with a BDT equivalent hint below it.
 * Returns an object for use in JSX:  { primary: "$1,234.56", hint: "≈ ৳138,888.75" }
 * @param {number|string|null} usd
 * @param {number} [rate=FK_FX_RATE]
 */
export const usdWithBdtHint = (usd, rate = FK_FX_RATE) => ({
  primary: fmtUSD(usd),
  hint: `≈ ${fmtBDT(usdToBdt(usd, rate))}`,
});

/**
 * Format a BDT amount with a USD equivalent hint below it.
 * @param {number|string|null} bdt
 * @param {number} [rate=FK_FX_RATE]
 */
export const bdtWithUsdHint = (bdt, rate = FK_FX_RATE) => ({
  primary: fmtBDT(bdt),
  hint: `≈ ${fmtUSD(bdtToUsd(bdt, rate))}`,
});

// ── Percentage / misc ────────────────────────────────────────────────────────

/**
 * Format a percentage with sign for trend display.
 * @param {number|string|null} n
 * @param {number} [decimals=1]
 * @returns {string}  e.g. "+12.5%" or "-3.2%"
 */
export const fmtPct = (n, decimals = 1) => {
  const v = parseFloat(n);
  if (isNaN(v)) return '0.0%';
  return (v >= 0 ? '+' : '') + v.toFixed(decimals) + '%';
};

/**
 * Format a whole number (no decimals) for counts, volumes.
 * @param {number|string|null} n
 * @returns {string}  e.g. "12,345"
 */
export const fmtCount = (n) => {
  const v = parseFloat(n);
  return isNaN(v) ? '0' : Math.floor(v).toLocaleString('en-US');
};
