import test from 'node:test';
import assert from 'node:assert/strict';
import { checkName, checkComment } from '../src/szuro.js';

test('reserved names cannot be spoofed with Unicode look-alikes', () => {
  for (const n of ['ａｄｍｉｎ', 'аdmin', 'Hírjárаt', 'Hir​jarat', 'ＭＯＤＥＲＡＴＯＲ', 'ѕupport', '\u0397irjarat', 'αdmin', '𝐚𝐝𝐦𝐢𝐧']) {
    assert.notEqual(checkName(n), '', n);
  }
});
test('exact-word profanity cannot hide behind look-alikes', () => {
  assert.equal(checkComment('ez \u0441zar'.replace('\u0441', '\u0455')).includes('durva'), true);
});
test('ordinary Hungarian names still pass', () => {
  for (const n of ['Kovács Őrs', 'Szűcs Ági', 'Nagy Péter']) assert.equal(checkName(n), '', n);
});
