import { ScrollView, Text, View } from 'react-native';

import { LEGAL } from '../../domain/legal';
import { makeStyles } from '../../theme';
import { AppScreen, BackHeader, EmptyState } from './components';

/** Aberta também sem login, durante o cadastro. */
export function LegalScreen({ document }: { document: string }) {
  const styles = useStyles();
  const found = LEGAL[document as keyof typeof LEGAL];
  return (
    <AppScreen edges={['top', 'bottom']}>
      <BackHeader title={found?.title ?? 'Documento'} />
      {found ? (
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.draft}>
            Versão provisória, em revisão antes do lançamento público.
          </Text>
          {found.sections.map(({ heading, text }) => (
            <View key={heading}>
              <Text accessibilityRole="header" style={styles.heading}>
                {heading}
              </Text>
              <Text style={styles.text}>{text}</Text>
            </View>
          ))}
        </ScrollView>
      ) : (
        <EmptyState
          icon="help"
          title="Documento não encontrado"
          description="Volte e escolha outro documento."
        />
      )}
    </AppScreen>
  );
}

const useStyles = makeStyles((c) => ({
  container: { paddingHorizontal: 20, paddingBottom: 40 },
  draft: { color: c.gold, fontSize: 14, lineHeight: 20 },
  heading: {
    color: c.text,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 24,
    marginBottom: 6,
  },
  text: { color: c.textSoft, fontSize: 16, lineHeight: 24 },
}));
