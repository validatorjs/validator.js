import assertString from './util/assertString';

// 3GPP TS 23.038, sections 6.2.1 and 6.2.1.1. Together the default alphabet
// and its extension include all printable ASCII characters except the backtick.
const gsm7 = /^[\x20-\x5F\x61-\x7E\r\n\f£¥èéùìòÇØøÅåΔΦΓΛΩΠΨΣΘΞÆæßÉ¤¡ÄÖÑÜ§¿äöñüà€]+$/;

export default function isGSM7(str) {
  assertString(str);
  return gsm7.test(str);
}
