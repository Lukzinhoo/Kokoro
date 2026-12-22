import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Icon } from '../../components/icons/Icon';
import { api } from '../../data';
import type { Membership, PlanId } from '../../data/types';
import { PLANS, isBoosted, nextBoost, planOf } from '../../domain/plans';
import { refreshAccount, useAccount } from '../../store/account';
import { showError, showToast } from '../../store/toast';
import { makeStyles, useColors } from '../../theme';
import { AppScreen, BackHeader, Button, Section } from './components';

const when = (date: Date) =>
  date.toLocaleString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

/** Destaque semanal do Sensei: o que está valendo e quando volta. */
function Boost({
  membership,
  paused,
}: {
  membership: Membership;
  paused: boolean;
}) {
  const styles = useStyles();
  const [busy, setBusy] = useState(false);
  const active = isBoosted(membership);
  const next = nextBoost(membership);

  async function boost() {
    setBusy(true);
    try {
      await api.boost();
      await refreshAccount();
      showToast('Seu perfil está em destaque.');
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title="Destaque semanal">
      <Text style={styles.text}>
        {active
          ? `Seu perfil está em destaque até ${when(new Date(membership.boostedUntil!))}.`
          : 'Por 24 horas você aparece antes para quem combina com você, com o aviso “Em destaque” no cartão.'}
      </Text>
      {api.mode === 'demo' && (
        <Text style={styles.hint}>
          Na demonstração não há outras pessoas para ver você. O destaque
          aparece só em “Ver como aparece”.
        </Text>
      )}
      {next ? (
        <Text style={styles.hint}>Próximo destaque: {when(next)}.</Text>
      ) : (
        <View style={styles.action}>
          <Button
            label="Usar destaque agora"
            icon="star"
            busy={busy}
            disabled={paused}
            onPress={boost}
          />
          {paused && (
            <Text style={styles.hint}>
              Reative seu perfil em Configurações para usar o destaque.
            </Text>
          )}
        </View>
      )}
    </Section>
  );
}

export function PlansScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const account = useAccount((state) => state.account);
  const [busy, setBusy] = useState<PlanId | null>(null);
  if (!account) {
    return <AppScreen>{null}</AppScreen>;
  }
  const { membership } = account;

  async function choose(plan: PlanId) {
    setBusy(plan);
    try {
      await api.choosePlan(plan);
      await refreshAccount();
      showToast(
        plan === 'free'
          ? 'Você voltou para o plano grátis.'
          : `Plano ${planOf(plan).name} ativado, sem cobrança.`,
      );
    } catch (error) {
      showError(error);
    } finally {
      setBusy(null);
    }
  }

  return (
    <AppScreen edges={['top', 'bottom']}>
      <BackHeader title="Planos" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <View style={styles.notice}>
          <Icon name="info" size={20} color={colors.gold} />
          <Text style={styles.noticeText}>
            {membership.trialOpen
              ? 'Fase de testes: você pode experimentar os planos sem pagar. Os preços ainda não foram definidos e não pedimos cartão nem Pix.'
              : 'Os planos pagos ainda não estão disponíveis. Tudo do plano Otaku continua grátis.'}
          </Text>
        </View>

        {membership.plan === 'sensei' && (
          <Boost membership={membership} paused={account.paused} />
        )}

        {PLANS.map((plan) => {
          const current = plan.id === membership.plan;
          const free = plan.id === 'free';
          return (
            <View
              key={plan.id}
              style={[styles.plan, current && styles.planCurrent]}
            >
              <Text aria-hidden style={styles.kanji}>
                {plan.kanji}
              </Text>
              <View style={styles.planTop}>
                <Text accessibilityRole="header" style={styles.planName}>
                  {plan.name}
                </Text>
                {current && <Text style={styles.current}>Seu plano</Text>}
              </View>
              <Text style={styles.price}>
                {free ? 'Grátis' : 'Preço em breve'}
              </Text>
              <Text style={styles.text}>{plan.about}</Text>
              <View style={styles.benefits}>
                {plan.benefits.map((benefit) => (
                  <View key={benefit} style={styles.benefit}>
                    <Icon name="check" size={17} color={colors.success} />
                    <Text style={styles.benefitText}>{benefit}</Text>
                  </View>
                ))}
              </View>
              {!current && (
                <Button
                  label={
                    free
                      ? 'Voltar para o Otaku'
                      : membership.trialOpen
                        ? `Experimentar ${plan.name}`
                        : `${plan.name} em breve`
                  }
                  variant={free ? 'secondary' : 'primary'}
                  busy={busy === plan.id}
                  disabled={busy !== null || (!free && !membership.trialOpen)}
                  onPress={() => choose(plan.id)}
                />
              )}
              {current && !free && (
                <Button
                  label="Mudar meu estilo"
                  icon="pencil"
                  onPress={() => router.push('/style')}
                />
              )}
            </View>
          );
        })}
        <Text style={styles.hint}>
          Ao voltar para o Otaku, seu estilo e seus filtros ficam guardados e
          deixam de valer até você ter um plano de novo.
        </Text>
      </ScrollView>
    </AppScreen>
  );
}

const useStyles = makeStyles((c) => ({
  container: { paddingHorizontal: 16, paddingBottom: 36, gap: 14 },
  notice: {
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderColor: c.gold,
    borderRadius: 14,
    padding: 14,
  },
  noticeText: { flex: 1, color: c.text, fontSize: 15, lineHeight: 21 },
  plan: {
    borderRadius: 18,
    borderWidth: 2,
    borderColor: c.surface,
    backgroundColor: c.surface,
    padding: 18,
    overflow: 'hidden',
  },
  planCurrent: { borderColor: c.accent },
  kanji: {
    position: 'absolute',
    top: -6,
    right: 10,
    color: c.surfaceHigh,
    fontSize: 64,
    lineHeight: 88,
    fontWeight: '800',
  },
  planTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  planName: {
    color: c.text,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  current: {
    color: '#FFFFFF',
    backgroundColor: c.accentStrong,
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 3,
    fontSize: 12,
    fontWeight: '700',
  },
  price: { color: c.gold, fontSize: 15, fontWeight: '700', marginTop: 2 },
  text: { color: c.textSoft, fontSize: 15, lineHeight: 22, marginTop: 6 },
  benefits: { gap: 10, marginTop: 14, marginBottom: 18 },
  benefit: { flexDirection: 'row', gap: 10 },
  benefitText: { flex: 1, color: c.text, fontSize: 15, lineHeight: 21 },
  hint: { color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 8 },
  action: { marginTop: 14 },
}));
