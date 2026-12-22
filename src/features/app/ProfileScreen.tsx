import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Icon } from '../../components/icons/Icon';
import { api } from '../../data';
import { ageFromBirthDate } from '../../domain/profile';
import { planOf } from '../../domain/plans';
import { questsOf } from '../../domain/quests';
import { useAccount } from '../../store/account';
import { makeStyles, useColors } from '../../theme';
import { PhotoCarousel } from './PhotoCarousel';
import {
  AppScreen,
  Avatar,
  Button,
  Group,
  LinkRow,
  PlanBadge,
  Section,
  TopBar,
} from './components';

export function ProfileScreen() {
  const styles = useStyles();
  const router = useRouter();
  const colors = useColors();
  const account = useAccount((state) => state.account);
  const profile = account?.profile;
  if (!profile) {
    return <AppScreen>{null}</AppScreen>;
  }
  const age = ageFromBirthDate(profile.birthDate);
  const { membership } = account;
  const { percent, rank, pending } = questsOf(profile);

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
            frame={membership.plan === 'free' ? '' : membership.frame}
          />
          <Text accessibilityRole="header" style={styles.name}>
            {profile.firstName}
            {age !== null ? `, ${age}` : ''}
          </Text>
          <Text style={styles.rank}>
            <Text aria-hidden>{rank.kanji} </Text>
            Rank {rank.name}
          </Text>
          {membership.plan === 'sensei' && membership.showBadge && (
            <View style={styles.badge}>
              <PlanBadge />
            </View>
          )}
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

        {pending.length > 0 && (
          <Section title={`Missões do perfil: ${percent}%`}>
            <View
              accessibilityRole="progressbar"
              accessibilityLabel="Missões do perfil concluídas"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              style={styles.track}
            >
              <View style={[styles.fill, { width: `${percent}%` }]} />
            </View>
            {pending.slice(0, 3).map(({ label, part }) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: '/edit-profile',
                    params: { parte: part },
                  })
                }
                style={({ pressed }) => [
                  styles.quest,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.questBox} />
                <Text style={styles.questText}>{label}</Text>
                <Icon name="chevron" size={17} color={colors.muted} />
              </Pressable>
            ))}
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
            icon="star"
            label="Planos"
            value={planOf(membership.plan).name}
            onPress={() => router.push('/plans')}
          />
          <LinkRow
            icon="image"
            label="Estilo do perfil"
            onPress={() => router.push('/style')}
          />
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
  rank: { color: c.gold, fontSize: 15, fontWeight: '700', marginTop: 4 },
  badge: { marginTop: 8 },
  pressed: { opacity: 0.7 },
  quest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    marginTop: 6,
  },
  questBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: c.accent,
  },
  questText: { flex: 1, color: c.text, fontSize: 15, lineHeight: 20 },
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
