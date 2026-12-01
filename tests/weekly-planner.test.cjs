'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { getWeeklyPlan } = require('../core.js');

test('weekly plan runs from Monday to Sunday across a year boundary', () => {
  const anchor = '2027-01-03'; // Sunday is in the week that begins in 2026.
  const plan = getWeeklyPlan([], anchor);

  assert.equal(plan.start, '2026-12-28');
  assert.equal(plan.end, '2027-01-03');
  assert.deepEqual(plan.days.map(day => day.date), [
    '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31',
    '2027-01-01', '2027-01-02', '2027-01-03'
  ]);
  assert.equal(getWeeklyPlan([], anchor, -1).start, '2026-12-21');
  assert.equal(getWeeklyPlan([], anchor, 1).start, '2027-01-04');
});

test('weekly plan groups tasks by due date and sorts each day without changing the input', () => {
  function task(id, overrides = {}) {
    return Object.freeze({
      id, dueDate: '2026-12-01', priority: 'low', completed: false,
      createdAt: '2026-11-24T12:00:00.000Z', ...overrides
    });
  }
  const tasks = Object.freeze([
    task('low'),
    task('completed', { completed: true, priority: 'high' }),
    task('next-week', { dueDate: '2026-12-07' }),
    task('high-old', { priority: 'high' }),
    task('sunday', { dueDate: '2026-12-06' }),
    task('no-date', { dueDate: '' }),
    task('high-new', { priority: 'high', createdAt: '2026-11-25T12:00:00.000Z' }),
    task('same-time', { priority: 'high' }),
    task('medium', { priority: 'medium' }),
    task('monday', { dueDate: '2026-11-30' }),
    task('previous-week', { dueDate: '2026-11-29' })
  ]);
  const plan = getWeeklyPlan(tasks, '2026-12-03');

  assert.deepEqual(plan.days.map(day => day.tasks.map(item => item.id)), [
    ['monday'], ['high-new', 'high-old', 'same-time', 'medium', 'low', 'completed'],
    [], [], [], [], ['sunday']
  ]);
  assert.deepEqual(tasks.slice(0, 2).map(item => item.id), ['low', 'completed']);
});

test('weekly plan validates date keys and whole-week offsets', () => {
  assert.throws(() => getWeeklyPlan([], '2026-02-29'), /参考日期无效/);
  assert.throws(() => getWeeklyPlan([], '2026-12-01', 1.5), /偏移量必须是整数/);
  assert.throws(() => getWeeklyPlan([], '2026-12-01', Number.MAX_SAFE_INTEGER), /超出可用日期范围/);
  assert.equal(getWeeklyPlan([], '2028-02-29').days[1].date, '2028-02-29');
});
