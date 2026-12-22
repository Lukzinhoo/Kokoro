import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ARCHETYPES, ARCHETYPE_OPTIONS } from '../../../domain/options';
import type { UniversePreferences } from './UniverseBuilderStep';
import { ContinueButton, StepHeader } from './ui';

const BIO_MAX = 500;

const QUESTIONS: {
  field: 'archetype' | 'exercise' | 'drinking' | 'smoking' | 'pets';
  title: string;
  options: [value: string, label: string][];
}[] = [
  {
    field: 'archetype',
    title: 'Que personagem você seria?',
    options: ARCHETYPE_OPTIONS.map(({ id, label }) => [id, label]),
  },
  {
    field: 'exercise',
    title: 'Você pratica atividade física?',
    options: [
      ['daily', 'Todos os dias'],
      ['frequently', 'Frequentemente'],
      ['sometimes', 'Às vezes'],
      ['never', 'Não pratico'],
    ],
  },
  {
    field: 'drinking',
    title: 'Você bebe?',
    options: [
      ['socially', 'Socialmente'],
      ['occasionally', 'De vez em quando'],
      ['frequently', 'Frequentemente'],
      ['never', 'Não bebo'],
    ],
  },
  {
    field: 'smoking',
    title: 'Você fuma?',
    options: [
      ['never', 'Não fumo'],
      ['socially', 'Socialmente'],
      ['frequently', 'Frequentemente'],
      ['quitting', 'Tentando parar'],
    ],
  },
  {
    field: 'pets',
    title: 'Tem animais de estimação?',
    options: [
      ['dog', 'Cachorro'],
      ['cat', 'Gato'],
      ['other', 'Outros animais'],
      ['none', 'Não tenho'],
      ['want', 'Gostaria de ter'],
    ],
  },
];

interface StepProps {
  universe: UniversePreferences;
  onChange: (universe: UniversePreferences) => void;
  onNext: () => void;
}

/** As quatro perguntas em uma tela só. Todas são opcionais. */
export function LifestyleStep({ universe, onChange, onNext }: StepProps) {
  const answered = QUESTIONS.some(({ field }) => universe[field].length > 0);

  function choose(field: (typeof QUESTIONS)[number]['field'], value: string) {
    if (field !== 'pets') {
      // Tocar de novo desfaz a resposta.
      onChange({
        ...universe,
        [field]: universe[field] === value ? '' : value,
      });
      return;
    }
    const without = universe.pets.filter((pet) => pet !== value);
    const adding = without.length === universe.pets.length;
    onChange({
      ...universe,
      pets: !adding
        ? without
        : value === 'none'
          ? ['none']
          : [...without.filter((pet) => pet !== 'none'), value],
    });
  }

  return (
    <View>
      <StepHeader
        chapter="第三章 • CAPÍTULO 03"
        title="Seu jeito de ser"
        description="Responda só o que quiser. Dá para mudar depois."
      />
      {QUESTIONS.map(({ field, title, options }) => (
        <View
          key={field}
          accessibilityRole={field === 'pets' ? undefined : 'radiogroup'}
          accessibilityLabel={title}
          style={styles.question}
        >
          <Text style={styles.questionTitle}>{title}</Text>
          <View style={styles.options}>
            {options.map(([value, label]) => {
              const selected =
                field === 'pets'
                  ? universe.pets.includes(value)
                  : universe[field] === value;
              return (
                <Pressable
                  key={value}
                  accessibilityRole={field === 'pets' ? 'checkbox' : 'radio'}
                  aria-checked={selected}
                  onPress={() => choose(field, value)}
                  style={({ pressed }) => [
                    styles.option,
                    selected && styles.optionSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.optionText}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
          {field === 'archetype' && universe.archetype in ARCHETYPES && (
            <Text accessibilityLiveRegion="polite" style={styles.about}>
              {ARCHETYPES[universe.archetype][1]}.
            </Text>
          )}
        </View>
      ))}
      <ContinueButton
        label={answered ? 'Continuar' : 'Pular por enquanto'}
        onPress={onNext}
      />
    </View>
  );
}

export function BioStep({ universe, onChange, onNext }: StepProps) {
  const empty = universe.bio.trim() === '';
  return (
    <View>
      <StepHeader
        chapter="第三章 • CAPÍTULO 03"
        title="Conte sobre você"
        description="Uma boa bio rende conversa. O que você está assistindo? Como é o seu fim de semana?"
      />
      <TextInput
        value={universe.bio}
        onChangeText={(bio) => onChange({ ...universe, bio })}
        placeholder="Ex.: Amo Frieren, cozinho nos fins de semana e topo qualquer maratona."
        placeholderTextColor="#BDA6C9"
        accessibilityLabel="Sobre mim"
        multiline
        maxLength={BIO_MAX}
        style={styles.bio}
      />
      <View style={styles.bioFooter}>
        <Text style={styles.hint}>
          Evite telefone, endereço e outros dados pessoais.
        </Text>
        <Text style={styles.hint}>
          {universe.bio.length}/{BIO_MAX}
        </Text>
      </View>
      <ContinueButton
        label={empty ? 'Escrever depois' : 'Continuar'}
        onPress={onNext}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  question: { marginTop: 18 },
  questionTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 10,
  },
  about: { color: '#FFC2D6', fontSize: 14, lineHeight: 20, marginTop: 10 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,111,163,0.55)',
    borderRadius: 22,
    backgroundColor: 'rgba(29,26,37,0.45)',
    paddingHorizontal: 16,
  },
  optionSelected: { backgroundColor: '#D6245F', borderColor: '#D6245F' },
  optionText: { color: '#FFFFFF', fontSize: 15, fontWeight: '500' },
  pressed: { opacity: 0.8 },
  bio: {
    minHeight: 170,
    borderWidth: 1,
    borderColor: 'rgba(255,111,163,0.65)',
    borderRadius: 18,
    backgroundColor: 'rgba(29,26,37,0.55)',
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 23,
    padding: 16,
    textAlignVertical: 'top',
  },
  bioFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
  },
  hint: { flexShrink: 1, color: '#C9B8D4', fontSize: 13, lineHeight: 18 },
});
