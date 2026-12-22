export function clockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function startOfDay(date: Date): number {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
}

/** "Hoje", "Ontem" ou a data; `now` existe para os testes. */
export function dayLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (days <= 0) {
    return 'Hoje';
  }
  if (days === 1) {
    return 'Ontem';
  }
  return date.toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  });
}

/** Horário se for de hoje; senão, o dia. Para listas. */
export function shortWhen(iso: string, now: Date = new Date()): string {
  const label = dayLabel(iso, now);
  return label === 'Hoje' ? clockTime(iso) : label;
}
