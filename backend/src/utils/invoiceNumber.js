// Receipt numbers look like FR-260508-JH: "FR", the order date as YYMMDD (UK
// time), then the customer's initials. There is deliberately no running count
// in them, so a receipt never tells a customer how many orders came before.

const UK_DATE = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  year: "2-digit",
  month: "2-digit",
  day: "2-digit",
});

// "Zoë" -> "ZOE", "O'Brien" -> "OBRIEN", a name in a non-Latin script -> ""
const lettersOnly = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[^A-Za-z]/g, "")
    .toUpperCase();

/**
 * Two letters that stand for the customer: first and last name initials, or
 * the first two letters when there is only one name. With no usable name it
 * falls back to the email address, then to "XX".
 */
function initialsFor(name, email) {
  const words = String(name ?? "")
    .split(/\s+/)
    .map(lettersOnly)
    .filter(Boolean);
  if (words.length >= 2) return words[0][0] + words[words.length - 1][0];
  if (words.length === 1) return words[0].slice(0, 2);

  const fromEmail = lettersOnly(String(email ?? "").split("@")[0]);
  return fromEmail.slice(0, 2) || "XX";
}

/** FR-YYMMDD-XX for this customer and date, before any clash is resolved. */
function invoiceNumberBase({ name, email, date = new Date() }) {
  const parts = {};
  for (const { type, value } of UK_DATE.formatToParts(date)) {
    parts[type] = value;
  }
  return `FR-${parts.year}${parts.month}${parts.day}-${initialsFor(name, email)}`;
}

/**
 * Two customers with the same initials on the same day would otherwise share
 * a number, so the second gets FR-260508-JH-2, the third -3, and so on.
 *
 * @param {string} base      from invoiceNumberBase
 * @param {string[]} taken   receipt numbers already used that start with base
 */
function pickInvoiceNumber(base, taken) {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

module.exports = { initialsFor, invoiceNumberBase, pickInvoiceNumber };
