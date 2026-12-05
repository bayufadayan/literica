export function matchesEdition(edition, language, publisher, isbn = '') {
  return (language === 'all' || (edition.languages || []).some(item => item.key === `/languages/${language}`)) &&
    (!publisher || (edition.publishers || []).some(name => name.toLocaleLowerCase('id-ID').includes(publisher))) &&
    (!isbn || [...(edition.isbn_10 || []), ...(edition.isbn_13 || [])].some(value => value.replace(/[-\s]/g, '').toUpperCase().includes(isbn)));
}
