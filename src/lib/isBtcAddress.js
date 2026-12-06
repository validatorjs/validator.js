import assertString from './util/assertString';

const bech32 = /^(bc1|tb1|bc1p|tb1p)[ac-hj-np-z02-9]{39,58}$/;
const base58 = /^(1|2|3|m)[A-HJ-NP-Za-km-z1-9]{25,39}$/;

// BIP-173 / BIP-350. `1` is the separator and is not part of the data alphabet.
const BECH32_CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const BECH32_GENERATOR = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
const BECH32M_CONST = 0x2bc830a3;

const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

// SHA-256 round constants. Checksum math is bitwise by specification.
/* eslint-disable no-bitwise */
const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5,
  0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
  0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
  0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5,
  0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotr(x, n) {
  return ((x >>> n) | (x << (32 - n))) >>> 0;
}

function sha256(message) {
  const hash = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const bitLength = message.length * 8;
  const padded = message.slice();
  padded.push(0x80);
  while ((padded.length % 64) !== 56) {
    padded.push(0);
  }
  padded.push(0, 0, 0, 0);
  padded.push((bitLength >>> 24) & 0xff);
  padded.push((bitLength >>> 16) & 0xff);
  padded.push((bitLength >>> 8) & 0xff);
  padded.push(bitLength & 0xff);

  const words = new Array(64);
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let t = 0; t < 16; t++) {
      const i = offset + (t * 4);
      words[t] = (
        (padded[i] << 24) |
        (padded[i + 1] << 16) |
        (padded[i + 2] << 8) |
        padded[i + 3]
      ) >>> 0;
    }
    for (let t = 16; t < 64; t++) {
      const s0 = (
        rotr(words[t - 15], 7) ^ rotr(words[t - 15], 18) ^ (words[t - 15] >>> 3)
      ) >>> 0;
      const s1 = (
        rotr(words[t - 2], 17) ^ rotr(words[t - 2], 19) ^ (words[t - 2] >>> 10)
      ) >>> 0;
      words[t] = (words[t - 16] + s0 + words[t - 7] + s1) >>> 0;
    }

    let a = hash[0];
    let b = hash[1];
    let c = hash[2];
    let d = hash[3];
    let e = hash[4];
    let f = hash[5];
    let g = hash[6];
    let h = hash[7];
    for (let t = 0; t < 64; t++) {
      const s1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
      const ch = ((e & f) ^ ((~e) & g)) >>> 0;
      const temp1 = (h + s1 + ch + SHA256_K[t] + words[t]) >>> 0;
      const s0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (s0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    hash[0] = (hash[0] + a) >>> 0;
    hash[1] = (hash[1] + b) >>> 0;
    hash[2] = (hash[2] + c) >>> 0;
    hash[3] = (hash[3] + d) >>> 0;
    hash[4] = (hash[4] + e) >>> 0;
    hash[5] = (hash[5] + f) >>> 0;
    hash[6] = (hash[6] + g) >>> 0;
    hash[7] = (hash[7] + h) >>> 0;
  }

  const out = [];
  for (let i = 0; i < 8; i++) {
    out.push((hash[i] >>> 24) & 0xff);
    out.push((hash[i] >>> 16) & 0xff);
    out.push((hash[i] >>> 8) & 0xff);
    out.push(hash[i] & 0xff);
  }
  return out;
}

// Only called for strings the `base58` pattern accepted, so every character is in the alphabet.
function decodeBase58(str) {
  const digits = [0];
  for (let i = 0; i < str.length; i++) {
    let carry = BASE58_ALPHABET.indexOf(str[i]);
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] * 58;
      digits[j] = carry % 256;
      carry = Math.floor(carry / 256);
    }
    while (carry > 0) {
      digits.push(carry % 256);
      carry = Math.floor(carry / 256);
    }
  }

  let zeros = 0;
  while (zeros < str.length && str[zeros] === '1') {
    zeros += 1;
  }
  // A new digit is only pushed for a non-zero carry, so the top digit is never a stray zero.
  const high = digits.length - 1;
  const decoded = [];
  for (let i = 0; i < zeros; i++) {
    decoded.push(0);
  }
  for (let i = high; i >= 0; i--) {
    decoded.push(digits[i]);
  }
  return decoded;
}

function hasValidBase58Check(str) {
  // The `base58` pattern requires at least 26 characters, which decode to well over 4 bytes.
  const decoded = decodeBase58(str);
  const payload = decoded.slice(0, -4);
  const checksum = decoded.slice(-4);
  const hash = sha256(sha256(payload));
  for (let i = 0; i < 4; i++) {
    if (hash[i] !== checksum[i]) {
      return false;
    }
  }
  return true;
}

function bech32Polymod(values) {
  let chk = 1;
  for (let i = 0; i < values.length; i++) {
    const top = chk >>> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ values[i];
    for (let j = 0; j < 5; j++) {
      if (((top >>> j) & 1) !== 0) {
        chk ^= BECH32_GENERATOR[j];
      }
    }
  }
  return chk >>> 0;
}

// Only called for strings the `bech32` pattern accepted: at least 39 data characters, all in the
// bech32 alphabet, after a `bc1`/`tb1` prefix that holds the only `1`.
function hasValidBech32Checksum(address) {
  const separator = address.lastIndexOf('1');
  const hrp = address.slice(0, separator);
  const dataPart = address.slice(separator + 1);
  const data = [];
  for (let i = 0; i < dataPart.length; i++) {
    data.push(BECH32_CHARSET.indexOf(dataPart[i]));
  }

  const expanded = [];
  for (let i = 0; i < hrp.length; i++) {
    expanded.push(hrp.charCodeAt(i) >>> 5);
  }
  expanded.push(0);
  for (let i = 0; i < hrp.length; i++) {
    expanded.push(hrp.charCodeAt(i) & 31);
  }
  for (let i = 0; i < data.length; i++) {
    expanded.push(data[i]);
  }

  const spec = bech32Polymod(expanded);
  const version = data[0];
  if (version === 0) {
    return spec === 1;
  }
  return version >= 1 && version <= 16 && spec === BECH32M_CONST;
}
/* eslint-enable no-bitwise */

export default function isBtcAddress(str) {
  assertString(str);
  if (bech32.test(str)) {
    return hasValidBech32Checksum(str);
  }
  if (base58.test(str)) {
    return hasValidBase58Check(str);
  }
  return false;
}
