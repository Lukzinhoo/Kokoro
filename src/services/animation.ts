import { Platform } from 'react-native';

/** O navegador não tem o módulo nativo de animação; pedi-lo só gera aviso. */
export const USE_NATIVE_DRIVER = Platform.OS !== 'web';
