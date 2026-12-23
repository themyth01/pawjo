/**
 * 07XXXXXXXX أو +962 / 00962، بأرقام عربية أو لاتينية -> 9627XXXXXXXX، وإلا null
 * @param {string} input
 * @returns {string | null}
 */
export function jordanPhone(input) {
  const d = input.replace(/[٠-٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/[\s\-()]/g, '');
  const m = d.match(/^(?:\+962|00962|962|0)(7[789]\d{7})$/);
  return m ? '962' + m[1] : null;
}
