import { create } from 'zustand';

import { messageOf } from '../data/errors';

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'error';
}

export const useToast = create<{ toast: Toast | null }>(() => ({
  toast: null,
}));

let counter = 0;

export function showToast(text: string, tone: Toast['tone'] = 'info'): void {
  counter += 1;
  useToast.setState({ toast: { id: counter, text, tone } });
}

export function showError(error: unknown): void {
  showToast(messageOf(error), 'error');
}
