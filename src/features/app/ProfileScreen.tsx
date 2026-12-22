import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { api } from '../../data';
import { ageFromBirthDate } from '../../domain/profile';
import { useAccount } from '../../store/account';
import { makeStyles } from '../../theme';
import { PhotoCarousel } from './PhotoCarousel';
import {
  AppScreen,
  Avatar,
  Button,
  Group,
  LinkRow,
  Section,
  TopBar,
} from './components';

/** Quanto do perfil está preenchido e o que falta de mais útil. */
function progressOf(
  profile: NonNullable<
    ReturnType<typeof useAccount.getState>['account']
  >['profile'],
): { percent: number; missing: string[] } {
  if (!profile) {
    return { percent: 0, missing: [] };
  }
  const checks: [boolean, string][] = [
    [profile.photos.length >= 4, 'mais fotos'],
    [profile.bio.length >= 40, 'uma bio maior'],
    [profile.interests.length >= 3, 'interesses'],
    [profile.animes.length >= 3, 'animes favoritos'],
    [profile.gender !== '', 'seu gênero'],
    [profile.city !== '', 'sua cidade'],
    [profile.job !== '' || profile.education !== '', 'profissão ou formação'],
    [profile.languages.length > 0, 'idiomas'],
  ];
  const done = checks.filter(([ok]) => ok).length;
  return {
    percent: Math.round((done / checks.length) * 100),
    missing: checks.filter(([ok]) => !ok).map(([, name]) => name),
  };
}

export function ProfileScreen() {
  const styles = useStyles();
  const router = useRouter();
  const account = useAccount((state) => state.account);
  const profile = account?.profile;
  if (!profile) {
    return <AppScreen>{null}</AppScreen>;
  }
  const age = ageFromBirthDate(profile.birthDate);
  const { percent, missing } = progressOf(profile);

  return (
    <AppScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <TopBar />
        <View style={styles.hero}>
          <Avatar
            source={profile.photos[0]?.source}
            name={profile.firstName}
            size={136}
            ring
          />
          <Text accessibilityRole="header" style={styles.name}>
            {profile.firstName}
            {age !== null ? `, ${age}` : ''}
          </Text>
          {account.paused && (
            <Text style={styles.paused}>Perfil pausado</Text>
          )}
          <View style={styles.buttons}>
            <Button
              label="Editar perfil"
              icon="pencil"
              onPress={() => router.push('/edit-profile')}
            />
            <Button
              label="Ver como aparece"
              icon="eye"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/person/[id]',
                  params: { id: 'me' },
                })
              }
            />
          </View>
        </View>

        {percent < 100 && (
          <Section title={`Perfil ${percent}% completo`}>
            <View
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: 100, now: percent }}
              accessibilityLabel="Perfil completo"
              style={styles.track}
            >
              <View style={[styles.fill, { width: `${percent}%` }]} />
            </View>
            <Text style={styles.text}>
              Adicione {missing.slice(0, 2).join(' e ')} para as pessoas
              conhecerem você melhor.
            </Text>
          </Section>
        )}

        {profile.photos.length > 0 && (
          <Section title="Minhas fotos">
            <View style={styles.gallery}>
              <PhotoCarousel
                photos={profile.photos.map((photo) => photo.source)}
                label={profile.firstName}
                swipeable
              />
            </View>
          </Section>
        )}

        <Group>
          <LinkRow
            icon="settings"
            label="Configurações"
            onPress={() => router.push('/settings')}
          />
          <LinkRow
            icon="shield"
            label="Central de segurança"
            onPress={() => router.push('/settings/help')}
          />
          {account.staff && (
            <LinkRow
              icon="flag"
              label="Moderação"
              onPress={() => router.push('/admin')}
            />
          )}
        </Group>
        {api.mode === 'demo' && (
          <Text style={styles.demo}>
            Demonstração: seus dados ficam salvos só neste aparelho.
          </Text>
        )}
      </ScrollView>
    </AppScreen>
  );
}

const useStyles = makeStyles((c) => ({
  container: { paddingHorizontal: 16, paddingBottom: 36 },
  hero: { alignItems: 'center', paddingTop: 8, paddingBottom: 12 },
  name: {
    color: c.text,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginTop: 14,
  },
  paused: { color: c.gold, fontSize: 14, fontWeight: '600', marginTop: 2 },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 16,
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: c.surfaceHigh,
  },
  fill: { height: '100%', backgroundColor: c.accentStrong },
  text: { color: c.textSoft, fontSize: 14, lineHeight: 20, marginTop: 10 },
  gallery: {
    width: '100%',
    maxWidth: 380,
    aspectRatio: 3 / 4,
    alignSelf: 'center',
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: c.surfaceHigh,
  },
  demo: {
    color: c.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 22,
  },
}));
