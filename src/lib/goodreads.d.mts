export function goodreadsEditionUrl(input: string): string | null;
export function parseGoodreadsBook(html: string): { title: string; author: string; cover: string; published: string; editionPublisher: string; editionIsbn: string; editionLanguage: string } | null;
