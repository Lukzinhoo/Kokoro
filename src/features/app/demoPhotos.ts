/// <reference types="expo/types" />

/**
 * Retratos ilustrados dos perfis fictícios de demonstração.
 * Ficam fora de demoProfiles.ts para os dados seguirem puros e testáveis
 * em Node (require.context só existe no bundler do Expo).
 *
 * Em assets/images/demo-avatars, `<id>.jpg` é a foto principal e
 * `<id>-2.jpg`, `<id>-3.jpg`… são as seguintes. Perfis sem arquivo usam o
 * avatar em gradiente, então um retrato ausente nunca quebra o build.
 */
const files = require.context(
  '../../../assets/images/demo-avatars',
  false,
  /\.jpg$/,
);

const DEMO_PHOTOS = new Map<string, number[]>();

for (const file of files.keys().sort((a, b) =>
  a.replace('.jpg', '').localeCompare(b.replace('.jpg', '')),
)) {
  const id = file.replace(/^\.\//, '').replace(/(-\d+)?\.jpg$/, '');
  DEMO_PHOTOS.set(id, [
    ...(DEMO_PHOTOS.get(id) ?? []),
    files(file) as number,
  ]);
}

const NO_PHOTOS: number[] = [];

export function demoPhotosById(id: string): number[] {
  return DEMO_PHOTOS.get(id) ?? NO_PHOTOS;
}
