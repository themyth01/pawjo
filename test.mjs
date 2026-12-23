import assert from 'node:assert';
import { jordanPhone } from './src/lib/phone.mjs';
assert.equal(jordanPhone('0791234567'), '962791234567');
assert.equal(jordanPhone('+962 77 123-4567'), '962771234567');
assert.equal(jordanPhone('٠٧٨١٢٣٤٥٦٧'), '962781234567');
assert.equal(jordanPhone('061234567'), null);
assert.equal(jordanPhone('079123456'), null);
console.log('phone OK');
