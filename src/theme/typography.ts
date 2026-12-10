export const FontFamilies = {
  jakartaRegular: 'PlusJakartaSans_400Regular',
  jakartaMedium: 'PlusJakartaSans_500Medium',
  jakartaSemiBold: 'PlusJakartaSans_600SemiBold',
  jakartaBold: 'PlusJakartaSans_700Bold',
  groteskRegular: 'SpaceGrotesk_400Regular',
  groteskMedium: 'SpaceGrotesk_500Medium',
  groteskBold: 'SpaceGrotesk_700Bold',
} as const;

export const Typography = {
  displayLarge: {
    fontFamily: FontFamilies.groteskBold,
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: -1.5,
  },
  displayMedium: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.8,
  },
  headlineMedium: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.4,
  },
  titleLarge: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.2,
  },
  titleMedium: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 16,
    lineHeight: 22,
  },
  titleSmall: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 14,
    lineHeight: 20,
  },
  bodyLarge: {
    fontFamily: FontFamilies.jakartaRegular,
    fontSize: 15,
    lineHeight: 22,
  },
  bodyMedium: {
    fontFamily: FontFamilies.jakartaRegular,
    fontSize: 14,
    lineHeight: 20,
  },
  bodySmall: {
    fontFamily: FontFamilies.jakartaMedium,
    fontSize: 12,
    lineHeight: 16,
  },
  labelMedium: {
    fontFamily: FontFamilies.jakartaSemiBold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.4,
  },
  labelSmall: {
    fontFamily: FontFamilies.jakartaBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.8,
  },
} as const;
