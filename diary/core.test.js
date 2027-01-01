// Run: node --test diary/core.test.js
const { test } = require('node:test'), A = require('node:assert'), C = require('./core.js');
const E = (date, text = 'x') => ({ date, text, title: '' });
test('dates', () => {
  A.ok(C.valid('2024-02-29')); A.ok(!C.valid('2023-02-29')); A.ok(!C.valid('2024-13-01')); A.ok(!C.valid(''));
});
test('tidy files a dated page', () => {
  const r = C.tidy({ day: 25, month: 11, year: 24, title: ' A ', text: 'hi', tags: ['x'] }, 2026, '2027-01-01');
  A.equal(r.date, '2024-11-25'); A.equal(r.msg, '');
});
test('tidy flags missing year, missing date, impossible and future dates', () => {
  A.match(C.tidy({ day: 5, month: 3, year: null, text: 'a' }, 2021, '2027-01-01').msg, /2021/);
  for (const bad of [{ day: null, month: 3 }, { day: 31, month: 2, year: 2024 }]) { const r = C.tidy(bad, 2021, '2027-01-01'); A.equal(r.date, ''); A.match(r.msg, /No clear date/); }
  A.match(C.tidy({ day: 5, month: 3, year: 2030, text: '' }, 2021, '2027-01-01').msg, /future/);
  A.throws(() => C.tidy(null, 2021, '2027-01-01'));
});
test('on this day and around it', () => {
  const es = [E('2025-11-25'), E('2024-11-25'), E('2026-11-25'), E('2024-12-31'), E('2023-01-02')];
  A.deepEqual(C.onThisDay(es, '2026-11-25').map(e => e.date), ['2025-11-25', '2024-11-25']);
  A.deepEqual(C.nearThisDay(es, '2026-01-01').map(e => e.date), ['2024-12-31', '2023-01-02']);
});
test('neighbours', () => {
  const es = [E('2025-01-01'), E('2025-01-05'), E('2025-01-09')];
  A.equal(C.neighbour(es, '2025-01-05', -1), '2025-01-01'); A.equal(C.neighbour(es, '2025-01-05', 1), '2025-01-09'); A.equal(C.neighbour(es, '2025-01-09', 1), undefined);
});
test('search and safe snippet', () => {
  const es = [E('2025-01-01', 'Chai with <b>Ravi</b>'), E('2025-02-01', 'दिल्ली गया')];
  A.equal(C.search(es, 'chai january').length, 1); A.equal(C.search(es, 'दिल्ली').length, 1); A.equal(C.search(es, ' ').length, 0);
  A.equal(C.snippet('a <b>Ravi', 'ravi'), 'a &lt;b&gt;<mark>Ravi</mark>');
});
test('loose json', () => { A.equal(C.looseJson('sure: {"a":1} ok').a, 1); A.throws(() => C.looseJson('none')); });
