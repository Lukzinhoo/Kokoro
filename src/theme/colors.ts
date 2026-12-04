export const colors = {
  primary: '#8B5CF6',
  primaryLight: '#C4B5FD',
  primaryDark: '#6D28D9',

  secondary: '#F5A9C9',
  sakura: '#F5A9C9',

  background: '#100B19',
  surface: '#20152F',
  surfaceLight: '#2D2040',

  text: '#FAFAFA',
  textPrimary: '#FAFAFA',
  textSecondary: '#A49BB5',
  textMuted: '#82788F',

  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',

  border: '#38294B',
  borderLight: '#514064',

  success: '#34D399',
  error: '#F87171',
  warning: '#FBBF24',
  info: '#60A5FA',

  like: '#F5A9C9',
  superLike: '#A78BFA',
  dislike: '#F87171',
  match: '#FB7185',

  overlay: 'rgba(16, 11, 25, 0.65)',
  overlayDark: 'rgba(16, 11, 25, 0.85)',

  gradient: {
    primary: ['#8B5CF6', '#6D28D9'],
    sakura: ['#F5A9C9', '#A78BFA'],
    background: ['#20152F', '#100B19'],
  },
} as const;

export type Colors = typeof colors;
