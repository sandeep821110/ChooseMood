import { MMKVLoader } from 'react-native-mmkv-storage';

/**
 * MMKV Storage Initialization
 * If you see 'binding not installed', ensure you have run:
 * npx react-native run-android
 */
const storage = new MMKVLoader()
  .withInstanceID('okgoo_storage_v1')
  .withEncryption()
  .initialize();

export default storage;
