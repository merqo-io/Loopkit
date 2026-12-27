/** SG mobile/local numbers start 3/6/8/9 and are 8 digits. Returns E.164 +65…. */
export function normalizePhone(
  raw: string,
): { ok: true; phone: string } | { ok: false } {
  const digits = raw.replace(/[^\d]/g, "");
  const local =
    digits.startsWith("65") && digits.length === 10 ? digits.slice(2) : digits;
  if (!/^[3689]\d{7}$/.test(local)) return { ok: false };
  return { ok: true, phone: `+65${local}` };
}

// Vendor-facing partial mask for dashboard lists: keeps the first 4 local
// digits, masks the rest. Format-tolerant ("+6591234567" or "91234567").
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 8) return phone;
  return `${digits.slice(-8, -4)} ****`;
}

// Slashes are left out, so a date written with them stays three short groups.
// `\p{C}` covers invisible characters, some of which are stripped before storage
// and would otherwise rejoin a number after it had been checked.
const NUMBER_RUN = /[+(]{0,2}\d(?:[\s.()\p{Pd}\p{C}]*\d)*/gu;
const DATE_SHAPE = /(?<!\d)(\d{1,4})([-./])(\d{1,2})\2(\d{1,4})(?!\d)/g;

const within = (value: string, max: number) =>
  Number(value) >= 1 && Number(value) <= max;

/** A real month and day, with the year first or last. */
function isPlainDate([, first, , month, last]: RegExpExecArray): boolean {
  const [year, day] = first!.length === 4 ? [first!, last!] : [last!, first!];
  return /^(?:19|20)\d\d$/.test(year) && within(month!, 12) && within(day, 31);
}

function redactRuns(text: string): string {
  return text.replace(NUMBER_RUN, (run) => {
    const digits = run.replace(/\D/g, "").length;
    // Past 15 digits it is one unbroken reference, or several numbers in a row.
    if (digits < 8 || (digits > 15 && !/\D/.test(run))) return run;
    // A bracket opened around the number belongs to the sentence.
    const bracket = run.startsWith("(") && !run.includes(")") ? "(" : "";
    return `${bracket}[phone removed]`;
  });
}

/**
 * Removes every phone-like number (8 to 15 digits) from free text, entirely,
 * for text that is kept, such as an audit reason. Plain dates are left alone.
 */
export function redactPhones(text: string): string {
  let out = "";
  let end = 0;
  for (const date of text.matchAll(DATE_SHAPE)) {
    if (!isPlainDate(date)) continue;
    out += redactRuns(text.slice(end, date.index)) + date[0];
    end = date.index + date[0].length;
  }
  return out + redactRuns(text.slice(end));
}
