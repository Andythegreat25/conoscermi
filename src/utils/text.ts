/**
 * Prepara un testo per un confronto che non distingue maiuscole e accenti:
 * "Perché" e "perche" diventano uguali. Serve alla ricerca nel Diario.
 */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** Spezza una ricerca in parole già preparate: un testo corrisponde se le contiene tutte. */
export function searchWords(query: string): string[] {
  return fold(query).split(/\s+/).filter(Boolean);
}
