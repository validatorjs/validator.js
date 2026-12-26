import assertString from './util/assertString';

export default function isWhitelisted(str, chars) {
  assertString(str);
  const allowed = new Set(chars);
  for (const char of str) {
    if (!allowed.has(char)) {
      return false;
    }
  }
  return true;
}
