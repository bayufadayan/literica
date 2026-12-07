export type Status = 'ingin' | 'sedang' | 'selesai';
export type Book = { id: string; title: string; author: string; cover?: string; published?: string; description?: string; workKey?: string; editionKey?: string; editionPublisher?: string; editionLanguage?: string; editionIsbn?: string; googleLink?: string; goodreadsLink?: string; status: Status; createdAt: string };
export type ReadingSession = { id: string; bookId: string; startedAt?: string; finishedAt?: string; completed?: boolean; chapter?: string; rating?: number; notes?: string; createdAt: string };
export type Timeline = { id: string; name: string };
export type Category = { id: string; name: string; description?: string; createdAt: string; timelines?: Timeline[]; legacyTimelineName?: string };
export type Membership = { id: string; categoryId: string; timelineId?: string; bookId: string; order: number };
export type Library = { books: Book[]; sessions: ReadingSession[]; categories: Category[]; memberships: Membership[] };
export const emptyLibrary: Library = { books: [], sessions: [], categories: [], memberships: [] };
