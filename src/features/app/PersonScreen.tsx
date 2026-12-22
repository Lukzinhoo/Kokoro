import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { api } from '../../data';
import { messageOf } from '../../data/errors';
import type { Person, SwipeKind } from '../../data/types';
import { useAccount } from '../../store/account';
import { refreshInbox, useInbox } from '../../store/inbox';
import { showError, showToast } from '../../store/toast';
import { makeStyles } from '../../theme';
import { MatchOverlay } from './MatchOverlay';
import { PersonDetails } from './PersonDetails';
import { PersonMenu } from './PersonMenu';
import { PhotoCarousel } from './PhotoCarousel';
import {
  AppScreen,
  BackHeader,
  BoostBadge,
  Button,
  CardFrame,
  DemoBadge,
  ErrorState,
  PlanBadge,
  Skeleton,
} from './components';

/** Perfil completo de alguém, ou o próprio, como os outros o veem. */
export function PersonScreen({ id }: { id: string }) {
  const styles = useStyles();
  const router = useRouter();
  const myId = useAccount((state) => state.account?.profile?.id);
  const isMe = id === 'me' || id === myId;
  const connection = useInbox((state) =>
    state.connections.find((item) => item.person.id === id),
  );
  const canAnswer = useInbox((state) =>
    state.received.some((item) => item.person.id === id),
  );

  const [person, setPerson] = useState<Person | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [match, setMatch] = useState<{
    person: Person;
    matchId: string;
  } | null>(null);

  const target = isMe ? myId : id;
  useEffect(() => {
    let active = true;
    if (target) {
      api
        .person(target)
        .then((found) => active && setPerson(found))
        .catch((cause) => active && setError(messageOf(cause)));
    }
    return () => {
      active = false;
    };
  }, [target, attempt]);

  async function answer(kind: SwipeKind) {
    if (!person) {
      return;
    }
    setBusy(true);
    try {
      const { matchId } = await api.swipe(person.id, kind);
      void refreshInbox();
      if (matchId) {
        setMatch({ person, matchId });
      } else {
        showToast(kind === 'pass' ? 'Curtida dispensada.' : 'Curtida enviada.');
        leave();
      }
    } catch (cause) {
      showError(cause);
    } finally {
      setBusy(false);
    }
  }

  function leave() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/likes');
    }
  }

  return (
    <AppScreen maxWidth={520} edges={['top', 'bottom']}>
      <BackHeader
        title={isMe ? 'Como os outros veem você' : (person?.name ?? 'Perfil')}
        right={
          person && !isMe ? (
            <PersonMenu
              person={person}
              matchId={connection?.matchId}
              onGone={leave}
            />
          ) : undefined
        }
      />
      {error && !person ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setError('');
            setAttempt(attempt + 1);
          }}
        />
      ) : !person ? (
        <View style={styles.body}>
          <Skeleton height={420} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.body}
        >
          <View style={styles.gallery}>
            <CardFrame frame={person.frame} radius={18}>
              <PhotoCarousel
                photos={person.photos.map((photo) => photo.source)}
                label={person.name}
                swipeable
              />
            </CardFrame>
            {person.fictional && (
              <View style={styles.badge} pointerEvents="none">
                <DemoBadge />
              </View>
            )}
          </View>
          <Text style={styles.name}>
            {person.name}
            {person.age !== null && (
              <Text style={styles.age}> {person.age}</Text>
            )}
          </Text>
          {(person.badge || person.boosted) && (
            <View style={styles.badges}>
              {person.badge && <PlanBadge />}
              {person.boosted && <BoostBadge />}
            </View>
          )}
          <PersonDetails person={person} />
        </ScrollView>
      )}
      {person && !isMe && (canAnswer || connection) && (
        <View style={styles.actions}>
          {connection ? (
            <View style={styles.flex}>
              <Button
                label="Conversar"
                icon="chat"
                onPress={() =>
                  router.push({
                    pathname: '/chat/[matchId]',
                    params: { matchId: connection.matchId },
                  })
                }
              />
            </View>
          ) : (
            <>
              <View style={styles.flex}>
                <Button
                  label="Passar"
                  icon="close"
                  variant="secondary"
                  disabled={busy}
                  onPress={() => answer('pass')}
                />
              </View>
              <View style={styles.flex}>
                <Button
                  label="Curtir"
                  icon="heart"
                  busy={busy}
                  onPress={() => answer('like')}
                />
              </View>
            </>
          )}
        </View>
      )}
      <MatchOverlay
        match={match}
        onClose={() => {
          setMatch(null);
          leave();
        }}
      />
    </AppScreen>
  );
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1 },
  body: { paddingHorizontal: 16, paddingBottom: 28 },
  gallery: {
    width: '100%',
    aspectRatio: 4 / 5,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: c.surfaceHigh,
  },
  badges: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  badge: { position: 'absolute', top: 22, left: 12 },
  name: {
    color: c.text,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginTop: 16,
    marginBottom: 8,
  },
  age: { fontWeight: '400' },
  actions: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
}));
