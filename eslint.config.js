// Configuração oficial do Expo (flat config).
// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*'],
    rules: {
      // As animações legadas (boas-vindas e etapas do cadastro) leem
      // Animated.Value guardados em refs durante o render. O padrão
      // funciona, mas as regras novas do react-hooks o apontam como
      // erro; ficam como aviso até a migração para Reanimated.
      'react-hooks/refs': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
]);
