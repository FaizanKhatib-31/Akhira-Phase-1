module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/src/**/*.test.{ts,tsx}'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '^expo-asset$': '<rootDir>/node_modules/expo/node_modules/expo-asset',
    '^expo-constants$': '<rootDir>/node_modules/expo/node_modules/expo-constants',
    '^expo-file-system$': '<rootDir>/node_modules/expo/node_modules/expo-file-system',
  },
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@shopify/flash-list|zustand))',
    '/node_modules/react-native-reanimated/plugin/',
    '/node_modules/@react-native/babel-preset/',
  ],
};
