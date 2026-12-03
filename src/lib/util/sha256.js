/* eslint-disable no-bitwise */

const initialHash = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];

const roundConstants = [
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

function rotateRight(value, bits) {
  return (value >>> bits) | (value << (32 - bits));
}

export default function sha256(bytes) {
  const message = bytes.slice();
  const bitLength = bytes.length * 8;
  const bitLengthHigh = Math.floor(bitLength / 0x100000000);
  const bitLengthLow = bitLength >>> 0;

  message.push(0x80);
  while (message.length % 64 !== 56) {
    message.push(0);
  }

  for (let i = 24; i >= 0; i -= 8) {
    message.push((bitLengthHigh >>> i) & 0xff);
  }
  for (let i = 24; i >= 0; i -= 8) {
    message.push((bitLengthLow >>> i) & 0xff);
  }

  const hash = initialHash.slice();
  const words = new Array(64);

  for (let block = 0; block < message.length; block += 64) {
    for (let i = 0; i < 16; i++) {
      const offset = block + (i * 4);
      words[i] = (message[offset] << 24)
        | (message[offset + 1] << 16)
        | (message[offset + 2] << 8)
        | message[offset + 3];
    }

    for (let i = 16; i < 64; i++) {
      const sigma0 = rotateRight(words[i - 15], 7)
        ^ rotateRight(words[i - 15], 18)
        ^ (words[i - 15] >>> 3);
      const sigma1 = rotateRight(words[i - 2], 17)
        ^ rotateRight(words[i - 2], 19)
        ^ (words[i - 2] >>> 10);
      words[i] = (words[i - 16] + sigma0 + words[i - 7] + sigma1) | 0;
    }

    let a = hash[0];
    let b = hash[1];
    let c = hash[2];
    let d = hash[3];
    let e = hash[4];
    let f = hash[5];
    let g = hash[6];
    let h = hash[7];

    for (let i = 0; i < 64; i++) {
      const sigma1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
      const choice = (e & f) ^ ((~e) & g);
      const temp1 = (h + sigma1 + choice + roundConstants[i] + words[i]) | 0;
      const sigma0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (sigma0 + majority) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    hash[0] = (hash[0] + a) | 0;
    hash[1] = (hash[1] + b) | 0;
    hash[2] = (hash[2] + c) | 0;
    hash[3] = (hash[3] + d) | 0;
    hash[4] = (hash[4] + e) | 0;
    hash[5] = (hash[5] + f) | 0;
    hash[6] = (hash[6] + g) | 0;
    hash[7] = (hash[7] + h) | 0;
  }

  const result = [];
  hash.forEach((word) => {
    for (let i = 24; i >= 0; i -= 8) {
      result.push((word >>> i) & 0xff);
    }
  });

  return result;
}
