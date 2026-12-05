import test from 'node:test';
import assert from 'node:assert/strict';
import { isIsbnBarcode } from '../src/lib/isbn.mjs';
import zxing from '@zxing/library';

test('accepts valid ISBN-13 and ignores invalid or non-book barcodes', () => {
  assert.equal(isIsbnBarcode('9789792250756'), true);
  assert.equal(isIsbnBarcode('9789792250757'), false);
  assert.equal(isIsbnBarcode('012345678905'), false);
  assert.equal(isIsbnBarcode('1234567890128'), false);
});

test('decodes a real EAN-13 barcode representation of an ISBN', () => {
  const isbn = '9789792250756';
  const left = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const alternate = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
  const right = left.map(pattern => [...pattern].map(bit => bit === '0' ? '1' : '0').join(''));
  const parity = 'LGGLGL';
  const bars = '0000000000' + '101' + [...isbn.slice(1, 7)].map((digit, i) => (parity[i] === 'L' ? left : alternate)[Number(digit)]).join('') + '01010' + [...isbn.slice(7)].map(digit => right[Number(digit)]).join('') + '101' + '0000000000';
  const width = bars.length * 4, height = 120;
  const pixels = new Uint8ClampedArray(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) pixels[y * width + x] = bars[Math.floor(x / 4)] === '1' ? 0 : 255;
  const image = new zxing.BinaryBitmap(new zxing.HybridBinarizer(new zxing.RGBLuminanceSource(pixels, width, height)));
  const reader = new zxing.MultiFormatOneDReader(new Map());
  const scanned = reader.decode(image, new Map()).getText();
  assert.equal(scanned, isbn);
  assert.equal(isIsbnBarcode(scanned), true);
});
