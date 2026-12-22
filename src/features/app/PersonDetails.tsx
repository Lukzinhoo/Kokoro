import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { Icon, type IconName } from '../../components/icons/Icon';
import type { Person } from '../../data/types';
import { sharedBetween } from '../../domain/compatibility';
import { ARCHETYPES, GENDER_LABELS, WATCH_LABELS } from '../../domain/options';
import { PROFILE_THEMES } from '../../domain/plans';
import {
  GENRE_LABELS,
  INTENTION_LABELS,
  INTEREST_LABELS,
  LIFESTYLE_LABELS,
  ORIENTATION_LABELS,
  labelOf,
} from '../../domain/profile';
import { useAccount } from '../../store/account';
import { ON_PHOTO, makeStyles, useColors } from '../../theme';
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
    person.exercise &&
      `Exercício: ${labelOf(LIFESTYLE_LABELS, person.exercise)}`,
    person.drinking && `Bebida: ${labelOf(LIFESTYLE_LABELS, person.drinking)}`,
    person.smoking && `Fumo: ${labelOf(LIFESTYLE_LABELS, person.smoking)}`,
    ...person.pets.map((pet) => `Pet: ${labelOf(LIFESTYLE_LABELS, pet)}`),
  ].filter(Boolean);

  const [archetype, about] = ARCHETYPES[person.archetype] ?? [];
  const sheet: [string, string][] = [
    ...(archetype
      ? [
          ['Arquétipo', `${archetype}: ${about.toLowerCase()}`] as [
            string,
            string,
          ],
        ]
      : []),
    ...(person.watchMode
      ? [
          ['Assiste', labelOf(WATCH_LABELS, person.watchMode)] as [
            string,
            string,
          ],
        ]
      : []),
    ...(person.favoriteCharacter
      ? [['Personagem favorito', person.favoriteCharacter] as [string, string]]
      : []),
  ];

  const groups: [string, string[]][] = [
    ['Animes favoritos', person.animes],
    ['Gêneros', person.genres.map((id) => labelOf(GENRE_LABELS, id))],
    ['Interesses', person.interests.map((id) => labelOf(INTEREST_LABELS, id))],
    ['Estilo de vida', lifestyle],
  ];

  const theme = PROFILE_THEMES[person.theme];
  const white = theme && { color: ON_PHOTO.text };
  const soft = theme && { color: ON_PHOTO.soft };

  return (
    <View>
      <View style={theme && styles.themed}>
        {theme && (
          <>
            <LinearGradient
              colors={theme.colors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Text aria-hidden style={styles.themeKanji}>
              {theme.kanji}
            </Text>
          </>
        )}
        {person.bio !== '' && (
          <Text style={[styles.bio, white]}>{person.bio}</Text>
        )}
        <View style={styles.facts}>
          {facts.map(
            ([icon, text], index) =>
              text && (
                <View key={index} style={styles.fact}>
                  <Icon
                    name={icon}
                    size={18}
                    color={theme ? ON_PHOTO.soft : colors.muted}
                  />
                  <Text style={[styles.factText, white]}>{text}</Text>
                </View>
              ),
          )}
        </View>
        {sheet.length > 0 && (
          <View style={[styles.sheet, theme && styles.themedSheet]}>
            <Text style={[styles.sheetTitle, white]}>
              Ficha de personagem <Text aria-hidden>設定</Text>
            </Text>
            {sheet.map(([name, value]) => (
              <View key={name} style={styles.sheetRow}>
                <Text style={[styles.sheetName, soft]}>{name}</Text>
                <Text style={[styles.sheetValue, white]}>{value}</Text>
              </View>
            ))}
          </View>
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
  themed: { borderRadius: 18, overflow: 'hidden', padding: 16 },
  themeKanji: {
    position: 'absolute',
    right: 4,
    top: -14,
    color: 'rgba(255,255,255,0.12)',
    fontSize: 130,
    lineHeight: 170,
    fontWeight: '800',
  },
  themedSheet: {
    borderColor: 'rgba(255,255,255,0.35)',
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  facts: { gap: 10 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  factText: { flex: 1, color: c.text, fontSize: 15 },
  sheet: {
    borderWidth: 1,
    borderColor: c.accent,
    borderRadius: 14,
    padding: 14,
    gap: 10,
    marginTop: 20,
  },
  sheetTitle: { color: c.accent, fontSize: 15, fontWeight: '700' },
  sheetRow: { gap: 2 },
  sheetName: { color: c.muted, fontSize: 13 },
  sheetValue: { color: c.text, fontSize: 15, lineHeight: 21 },
  title: {
    color: c.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 10,
  },
  hint: { color: c.muted, fontSize: 13, marginTop: 16 },
}));
