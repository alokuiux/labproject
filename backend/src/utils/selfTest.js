// Quick sanity checks for the business rules:  npm run test:rules
const assert = require('assert');
const { validateBlock, overlaps, sliceBlock, canCancel } = require('./rules');

assert.strictEqual(validateBlock({ weekday: 0, start_time: '10:00', end_time: '13:00' }), null);
assert.ok(validateBlock({ weekday: 0, start_time: '13:00', end_time: '10:00' }));   // start must be before end
assert.ok(validateBlock({ weekday: 0, start_time: '10:00', end_time: '10:00' }));
assert.ok(validateBlock({ weekday: 9, start_time: '10:00', end_time: '11:00' }));
assert.ok(validateBlock({ weekday: 1, start_time: '10:10', end_time: '11:00' }));   // not on a 30-min boundary

assert.ok(overlaps({ start_time: '10:00', end_time: '12:00' }, { start_time: '11:30', end_time: '13:00' }));
assert.ok(!overlaps({ start_time: '10:00', end_time: '12:00' }, { start_time: '12:00', end_time: '13:00' })); // touching is fine

assert.strictEqual(sliceBlock({ start_time: '10:00', end_time: '13:00' }).length, 6);

const now = new Date(2030, 0, 1, 9, 0);
assert.strictEqual(canCancel(new Date(2030, 0, 1, 11, 1), now), true);
assert.strictEqual(canCancel(new Date(2030, 0, 1, 11, 0), now), false);   // exactly 2h is NOT "more than 2h"
assert.strictEqual(canCancel(new Date(2030, 0, 1, 10, 0), now), false);

console.log('All business-rule checks passed.');
