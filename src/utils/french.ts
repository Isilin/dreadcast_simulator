/** "1 élément", "2 éléments": the count with its noun, agreed. */
export const countOf = (
  count: number,
  singular: string,
  plural = `${singular}s`,
): string => `${count} ${count > 1 ? plural : singular}`;

/**
 * "de" before a name, elided before a vowel or a mute h: « d’Urgentiste »,
 * « de Bandana ».
 */
export const ofName = (name: string): string =>
  /^[aeiouyhàâäéèêëîïôöùûü]/i.test(name) ? `d’${name}` : `de ${name}`;
