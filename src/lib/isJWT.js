import assertString from './util/assertString';
import isBase64 from './isBase64';

export default function isJWT(str) {
  assertString(str);

  const dotSplit = str.split('.');
  const len = dotSplit.length;

  // The header and payload segments must not be empty: isBase64('')
  // is true, so without this check '..' would be accepted as a JWT.
  // The signature segment may be empty (unsecured JWTs, alg "none").
  if (len !== 3 || !dotSplit[0] || !dotSplit[1]) {
    return false;
  }

  return dotSplit.reduce((acc, currElem) => acc && isBase64(currElem, { urlSafe: true }), true);
}
