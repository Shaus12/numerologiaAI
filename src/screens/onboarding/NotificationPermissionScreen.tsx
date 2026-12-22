import React, { useCallback, useEffect } from 'react';
import {
    View,
    StyleSheet,
    Pressable,
    Platform,
    BackHandler,
    Text,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Bell, Sparkles } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { RootStackParamList } from '../../navigation/types';
import { AnalysisMagicalBackground } from '../../components/analysis/AnalysisMagicalBackground';
import { MysticalText } from '../../components/ui/MysticalText';
import { Colors } from '../../constants/Colors';
import { useSettings } from '../../context/SettingsContext';
import type { Language } from '../../utils/translations';
import {
    requestNotificationPermissions,
    scheduleDailyMorningReminder,
    scheduleNextPathNotification,
    scheduleStep1SkippedEveningNotification,
} from '../../utils/notifications';

const NOTIFICATION_STORAGE_KEY = 'profile_notifications_enabled';
const NOTIFICATION_FIRST_HOME_PROMPT_KEY = 'notification_first_home_prompt_v1';

type Props = NativeStackScreenProps<RootStackParamList, 'NotificationPermission'>;

export const NotificationPermissionScreen: React.FC<Props> = ({ navigation, route }) => {
    const { t, language } = useSettings();
    const insets = useSafeAreaInsets();
    const mainParams = route.params;
    const isEveningVariant = (route.params as any)?.variant === 'evening';
    const isPathVariant = (route.params as any)?.variant === 'path' || isEveningVariant;

    useEffect(() => {
        AsyncStorage.setItem(NOTIFICATION_FIRST_HOME_PROMPT_KEY, '1').catch(() => {});
    }, []);

    const goDashboard = useCallback(() => {
        AsyncStorage.setItem(NOTIFICATION_FIRST_HOME_PROMPT_KEY, '1').catch(() => {});
        const tabParams = mainParams ? { ...mainParams } : undefined;
        if (tabParams && 'variant' in tabParams) {
            delete (tabParams as any).variant;
        }
        navigation.reset({
            index: 0,
            routes: [{ name: 'MainTabs', params: tabParams as any }],
        });
    }, [navigation, mainParams]);

    useEffect(() => {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            goDashboard();
            return true;
        });
        return () => sub.remove();
    }, [goDashboard]);

    const onMaybeLater = useCallback(() => {
        goDashboard();
    }, [goDashboard]);

    const onEnable = useCallback(async () => {
        const granted = await requestNotificationPermissions();
        if (granted) {
            try {
                await AsyncStorage.setItem(NOTIFICATION_STORAGE_KEY, 'true');
                const lang = (mainParams?.language ?? language ?? 'English') as Language;
                await scheduleDailyMorningReminder(lang);
                await scheduleNextPathNotification(lang);
                await scheduleStep1SkippedEveningNotification(lang);
            } catch (e) {
                console.warn('NotificationPermission: schedule reminder failed', e);
            }
        }
        goDashboard();
    }, [goDashboard, mainParams?.language, language]);

    const bullets = isEveningVariant
        ? [
            t('notifPermissionEveningBullet1'),
            t('notifPermissionEveningBullet2'),
            t('notifPermissionEveningBullet3'),
        ]
        : isPathVariant
        ? [
            t('notifPermissionPathBullet1'),
            t('notifPermissionPathBullet2'),
            t('notifPermissionPathBullet3'),
        ]
        : [
            t('notifPermissionBullet1'),
            t('notifPermissionBullet2'),
            t('notifPermissionBullet3'),
        ];

    const headlineText = isEveningVariant
        ? t('notifPermissionEveningHeadline')
        : isPathVariant
        ? t('notifPermissionPathHeadline')
        : t('notifPermissionHeadline');

    return (
        <View style={styles.root}>
            <AnalysisMagicalBackground />
            <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
                <View style={styles.content}>
                    <View style={styles.heroVisual}>
                        <View style={styles.glowRing} />
                        <LinearGradient
                            colors={['rgba(212,175,55,0.35)', 'rgba(80,50,120,0.5)', 'rgba(12,8,22,0.9)']}
                            style={styles.iconOrb}
                        >
                            <Bell color={Colors.primary} size={44} strokeWidth={1.6} />
                        </LinearGradient>
                        <View style={styles.sparkleCluster} pointerEvents="none">
                            <Sparkles color="rgba(244,228,168,0.5)" size={18} style={styles.sparkleA} />
                            <Sparkles color="rgba(212,175,55,0.35)" size={14} style={styles.sparkleB} />
                        </View>
                    </View>

                    <MysticalText variant="h1" style={styles.headline}>
                        {headlineText}
                    </MysticalText>

                    <View style={styles.bullets}>
                        {bullets.map((line, i) => (
                            <View key={`notif-bullet-${i}`} style={styles.bulletRow}>
                                <MysticalText style={styles.bulletText}>{line}</MysticalText>
                            </View>
                        ))}
                    </View>
                </View>

                <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
                    <Pressable
                        onPress={onEnable}
                        style={({ pressed }) => [styles.primaryCta, pressed && styles.primaryCtaPressed]}
                    >
                        <LinearGradient
                            colors={Colors.goldGradient as [string, string, string]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.primaryCtaInner}
                        >
                            <Text style={styles.primaryCtaLabel}>{t('notifPermissionEnable')}</Text>
                        </LinearGradient>
                    </Pressable>
                    <Pressable onPress={onMaybeLater} style={styles.secondaryCta} hitSlop={12}>
                        <MysticalText style={styles.secondaryLabel}>{t('notifPermissionMaybeLater')}</MysticalText>
                    </Pressable>
                </View>
            </SafeAreaView>
        </View>
    );
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#080614',
    },
    safe: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    content: {
        flex: 1,
        paddingHorizontal: 26,
        paddingTop: 32,
        justifyContent: 'center',
    },
    heroVisual: {
        alignItems: 'center',
        marginBottom: 36,
    },
    glowRing: {
        position: 'absolute',
        width: 140,
        height: 140,
        borderRadius: 70,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.25)',
        top: -12,
    },
    iconOrb: {
        width: 112,
        height: 112,
        borderRadius: 56,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: 'rgba(212,175,55,0.45)',
        ...Platform.select({
            ios: {
                shadowColor: Colors.primary,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.55,
                shadowRadius: 24,
            },
            android: { elevation: 18 },
        }),
    },
    sparkleCluster: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
    },
    sparkleA: {
        position: 'absolute',
        top: 8,
        right: '28%',
    },
    sparkleB: {
        position: 'absolute',
        bottom: 4,
        left: '22%',
    },
    headline: {
        textAlign: 'center',
        color: Colors.text,
        fontSize: 26,
        lineHeight: 34,
        fontWeight: '800',
        marginBottom: 28,
        paddingHorizontal: 4,
    },
    bullets: {
        gap: 16,
    },
    bulletRow: {
        paddingVertical: 4,
    },
    bulletText: {
        fontSize: 16,
        lineHeight: 24,
        color: 'rgba(235, 232, 248, 0.92)',
        fontWeight: '600',
    },
    footer: {
        paddingHorizontal: 26,
        paddingTop: 12,
    },
    primaryCta: {
        borderRadius: 28,
        overflow: 'hidden',
        minHeight: 56,
        ...Platform.select({
            ios: {
                shadowColor: Colors.primary,
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.4,
                shadowRadius: 18,
            },
            android: { elevation: 12 },
        }),
    },
    primaryCtaPressed: {
        opacity: 0.92,
        transform: [{ scale: 0.99 }],
    },
    primaryCtaInner: {
        minHeight: 56,
        paddingVertical: 18,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryCtaLabel: {
        color: '#1a1408',
        fontWeight: '900',
        fontSize: 17,
        letterSpacing: 0.2,
        ...Platform.select({
            ios: { fontFamily: 'Avenir Next' },
            android: { fontFamily: 'sans-serif-medium' },
        }),
    },
    secondaryCta: {
        alignItems: 'center',
        paddingVertical: 18,
    },
    secondaryLabel: {
        color: 'rgba(160, 168, 190, 0.95)',
        fontSize: 16,
        fontWeight: '600',
        textDecorationLine: 'underline',
    },
});
