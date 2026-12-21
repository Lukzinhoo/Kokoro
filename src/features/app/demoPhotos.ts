/**
 * Retratos ilustrados dos perfis fictícios de demonstração.
 * Ficam fora de demoProfiles.ts para os dados seguirem puros e testáveis
 * em Node (require de imagem só existe no bundler do Expo).
 */
export const DEMO_PHOTOS: Record<string, number> = {
  'demo-yuki': require('../../../assets/images/demo-avatars/demo-yuki.jpg'),
  'demo-ren': require('../../../assets/images/demo-avatars/demo-ren.jpg'),
  'demo-aoi': require('../../../assets/images/demo-avatars/demo-aoi.jpg'),
  'demo-kaito': require('../../../assets/images/demo-avatars/demo-kaito.jpg'),
  'demo-hina': require('../../../assets/images/demo-avatars/demo-hina.jpg'),
  'demo-sora': require('../../../assets/images/demo-avatars/demo-sora.jpg'),
  'demo-daiki': require('../../../assets/images/demo-avatars/demo-daiki.jpg'),
  'demo-mei': require('../../../assets/images/demo-avatars/demo-mei.jpg'),
  'demo-luna': require('../../../assets/images/demo-avatars/demo-luna.jpg'),
  'demo-theo': require('../../../assets/images/demo-avatars/demo-theo.jpg'),
  'demo-mika': require('../../../assets/images/demo-avatars/demo-mika.jpg'),
  'demo-rafael': require('../../../assets/images/demo-avatars/demo-rafael.jpg'),
  'demo-clarinha': require('../../../assets/images/demo-avatars/demo-clarinha.jpg'),
  'demo-kenji': require('../../../assets/images/demo-avatars/demo-kenji.jpg'),
  'demo-bia': require('../../../assets/images/demo-avatars/demo-bia.jpg'),
  'demo-gabriel': require('../../../assets/images/demo-avatars/demo-gabriel.jpg'),
  'demo-yuna': require('../../../assets/images/demo-avatars/demo-yuna.jpg'),
  'demo-pedro': require('../../../assets/images/demo-avatars/demo-pedro.jpg'),
  'demo-sakura': require('../../../assets/images/demo-avatars/demo-sakura.jpg'),
  'demo-igor': require('../../../assets/images/demo-avatars/demo-igor.jpg'),
  'demo-nina': require('../../../assets/images/demo-avatars/demo-nina.jpg'),
  'demo-lucas': require('../../../assets/images/demo-avatars/demo-lucas.jpg'),
  'demo-ayumi': require('../../../assets/images/demo-avatars/demo-ayumi.jpg'),
  'demo-enzo': require('../../../assets/images/demo-avatars/demo-enzo.jpg'),
  'demo-marina': require('../../../assets/images/demo-avatars/demo-marina.jpg'),
  'demo-felipe': require('../../../assets/images/demo-avatars/demo-felipe.jpg'),
  'demo-gabi': require('../../../assets/images/demo-avatars/demo-gabi.jpg'),
  'demo-caio': require('../../../assets/images/demo-avatars/demo-caio.jpg'),
  'demo-livia': require('../../../assets/images/demo-avatars/demo-livia.jpg'),
  'demo-otavio': require('../../../assets/images/demo-avatars/demo-otavio.jpg'),
  'demo-dandara': require('../../../assets/images/demo-avatars/demo-dandara.jpg'),
  'demo-heitor': require('../../../assets/images/demo-avatars/demo-heitor.jpg'),
  'demo-julia': require('../../../assets/images/demo-avatars/demo-julia.jpg'),
  'demo-miguel': require('../../../assets/images/demo-avatars/demo-miguel.jpg'),
  'demo-alice': require('../../../assets/images/demo-avatars/demo-alice.jpg'),
  'demo-dante': require('../../../assets/images/demo-avatars/demo-dante.jpg'),
};

export function demoPhotoById(id: string): number | undefined {
  return DEMO_PHOTOS[id];
}
