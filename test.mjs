import assert from 'node:assert';
import { jordanPhone } from './src/lib/phone.mjs';
assert.equal(jordanPhone('0791234567'), '962791234567');
assert.equal(jordanPhone('+962 77 123-4567'), '962771234567');
assert.equal(jordanPhone('٠٧٨١٢٣٤٥٦٧'), '962781234567');
assert.equal(jordanPhone('061234567'), null);
assert.equal(jordanPhone('079123456'), null);
console.log('phone OK');

import { ageText } from './src/lib/age.mjs';
assert.equal(ageText(1), 'شهر');
assert.equal(ageText(6), '6 أشهر');
assert.equal(ageText(11), '11 شهر');
assert.equal(ageText(24), 'سنتين');
assert.equal(ageText(18), 'سنة و6 أشهر');
console.log('age OK');

import { km, norm } from './src/lib/geo.mjs';
const amman = { lat: 31.9539, lng: 35.9106 }, irbid = { lat: 32.5556, lng: 35.85 };
assert.equal(km(amman, amman), 0);
assert.ok(Math.abs(km(amman, irbid) - 67) < 2);
assert.ok(norm('قِطَّة أليفة').includes(norm('قطه اليفه')));
console.log('geo OK');

import { matches, petText, suggest } from './src/lib/search.mjs';
assert.ok(suggest('ق').includes('قطط'));
assert.deepEqual(suggest(''), []);
assert.ok(matches(petText({ name: 'لولو', type: 'قط', city: 'عمّان', sex: 'أنثى', description: '' }), 'قطط عمان'));
assert.ok(matches('العقبة', 'عقب'));
assert.ok(!matches('كلب', 'قط'));
console.log('search OK');

import { AREAS } from './src/lib/areas.mjs';
assert.equal(Object.keys(AREAS).length, 12);
assert.ok(AREAS['عمّان'].includes('تلاع العلي'));
console.log('areas OK');

import keys from './i18n-keys.cjs';
import { translate, translateAge } from './src/lib/translate.mjs';
import en from './src/lib/en.json' with { type: 'json' };
assert.deepEqual(keys().filter((k) => !(k in en)), [], 'نصوص بدون ترجمة');
for (const [k, v] of Object.entries(en)) assert.deepEqual(v.match(/\{\d\}/g)?.sort(), k.match(/\{\d\}/g)?.sort(), k);
assert.equal(translate('سنة و6 أشهر'), '1 year and 6 months');
assert.equal(translate('سنتين'), '2 years');
assert.equal(translate('\u200Fعمّان'), 'Amman');
assert.equal(translate('لولو'), 'لولو');
assert.equal(translateAge('سنة'), '1 year');
assert.equal(translate('سنة'), 'year');
console.log('i18n OK');
