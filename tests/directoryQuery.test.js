import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readQuery, writeQuery } from '../src/utils/directoryQuery.js';

const FIELDS = {
  q: { default: '', max: 5 },
  sort: { default: 'ranking', choices: ['ranking', 'name-asc'] },
  page: { default: 1, number: true },
  pageSize: { default: 10, number: true, choices: [10, 20] },
};

test('URL values are read, trimmed and validated; invalid values fall back to defaults', () => {
  const params = new URLSearchParams('q=%20abcdefg%20&sort=name-asc&page=3&pageSize=20');
  assert.deepEqual(readQuery(params, FIELDS), { q: 'abcde', sort: 'name-asc', page: 3, pageSize: 20 });
  const invalid = new URLSearchParams('sort=hack&page=-2&pageSize=999');
  assert.deepEqual(readQuery(invalid, FIELDS), { q: '', sort: 'ranking', page: 1, pageSize: 10 });
});

test('defaults stay out of the URL but are included in the API request', () => {
  const values = { q: 'nav', sort: 'ranking', page: 1, pageSize: 10 };
  assert.equal(writeQuery(values, FIELDS), 'q=nav');
  assert.equal(writeQuery(values, FIELDS, true), 'q=nav&sort=ranking&page=1&pageSize=10');
  assert.equal(writeQuery({ q: '' }, FIELDS), '');
});
