import test from 'node:test';
import assert from 'node:assert/strict';
import { goodreadsEditionUrl, parseGoodreadsBook } from '../src/lib/goodreads.mjs';

test('only accepts Goodreads edition pages', () => {
  assert.equal(goodreadsEditionUrl('https://www.goodreads.com/book/show/231679845-the-hunger-games?from_search=true'), 'https://www.goodreads.com/book/show/231679845-the-hunger-games');
  for (const url of ['http://goodreads.com/book/show/1', 'https://goodreads.com.evil.test/book/show/1', 'https://goodreads.com@127.0.0.1/book/show/1', 'https://goodreads.com:8443/book/show/1', 'https://goodreads.com/search?q=one']) assert.equal(goodreadsEditionUrl(url), null);
});

test('extracts the edition metadata and leaves missing fields empty', () => {
  const html = `<script type="application/ld+json">${JSON.stringify({ '@type': 'Book', name: 'A Book', author: [{ name: 'A Writer' }], image: 'https://images.example/cover.jpg', inLanguage: 'Indonesian' })}</script>`;
  assert.deepEqual(parseGoodreadsBook(html), { title: 'A Book', author: 'A Writer', cover: 'https://images.example/cover.jpg', published: '', editionPublisher: '', editionIsbn: '', editionLanguage: 'Indonesian' });
  assert.equal(parseGoodreadsBook('<html>Access denied</html>'), null);
});
