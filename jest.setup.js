/* global jest */
jest.mock('react-native-bootsplash', () => ({
  hide: jest.fn(() => Promise.resolve()),
  show: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Icon');
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'MaterialIcon');

jest.mock('react-native-mmkv-storage', () => ({
  MMKVLoader: jest.fn().mockImplementation(() => ({
    withInstanceID: jest.fn().mockReturnThis(),
    withEncryption: jest.fn().mockReturnThis(),
    initialize: jest.fn().mockReturnValue({
      getStringAsync: jest.fn(),
      setStringAsync: jest.fn(),
      getBoolAsync: jest.fn().mockRejectedValue(new Error('Not found in test')),
      setBoolAsync: jest.fn(),
      removeItem: jest.fn(),
      clearStore: jest.fn(),
    }),
  })),
}));
