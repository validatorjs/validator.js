/* eslint-disable no-bitwise */

import assertString from './util/assertString';
import sha256 from './util/sha256';

const bech32 = /^(bc1|tb1|bc1p|tb1p)[ac-hj-np-z02-9]{39,58}$/;
const base58 = /^(1|2|3|m)[A-HJ-NP-Za-km-z1-9]{25,39}$/;

const bech32Charset = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const bech32Generators = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
const bech32mConstant = 0x2bc830a3;
const base58Alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const validBase58Versions = [0x00, 0x05, 0x6f, 0xc4];

function bech32Polymod(values) {
  let checksum = 1;

  values.forEach((value) => {
    const top = checksum >>> 25;
    checksum = ((checksum & 0x1ffffff) << 5) ^ value;

    for (let i = 0; i < 5; i++) {
      if ((top >>> i) & 1) {
        checksum ^= bech32Generators[i];
      }
    }
  });

  return checksum;
}

function bech32HrpExpand(hrp) {
  const expanded = [];

  for (let i = 0; i < hrp.length; i++) {
    expanded.push(hrp.charCodeAt(i) >>> 5);
  }
  expanded.push(0);
  for (let i = 0; i < hrp.length; i++) {
    expanded.push(hrp.charCodeAt(i) & 31);
  }

  return expanded;
}

function isValidBech32Address(str) {
  const hrp = str.slice(0, 2);
  const data = str.slice(3).split('').map(char => bech32Charset.indexOf(char));

  if (data[0] > 16) {
    return false;
  }

  const checksum = bech32Polymod(bech32HrpExpand(hrp).concat(data));
  return data[0] === 0 ? checksum === 1 : checksum === bech32mConstant;
}

function decodeBase58(str) {
  const bytes = [0];

  for (let i = 0; i < str.length; i++) {
    let carry = base58Alphabet.indexOf(str[i]);

    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }

    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }

  let leadingZeroes = 0;
  while (str[leadingZeroes] === '1') {
    leadingZeroes += 1;
  }

  const decoded = [];
  for (let i = 0; i < leadingZeroes; i++) {
    decoded.push(0);
  }
  for (let i = bytes.length - 1; i >= 0; i--) {
    decoded.push(bytes[i]);
  }

  return decoded;
}

function isValidBase58CheckAddress(str) {
  const decoded = decodeBase58(str);

  if (decoded.length !== 25 || validBase58Versions.indexOf(decoded[0]) === -1) {
    return false;
  }

  const checksum = sha256(sha256(decoded.slice(0, 21)));
  for (let i = 0; i < 4; i++) {
    if (decoded[21 + i] !== checksum[i]) {
      return false;
    }
  }

  return true;
}

export default function isBtcAddress(str) {
  assertString(str);

  if (bech32.test(str)) {
    return isValidBech32Address(str);
  }
  if (base58.test(str)) {
    return isValidBase58CheckAddress(str);
  }
  return false;
}
