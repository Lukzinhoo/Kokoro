/**
 * Ideias para a primeira mensagem, das mais pessoais para as gerais. Só
 * afirmam o que os dois perfis realmente dizem.
 */
export function icebreakers(mine: string[], theirs: string[]): string[] {
  const known = new Set(mine.map((title) => title.toLowerCase()));
  const shared = theirs.filter((title) => known.has(title.toLowerCase()));
  const others = theirs.filter((title) => !known.has(title.toLowerCase()));
  return [
    ...shared
      .slice(0, 2)
      .map((title, index) =>
        index === 0
          ? `Também amo ${title}! Qual é a sua cena favorita?`
          : `Se ${title} ganhasse mais uma temporada, o que não poderia faltar?`,
      ),
    ...others.slice(0, 1).map((title) => `O que você mais gosta em ${title}?`),
    'Qual anime você indicaria para eu começar hoje?',
    'Abertura favorita de todos os tempos? Valendo!',
  ].slice(0, 3);
}
