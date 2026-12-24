/**
 * @param {number} months
 * @returns {string} العمر بالعربي: شهر، شهرين، 3 أشهر، 11 شهر، سنة، سنتين، 3 سنوات
 */
export function ageText(months) {
  const years = months >= 12;
  const n = years ? Math.floor(months / 12) : months;
  const [one, two, few, many] = years ? ['سنة', 'سنتين', 'سنوات', 'سنة'] : ['شهر', 'شهرين', 'أشهر', 'شهر'];
  const main = n === 1 ? one : n === 2 ? two : `${n} ${n <= 10 ? few : many}`;
  const rest = years ? months % 12 : 0;
  return rest ? `${main} و${ageText(rest)}` : main;
}
