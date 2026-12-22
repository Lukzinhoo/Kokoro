import { Text, View } from 'react-native';

import { Icon, type IconName } from '../../components/icons/Icon';
import type { Person } from '../../data/types';
import { sharedBetween } from '../../domain/compatibility';
import { GENDER_LABELS } from '../../domain/options';
import {
  GENRE_LABELS,
  INTENTION_LABELS,
  INTEREST_LABELS,
  LIFESTYLE_LABELS,
  ORIENTATION_LABELS,
  labelOf,
} from '../../domain/profile';
import { useAccount } from '../../store/account';
import { makeStyles, useColors } from '../../theme';
import { Chips } from './components';

export function placeOf(person: Person): string {
  return [
    person.city,
    person.distanceKm !== null &&
      (person.distanceKm <= 5
        ? 'a menos de 5 km'
        : `a cerca de ${person.distanceKm} km`),
  ]
    .filter(Boolean)
    .join(' • ');
}

/** Rótulos do que a pessoa tem em comum comigo. */
export function useShared(person: Person | null): string[] {
  const me = useAccount((state) => state.account?.profile);
  if (!me || !person || person.id === me.id) {
    return [];
  }
  const shared = sharedBetween(me, person);
  return [
    ...shared.animes,
    ...shared.genres.map((id) => labelOf(GENRE_LABELS, id)),
    ...shared.interests.map((id) => labelOf(INTEREST_LABELS, id)),
  ];
}

/** Informações do perfil. Só aparece o que a pessoa decidiu mostrar. */
export function PersonDetails({ person }: { person: Person }) {
  const styles = useStyles();
  const colors = useColors();
  const shared = useShared(person);

  const facts: [IconName, string | null][] = [
    ['heart', labelOf(INTENTION_LABELS, person.intention)],
    ['pin', placeOf(person)],
    ['user', person.gender && labelOf(GENDER_LABELS, person.gender)],
    [
      'user',
      person.orientation && labelOf(ORIENTATION_LABELS, person.orientation),
    ],
    ['cards', person.job],
    ['star', person.education],
    ['chat', person.languages.join(', ')],
  ];
  const lifestyle = [
    person.exercise && `Exercício: ${labelOf(LIFESTYLE_LABELS, person.exercise)}`,
    person.drinking && `Bebida: ${labelOf(LIFESTYLE_LABELS, person.drinking)}`,
    person.smoking && `Fumo: ${labelOf(LIFESTYLE_LABELS, person.smoking)}`,
    ...person.pets.map((pet) => `Pet: ${labelOf(LIFESTYLE_LABELS, pet)}`),
  ].filter(Boolean);

  const groups: [string, string[]][] = [
    ['Animes favoritos', person.animes],
    ['Gêneros', person.genres.map((id) => labelOf(GENRE_LABELS, id))],
    ['Interesses', person.interests.map((id) => labelOf(INTEREST_LABELS, id))],
    ['Estilo de vida', lifestyle],
  ];

  return (
    <View>
      {person.bio !== '' && <Text style={styles.bio}>{person.bio}</Text>}
      <View style={styles.facts}>
        {facts.map(
          ([icon, text], index) =>
            text && (
              <View key={index} style={styles.fact}>
                <Icon name={icon} size={18} color={colors.muted} />
                <Text style={styles.factText}>{text}</Text>
              </View>
            ),
        )}
      </View>
      {groups.map(
        ([title, items]) =>
          items.length > 0 && (
            <View key={title}>
              <Text style={styles.title}>{title}</Text>
              <Chips items={items} highlighted={shared} />
            </View>
          ),
      )}
      {shared.length > 0 && (
        <Text style={styles.hint}>
          O contorno rosa marca o que vocês têm em comum.
        </Text>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  bio: { color: c.textSoft, fontSize: 16, lineHeight: 23, marginBottom: 14 },
  facts: { gap: 10 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  factText: { flex: 1, color: c.text, fontSize: 15 },
  title: {
    color: c.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 10,
  },
  hint: { color: c.muted, fontSize: 13, marginTop: 16 },
}));
