/** Format link Google Meet yang diterima: https://meet.google.com/abc-defg-hij */
export const MEET_LINK_PATTERN = /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/;

const MEET_CODE = /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/;

/**
 * Rapikan input mentor: trim, huruf kecil, buang query/hash (mis. `?authuser=0`),
 * lalu lengkapi `https://` atau `https://meet.google.com/` jika hanya sebagian yang ditempel.
 */
export function normalizeMeetLink(value: string): string {
  let result = value.trim().toLowerCase();
  if (result === "") return "";
  result = result.replace(/[?#].*$/, "").replace(/\/+$/, "");
  if (result.startsWith("meet.google.com/")) return `https://${result}`;
  if (MEET_CODE.test(result)) return `https://meet.google.com/${result}`;
  return result;
}

export const isValidMeetLink = (value: string) => MEET_LINK_PATTERN.test(value);

const randomLetters = (length: number) =>
  Array.from({ length }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join("");

/** Link Meet acak berformat valid (3-4-3 huruf) untuk uji coba UI; bukan room sungguhan. */
export const generateDummyMeetLink = () => `https://meet.google.com/${randomLetters(3)}-${randomLetters(4)}-${randomLetters(3)}`;
