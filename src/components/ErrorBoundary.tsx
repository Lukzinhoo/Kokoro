import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ErrorBoundaryProps } from 'expo-router';

/** Última barreira: um erro inesperado nunca vira tela em branco. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  console.error('Kokoro: falha ao desenhar a tela', error);
  return (
    <View style={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        Algo deu errado
      </Text>
      <Text style={styles.text}>
        Tivemos um problema para mostrar esta tela. Seus dados estão salvos.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => void retry()}
        style={styles.button}
      >
        <Text style={styles.buttonText}>Tentar de novo</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: '#121017',
  },
  title: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  text: {
    color: '#D6D1DE',
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 24,
  },
  button: {
    minHeight: 50,
    borderRadius: 25,
    paddingHorizontal: 28,
    justifyContent: 'center',
    backgroundColor: '#D6245F',
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
