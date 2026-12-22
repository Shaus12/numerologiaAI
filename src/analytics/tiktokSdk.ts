import { Platform } from 'react-native';
import * as Application from 'expo-application';
import { TikTokBusiness } from 'react-native-tiktok-business-sdk';

/** TikTok App ID from TikTok Events Manager (Mobile App Events) */
const TIKTOK_APP_ID = '7641209005494665237';

/** App Secret from TikTok Events Manager → App settings */
const APP_SECRET = process.env.EXPO_PUBLIC_TIKTOK_APP_SECRET ?? '';

function getNativeAppId(): string {
  return (
    Application.applicationId ??
    (Platform.OS === 'ios'
      ? 'com.numerology.numerologiaai'
      : 'com.numerology.numerologiaai')
  );
}

/**
 * Initializes TikTok Mobile App Events SDK (no ATT flow).
 * Requires EXPO_PUBLIC_TIKTOK_APP_SECRET from TikTok Events Manager.
 *
 * Note: `react-native-tiktok-business-sdk` types the credential param as
 * `accessToken`, but for the Mobile App Events SDK you pass the App Secret.
 */
export function initializeTikTokSdk(): void {
  if (!APP_SECRET) {
    if (__DEV__) {
      console.warn(
        '[TikTok] EXPO_PUBLIC_TIKTOK_APP_SECRET is not set. Add it to .env (see .env.example).'
      );
    }
    return;
  }

  void TikTokBusiness.initializeSdk(
    getNativeAppId(),
    TIKTOK_APP_ID,
    APP_SECRET,
    __DEV__
  ).catch(() => {
    // Missing native build (e.g. Expo Go) or SDK init failure — do not affect app UX
  });
}
