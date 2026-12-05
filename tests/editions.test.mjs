import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesEdition } from '../src/lib/edition-filter.mjs';

test('finds Indonesian editions by publisher regardless of capital letters', () => {
  const editions = [
    { key: '1', languages: [{ key: '/languages/ind' }], publishers: ['Gramedia Pustaka Utama'] },
    { key: '2', languages: [{ key: '/languages/eng' }], publishers: ['Gramedia'] },
    { key: '3', languages: [{ key: '/languages/ind' }], publishers: ['Penerbit Lain'] },
    { key: '4', publishers: ['Gramedia'] },
  ];
  assert.deepEqual(editions.filter(edition => matchesEdition(edition, 'ind', 'gramedia')).map(edition => edition.key), ['1']);
  assert.equal(matchesEdition(editions[3], 'all', 'gramedia'), true);
  assert.equal(matchesEdition(editions[3], 'ind', ''), false);
  assert.equal(matchesEdition({ isbn_10: ['0-439-02348-3'] }, 'all', '', '0439023483'), true);
  assert.equal(matchesEdition({ isbn_13: ['9780439023481'] }, 'all', '', '9780439023482'), false);
});
