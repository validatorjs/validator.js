import assertString from './util/assertString';
import isNullOrUndefined from './util/nullUndefinedCheck';

const int = /^(?:[-+]?(?:0|[1-9][0-9]*))$/;
const intLeadingZeroes = /^[-+]?[0-9]+$/;

// Bounds used to be checked with `str >= options.min` and friends, which
// converts the string to a Number first. Integers above 2^53 lose precision
// in that conversion, so for example '9007199254740993' (2^53 + 1) passed a
// max of 9007199254740992 (2^53). The helpers below compare the integer
// string against the bound as decimal text instead, which stays exact for
// integers of any length.

function normalizeInteger(value) {
  const digits = value.replace(/^[+-]/, '').replace(/^0+(?=\d)/, '');
  return {
    negative: value[0] === '-' && digits !== '0',
    digits,
  };
}

function compareIntegers(a, b) {
  if (a.negative !== b.negative) {
    return a.negative ? -1 : 1;
  }
  let result = 0;
  if (a.digits.length !== b.digits.length) {
    result = a.digits.length < b.digits.length ? -1 : 1;
  } else if (a.digits !== b.digits) {
    result = a.digits < b.digits ? -1 : 1;
  }
  return a.negative ? -result : result;
}

// Turns a min/max/lt/gt bound into an integer string the value can be
// compared against. A non-integer bound is rounded first: an integer value
// is >= 10.5 exactly when it is >= 11, and <= 10.5 exactly when it is <= 10,
// so min/lt bounds round up and max/gt bounds round down.
// Returns null for a NaN bound and the bound itself for +/-Infinity.
function boundToIntegerString(bound, roundUp) {
  // The pinned ESLint version predates BigInt, so its valid-typeof rule
  // does not know 'bigint' yet. The check itself is safe on old engines,
  // where typeof simply never returns it.
  // eslint-disable-next-line valid-typeof
  if (typeof bound === 'bigint') {
    return String(bound);
  }
  if (typeof bound === 'string' && /^[+-]?\d+$/.test(bound.trim())) {
    return bound.trim();
  }
  const num = typeof bound === 'number' ? bound : Number(bound);
  if (Number.isNaN(num)) {
    return null;
  }
  if (!Number.isFinite(num)) {
    return num;
  }
  const rounded = roundUp ? Math.ceil(num) : Math.floor(num);
  const str = String(rounded);
  if (str.indexOf('e') === -1) {
    return str;
  }
  // Expand exponent notation, e.g. String(1e21) is '1e+21'. The rounded
  // bound is integer-valued, so the exponent only ever moves the decimal
  // point to the right and the result is digits followed by zeroes.
  const parts = str.split('e');
  const exponent = parseInt(parts[1], 10);
  const mantissa = parts[0].replace('-', '').replace('.', '');
  const integerDigits = parts[0].replace('-', '').split('.')[0].length;
  const zeroes = exponent - (mantissa.length - integerDigits);
  return `${rounded < 0 ? '-' : ''}${mantissa}${'0'.repeat(zeroes)}`;
}

export default function isInt(str, options) {
  assertString(str);
  options = options || {};

  // Get the regex to use for testing, based on whether
  // leading zeroes are allowed or not.
  const regex = options.allow_leading_zeroes === false ? int : intLeadingZeroes;

  if (!regex.test(str)) {
    return false;
  }

  const value = normalizeInteger(str);

  // Compares the value against a bound, returning a negative number, 0 or
  // a positive number, or NaN when the bound is NaN.
  const compareToBound = (bound, roundUp) => {
    const boundString = boundToIntegerString(bound, roundUp);
    if (boundString === null) {
      return NaN;
    }
    if (boundString === Infinity) {
      return -1;
    }
    if (boundString === -Infinity) {
      return 1;
    }
    return compareIntegers(value, normalizeInteger(boundString));
  };

  // Check min/max/lt/gt
  const minCheckPassed = (!options.hasOwnProperty('min')
    || isNullOrUndefined(options.min) || compareToBound(options.min, true) >= 0);
  const maxCheckPassed = (!options.hasOwnProperty('max')
    || isNullOrUndefined(options.max) || compareToBound(options.max, false) <= 0);
  const ltCheckPassed = (!options.hasOwnProperty('lt')
    || isNullOrUndefined(options.lt) || compareToBound(options.lt, true) < 0);
  const gtCheckPassed = (!options.hasOwnProperty('gt')
    || isNullOrUndefined(options.gt) || compareToBound(options.gt, false) > 0);

  return minCheckPassed && maxCheckPassed && ltCheckPassed && gtCheckPassed;
}
