/** Maakt een URL-slug van een (dialect)woord: lowercase, zonder diakritieten. */
export function slugify(tekst) {
  return (tekst ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // diakritieten strippen
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
