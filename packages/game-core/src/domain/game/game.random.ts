function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Crée le flux pseudo-aléatoire historique du moteur : FNV-1a transforme la
 * seed textuelle en entier, puis Mulberry32 produit les valeurs successives.
 * Garder ces deux étapes stables garantit la reproductibilité des parties.
 */
export function createSeededRandom(seed: string): () => number {
  let state = hashSeed(seed);
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Mélange une copie avec Fisher-Yates. Le tableau d'entrée n'est jamais muté,
 * ce qui permet de réutiliser sans risque le catalogue fourni par l'appelant.
 */
export function shuffle<T>(
  values: readonly T[],
  random: () => number,
): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}
