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

// What may sit between the digits of one number. The last two classes cover
// invisible characters, some of which are stripped before storage and would
// otherwise rejoin a number after it had been checked.
const JOINER = String.raw`[\s.()\[\]{}_·*\u2212\p{Pd}\p{C}\p{Default_Ignorable_Code_Point}]`;
// Slash and comma join two groups of four only, so dates and amounts survive.
const PAIR_JOINER = String.raw`(?<=(?<!\p{Nd})\p{Nd}{4})[/,](?=\p{Nd}{4}(?!\p{Nd}))`;
const NUMBER_RUN = new RegExp(
  String.raw`[+(\[{]{0,2}\p{Nd}(?:(?:${JOINER}|${PAIR_JOINER})*\p{Nd})*`,
  "gu",
);
const UUID =
  /(?<![\da-f])[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}(?![\da-f])/gi;
const DATE_SHAPE = /(?<!\d)(\d{1,4})([-./])(\d{1,2})\2(\d{1,4})(?!\d)/g;

const within = (value: string, max: number) =>
  Number(value) >= 1 && Number(value) <= max;

/** A real month and day, with the year first or last. */
function isPlainDate([, first, , month, last]: RegExpExecArray): boolean {
  const [year, day] = first!.length === 4 ? [first!, last!] : [last!, first!];
  return /^(?:19|20)\d\d$/.test(year) && within(month!, 12) && within(day, 31);
}

const CLOSERS: Partial<Record<string, string>> = {
  "(": ")",
  "[": "]",
  "{": "}",
};

function redactRuns(text: string): string {
  return text.replace(NUMBER_RUN, (run) => {
    const digits = run.match(/\p{Nd}/gu)!.length;
    // Past 15 digits it is one unbroken reference, or several numbers in a row.
    if (digits < 8 || (digits > 15 && !/\P{Nd}/u.test(run))) return run;
    // A bracket opened around the number belongs to the sentence.
    const closer = CLOSERS[run.charAt(0)];
    const bracket = closer && !run.includes(closer) ? run.charAt(0) : "";
    return `${bracket}[phone removed]`;
  });
}

/**
 * Removes every phone-like number (8 to 15 digits, in any script) from free
 * text, entirely, for text that is kept or shown, such as an audit reason.
 * Plain dates and UUIDs are left alone.
 */
export function redactPhones(text: string): string {
  const kept = [
    ...text.matchAll(UUID),
    ...[...text.matchAll(DATE_SHAPE)].filter(isPlainDate),
  ].sort((a, b) => a.index - b.index);
  let out = "";
  let end = 0;
  for (const span of kept) {
    if (span.index < end) continue;
    out += redactRuns(text.slice(end, span.index)) + span[0];
    end = span.index + span[0].length;
  }
  return out + redactRuns(text.slice(end));
}
