export function goodreadsEditionUrl(input: string): string | null;
export function parseGoodreadsBook(html: string, editionId?: string): { title: string; author: string; cover: string; description: string; published: string; editionPublisher: string; editionIsbn: string; editionLanguage: string } | null;
