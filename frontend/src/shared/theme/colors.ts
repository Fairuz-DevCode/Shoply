export const COLORS = {
  // Brand & Primary (WCAG 2.2 AA >= 4.5:1 on #FFFFFF and #FFF0ED)
  primary: '#C83216',
  primaryDark: '#A3240D',
  primaryLight: '#FFF0ED',
  secondary: '#B45309',      // Star rating & accent gold-amber (WCAG AA on white)
  star: '#D97706',           // Decorative star icon
  accent: '#047857',         // Accessible teal/emerald accent

  // Neutral palette
  background: '#F5F5F5',     // App canvas light grey
  surface: '#FFFFFF',        // Card & modal surface
  surfaceVariant: '#F9FAFB', // Input & subtle container surface
  surfaceSubtle: '#F3F4F6',  // Secondary chip / pill surface

  // Text colors (all >= 4.5:1 against #FFFFFF, #F9FAFB, and #F5F5F5)
  textPrimary: '#1A1A1A',    // Main body & headings
  textSecondary: '#595959',  // Secondary descriptions
  textMuted: '#666666',      // Captions & metadata
  placeholder: '#666666',    // Input placeholder (>= 4.5:1 on #F9FAFB)
  textLight: '#FFFFFF',      // Text on primary/dark backgrounds

  // Status colors (foreground >= 4.5:1 on both #FFFFFF and matching *Light bg)
  error: '#C81E1E',
  errorLight: '#FEF2F2',
  success: '#047857',
  successLight: '#ECFDF5',
  warning: '#92400E',
  warningLight: '#FFFBEB',
  info: '#1D4ED8',
  infoLight: '#EFF6FF',

  // Discount & promo badges (WCAG 2.2 AA >= 4.5:1)
  discountBadgeBg: '#FFE600',
  discountBadgeText: '#8A1C09',

  // Order status badge pairs
  statusPendingBg: '#FFFBEB',
  statusPendingText: '#92400E',
  statusProcessingBg: '#EFF6FF',
  statusProcessingText: '#1D4ED8',
  statusShippedBg: '#F5F3FF',
  statusShippedText: '#5B21B6',
  statusDeliveredBg: '#ECFDF5',
  statusDeliveredText: '#047857',
  statusCancelledBg: '#FEF2F2',
  statusCancelledText: '#C81E1E',

  // Borders & Dividers
  border: '#E2E8F0',
  borderLight: '#F0F0F0',
  borderDark: '#CBD5E1',

  // Overlay & Shadows
  overlay: 'rgba(0, 0, 0, 0.5)',
  shadow: '#000000',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
} as const;

export const BORDER_RADIUS = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

// Minimum accessible typography scale (no critical UI text < 12px, inputs >= 16px)
export const TYPOGRAPHY = {
  caption: {
    fontSize: 12,
    lineHeight: 16,
  },
  bodySmall: {
    fontSize: 14,
    lineHeight: 20,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  input: {
    fontSize: 16,
    lineHeight: 22,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600' as const,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '700' as const,
  },
  heading: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700' as const,
  },
  tabularNums: {
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
} as const;

export const TOUCH_TARGET = {
  minSize: 44,
} as const;
