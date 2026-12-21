import assertString from './util/assertString';

// nano_ (or the legacy xrb_), then 60 characters of Nano's base32 alphabet,
// which has no 0, 2, l or v. The first character of the 256-bit public key
// is 1 or 3, because the encoding starts with 4 zero bits.
const nanoAddress = /^(nano|xrb)_[13][13-9a-km-uw-z]{59}$/;

export default function isNanoAddress(str) {
  assertString(str);
  return nanoAddress.test(str);
}
