import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'kokoro-cadastro';

/**
 * Respostas do cadastro ainda não enviado, para recarregar a página não
 * apagar tudo. As fotos ficam de fora: são grandes demais para isso.
 */
export async function readDraft<T>(email: string): Promise<T | null> {
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(KEY)) ?? 'null');
    return saved?.email === email ? (saved.answers as T) : null;
  } catch {
    return null;
  }
}

export function saveDraft(email: string, answers: unknown): void {
  AsyncStorage.setItem(KEY, JSON.stringify({ email, answers })).catch(
    () => {},
  );
}

export function clearDraft(): void {
  AsyncStorage.removeItem(KEY).catch(() => {});
}
