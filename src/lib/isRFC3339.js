import assertString from './util/assertString';

/* Based on https://tools.ietf.org/html/rfc3339#section-5.6 */

const dateFullYear = /[0-9]{4}/;
const dateMonth = /(0[1-9]|1[0-2])/;
const dateMDay = /([12]\d|0[1-9]|3[01])/;

const timeHour = /([01][0-9]|2[0-3])/;
const timeMinute = /[0-5][0-9]/;
const timeSecond = /([0-5][0-9]|60)/;

const timeSecFrac = /(\.[0-9]+)?/;
const timeNumOffset = new RegExp(`[-+]${timeHour.source}:${timeMinute.source}`);
const timeOffset = new RegExp(`([zZ]|${timeNumOffset.source})`);

const partialTime = new RegExp(`${timeHour.source}:${timeMinute.source}:${timeSecond.source}${timeSecFrac.source}`);

const fullDate = new RegExp(`${dateFullYear.source}-${dateMonth.source}-${dateMDay.source}`);
const fullTime = new RegExp(`${partialTime.source}${timeOffset.source}`);

const rfc3339 = new RegExp(`^${fullDate.source}[ tT]${fullTime.source}$`);

// A leap second (seconds = 60) can only occur at 23:59:60 UTC.
const leapSecondTime = /[ tT]([01][0-9]|2[0-3]):([0-5][0-9]):60(?:\.[0-9]+)?(?:([zZ])|([-+])([01][0-9]|2[0-3]):([0-5][0-9]))$/;

export default function isRFC3339(str) {
  assertString(str);
  if (!rfc3339.test(str)) return false;

  const leapSecond = leapSecondTime.exec(str);
  if (!leapSecond) return true;

  const [, hour, minute, , sign, offsetHour, offsetMinute] = leapSecond;
  let offset = 0;
  if (sign) {
    offset = (sign === '+' ? 1 : -1) * ((Number(offsetHour) * 60) + Number(offsetMinute));
  }
  const localMinutes = (Number(hour) * 60) + Number(minute);
  const utcMinutes = localMinutes - offset;
  const minuteOfDayUtc = (((utcMinutes % 1440) + 1440) % 1440);
  return minuteOfDayUtc === ((23 * 60) + 59);
}
