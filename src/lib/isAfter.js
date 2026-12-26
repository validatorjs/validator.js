import toDate from './toDate';

export default function isAfter(date, options) {
  // For backwards compatibility:
  // isAfter(str [, date]), i.e. `options` could be used as argument for the legacy `date`
  const comparisonDate = typeof options === 'object' ? options.comparisonDate : options;

  const comparison = comparisonDate ? toDate(comparisonDate) : new Date();
  const original = toDate(date);

  return !!(original && comparison && original > comparison);
}
