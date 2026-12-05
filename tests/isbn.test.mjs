import test from 'node:test';
import assert from 'node:assert/strict';
import { isIsbnBarcode } from '../src/lib/isbn.mjs';

test('accepts valid ISBN-13 and ignores invalid or non-book barcodes', () => {
  assert.equal(isIsbnBarcode('9789792250756'), true);
  assert.equal(isIsbnBarcode('9789792250757'), false);
  assert.equal(isIsbnBarcode('012345678905'), false);
  assert.equal(isIsbnBarcode('1234567890128'), false);
});
