/// <reference types="expo/types" />

/**
 * Retratos ilustrados dos perfis fictícios de demonstração.
 * Ficam fora de demoProfiles.ts para os dados seguirem puros e testáveis
 * em Node (require.context só existe no bundler do Expo).
 *
 * Basta colocar `<id do perfil>.jpg` (ex.: demo-yuki.jpg) em
 * assets/images/demo-avatars. Perfis sem arquivo usam o avatar em
 * gradiente, então um retrato ausente nunca quebra o build.
 */
const photos = require.context(
  '../../../assets/images/demo-avatars',
  false,
  /\.jpg$/,
);

const DEMO_PHOTOS: Record<string, number> = Object.fromEntries(
  photos
    .keys()
    .map((file) => [
      file.replace(/^\.\//, '').replace(/\.jpg$/, ''),
      photos(file) as number,
    ]),
);

export function demoPhotoById(id: string): number | undefined {
  return DEMO_PHOTOS[id];
}
