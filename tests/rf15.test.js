import test from 'node:test'; import assert from 'node:assert/strict';
import { calculateRF15, FORMULA } from '../src/measurement/rf15.js';
for (const [score, expected] of [[0,'71.443'],[50,'93.018'],[94,'112.004'],[100,'114.593']]) test(`golden score ${score}`,()=>assert.equal(calculateRF15({CLS:score,BIS:score,SII:score,MRF:score}).display,expected));
test('formula is frozen and in force',()=>{ assert.equal(FORMULA.status,'IN_FORCE'); assert.ok(Object.isFrozen(FORMULA)); });
test('fails closed for missing and invalid components',()=>{ assert.throws(()=>calculateRF15({CLS:1}),RangeError); assert.throws(()=>calculateRF15({CLS:101,BIS:1,SII:1,MRF:1}),RangeError); });
