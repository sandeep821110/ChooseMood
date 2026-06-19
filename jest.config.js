module.exports = {
  preset: '@react-native/jest-preset',
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-vector-icons|react-native-safe-area-context|react-native-screens|react-native-bootsplash|react-native-mmkv-storage|react-redux|@reduxjs|redux|axios|immer)/)',
  ],
  setupFiles: ['./jest.setup.js'],
};
