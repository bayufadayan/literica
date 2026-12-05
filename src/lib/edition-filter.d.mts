export function matchesEdition(edition: { languages?: { key: string }[]; publishers?: string[]; isbn_10?: string[]; isbn_13?: string[] }, language: string, publisher: string, isbn?: string): boolean;
