import test from 'node:test';
import assert from 'node:assert/strict';
import { checkName } from '../src/szuro.js';

test('reserved names cannot be spoofed with Unicode look-alikes', () => {
  for (const n of ['ａｄｍｉｎ', 'аdmin', 'Hírjárаt', 'Hir​jarat', 'ＭＯＤＥＲＡＴＯＲ', 'ѕupport', 'Ηirjarat'.replace('Η','H'), 'αdmin', '𝐚𝐝𝐦𝐢𝐧']) {
    assert.notEqual(checkName(n), '', n);
  }
});
test('ordinary Hungarian names still pass', () => {
  for (const n of ['Kovács Őrs', 'Szűcs Ági', 'Nagy Péter']) assert.equal(checkName(n), '', n);
});
