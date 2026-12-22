import 'react-native-gesture-handler';
import { registerRootComponent } from 'expo';

import { initializeTikTokSdk } from './src/analytics/tiktokSdk';
import App from './App';

initializeTikTokSdk();

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
