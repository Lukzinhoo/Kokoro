// Configuração oficial do Expo (flat config).
// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  // Sozinho no objeto: junto com `rules`, `ignores` não vale para o
  // restante da configuração e o lint analisa o build em dist/.
  { ignores: ['dist/**', 'dist-live/**', 'dist-local/**', 'dist-online/**', '.expo/**'] },
  expoConfig,
  {
    files: ['scripts/**/*.{js,mjs}'],
    languageOptions: { globals: { __dirname: 'readonly', Buffer: 'readonly' } },
  },
  {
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
