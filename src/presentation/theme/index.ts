// Sistema visual: verde pino (confianza, mercado) + caléndula para precios y acentos.
// Display: Bricolage Grotesque. Texto: DM Sans.
export const colors = {
  pine: '#1D4D3B',
  pineDeep: '#12342A',
  pineSoft: '#E3EDE7',
  marigold: '#F2B632',
  marigoldSoft: '#FDF1D3',
  paper: '#F4F6F3',
  surface: '#FFFFFF',
  ink: '#16201B',
  muted: '#66756D',
  line: '#DCE3DD',
  danger: '#C8432F',
  dangerSoft: '#FBE9E5',
  success: '#2E8B57',
  white: '#FFFFFF',
  onDark: 'rgba(255,255,255,0.72)',
};

export const fonts = {
  display: 'BricolageGrotesque_800ExtraBold',
  displayBold: 'BricolageGrotesque_700Bold',
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semibold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 10, md: 14, lg: 22, sheet: 28, pill: 999 };

// Escala tipográfica (proporción ~1.25)
export const type = {
  hero: { fontFamily: fonts.display, fontSize: 38, lineHeight: 42, letterSpacing: -1.2 },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, letterSpacing: -0.8 },
  h2: { fontFamily: fonts.displayBold, fontSize: 20, lineHeight: 25, letterSpacing: -0.3 },
  h3: { fontFamily: fonts.displayBold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  small: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17 },
  button: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 20 },
};

export const shadow = {
  soft: { boxShadow: '0px 1px 2px rgba(18, 52, 42, 0.06), 0px 4px 14px rgba(18, 52, 42, 0.06)' },
  raised: { boxShadow: '0px 12px 28px rgba(18, 52, 42, 0.28)' },
};

// Color estable para cada nombre (avatares)
const AVATAR_COLORS = ['#1D4D3B', '#B7791F', '#2F6F8F', '#8A4F7D', '#4F7A28', '#A34A3A'];
export const colorForName = (name: string) => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};
