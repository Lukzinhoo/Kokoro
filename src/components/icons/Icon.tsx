import Svg, { Path } from 'react-native-svg';

/** Ícones do app em um só traço (24×24). */
const ICONS = {
  cards: {
    d: 'M8.5 5.5 17 3.6a1.8 1.8 0 0 1 2.2 1.4l2 9.4a1.8 1.8 0 0 1-1.4 2.2l-2.3.5M5 7h8.2A1.8 1.8 0 0 1 15 8.800v10.400A1.800 1.800 0 0 1 13.200 21H5a1.800 1.800 0 0 1-1.800-1.800V8.800A1.800 1.800 0 0 1 5 7Z',
  },
  heart: {
    d: 'M12 20.500S3.500 15.600 3.500 9.400A4.700 4.700 0 0 1 12 6.700a4.700 4.700 0 0 1 8.500 2.700c0 6.200-8.500 11.100-8.500 11.100Z',
  },
  chat: {
    d: 'M12 3.500c5 0 9 3.500 9 7.900s-4 7.900-9 7.900c-1.100 0-2.200-.2-3.200-.5L4 20.500l1.300-3.900A7.300 7.300 0 0 1 3 11.400C3 7 7 3.500 12 3.500Z',
  },
  user: {
    d: 'M12 12a4.200 4.200 0 1 0 0-8.400 4.200 4.200 0 0 0 0 8.400ZM4 20.500c.6-3.900 3.900-6 8-6s7.400 2.100 8 6',
  },
  close: { d: 'M6 6l12 12M18 6 6 18' },
  undo: { d: 'M8.500 5 4 9.500 8.500 14M4.500 9.500h9a5.500 5.500 0 0 1 0 11H9' },
  info: { d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5.500M12 7.500v.1' },
  down: { d: 'M12 5v14M6 13l6 6 6-6' },
  back: { d: 'M15 5l-7 7 7 7' },
  chevron: { d: 'M9 5l7 7-7 7' },
  send: { d: 'M12 19V5M6 11l6-6 6 6' },
  pin: {
    d: 'M12 21s7-6.200 7-11.500a7 7 0 1 0-14 0C5 14.800 12 21 12 21ZM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z',
  },
  pencil: { d: 'M4 20l1-4.500L16.500 4a2 2 0 0 1 2.900 0l.6.6a2 2 0 0 1 0 2.900L8.500 19 4 20Z' },
  logout: { d: 'M14 4H6a1.500 1.500 0 0 0-1.500 1.500v13A1.500 1.500 0 0 0 6 20h8M10 12h10.500M17 8.500l3.500 3.500-3.500 3.500' },
  trash: { d: 'M4.500 6.500h15M9.500 6.500V4h5v2.500M6.500 6.500l.8 14h9.400l.8-14M10.500 10.500v6M13.500 10.500v6' },
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 24,
  color = '#FFFFFF',
  strokeWidth = 2,
  filled = false,
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  filled?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={ICONS[name].d}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={filled ? color : 'none'}
      />
    </Svg>
  );
}
