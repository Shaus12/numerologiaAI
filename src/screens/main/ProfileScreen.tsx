import React from 'react';
import { StyleSheet, View, ScrollView, TouchableOpacity, Image, Alert, Switch, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientBackground } from '../../components/shared/GradientBackground';
import { MysticalText } from '../../components/ui/MysticalText';
import { GlassCard } from '../../components/ui/GlassCard';
import { Colors } from '../../constants/Colors';
import { Star, User, Calendar, Target, Camera, CreditCard, Globe, Shield, Trash2, FileText } from 'lucide-react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { RootStackParamList, MainTabParamList } from '../../navigation/types';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { useRevenueCat } from '../../context/RevenueCatContext';
import { useSettings } from '../../context/SettingsContext';
import type { Language } from '../../utils/translations';

const LANGUAGE_LABEL_KEYS: Record<Language, string> = {
    English: 'englishLanguage',
    Hebrew: 'hebrewLanguage',
    Spanish: 'spanishLanguage',
    Portuguese: 'portugueseLanguage',
    French: 'frenchLanguage',
    German: 'germanLanguage',
    Russian: 'russianLanguage',
    Arabic: 'arabicLanguage',
    Bulgarian: 'bulgarianLanguage',
};
import { CommonActions, CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { StackScreenProps } from '@react-navigation/stack';
import { scheduleDailyMorningReminder } from '../../utils/notifications';
import Purchases from 'react-native-purchases';
import { useUser } from '../../context/UserContext';
import { useVault } from '../../context/VaultContext';
import { useOnboardingStore } from '../../../store/onboardingStore';
import { clearCosmicPreviewCache } from '../../utils/cosmicPreviewCache';
import { NumerologyMapSection } from '../../components/profile/NumerologyMapSection';

type Props = CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList, 'Profile'>,
    StackScreenProps<RootStackParamList>
>;

export const ProfileScreen: React.FC<Props> = ({ route, navigation }) => {
    const { language, t, isRTL } = useSettings();
    const { clearUserData, userProfile, numerologyResults, saveUserProfile } = useUser();
    const { resetVault } = useVault();

    // Use context (persistent) data as primary, route.params as fallback
    const name = userProfile?.name ?? route.params?.name;
    const lifePath = numerologyResults?.lifePath ?? route.params?.lifePath;
    const destiny = numerologyResults?.destiny ?? route.params?.destiny;
    const soulUrge = numerologyResults?.soulUrge ?? route.params?.soulUrge;
    const personality = numerologyResults?.personality ?? route.params?.personality;
    const personalYear = numerologyResults?.personalYear ?? route.params?.personalYear;
    const dailyNumber = numerologyResults?.dailyNumber ?? route.params?.dailyNumber;

    const [image, setImage] = React.useState<string | null>(userProfile?.profileImageUri ?? null);

    // Load persisted profile image when userProfile is available
    React.useEffect(() => {
        setImage(userProfile?.profileImageUri ?? null);
    }, [userProfile?.profileImageUri]);
    const { isPro, presentCustomerCenter } = useRevenueCat();

    const NOTIFICATION_STORAGE_KEY = 'profile_notifications_enabled';
    const [notificationsEnabled, setNotificationsEnabled] = React.useState(false);

    React.useEffect(() => {
        const loadStored = async () => {
            try {
                const stored = await AsyncStorage.getItem(NOTIFICATION_STORAGE_KEY);
                setNotificationsEnabled(stored === 'true');
            } catch {
                // keep default false
            }
        };
        loadStored();
    }, []);

    useFocusEffect(
        React.useCallback(() => {
            const syncState = async () => {
                try {
                    const stored = await AsyncStorage.getItem(NOTIFICATION_STORAGE_KEY);
                    const { status } = await Notifications.getPermissionsAsync();
                    const hasPermission = status === 'granted';
                    if (stored === 'true' && !hasPermission) {
                        setNotificationsEnabled(false);
                        await AsyncStorage.setItem(NOTIFICATION_STORAGE_KEY, 'false');
                    } else if (hasPermission) {
                        setNotificationsEnabled(true);
                        await AsyncStorage.setItem(NOTIFICATION_STORAGE_KEY, 'true');
                        await scheduleDailyMorningReminder(language);
                    } else {
                        setNotificationsEnabled(stored === 'true');
                    }
                } catch {
                    // keep current state
                }
            };
            syncState();
        }, [language])
    );

    const handleToggleNotification = async (value: boolean) => {
        if (value) {
            const { status: existingStatus } = await Notifications.getPermissionsAsync();
            let finalStatus = existingStatus;
            if (existingStatus !== 'granted') {
                const { status } = await Notifications.requestPermissionsAsync();
                finalStatus = status;
            }
            if (finalStatus === 'granted') {
                setNotificationsEnabled(true);
                await AsyncStorage.setItem(NOTIFICATION_STORAGE_KEY, 'true');
                await scheduleDailyMorningReminder(language);
            } else {
                Alert.alert(
                    t('notificationsDisabledTitle'),
                    t('notificationsDisabledBody'),
                    [
                        { text: t('cancel'), style: 'cancel' },
                        { text: t('openSettings'), onPress: () => Linking.openSettings() },
                    ]
                );
            }
        } else {
            setNotificationsEnabled(false);
            await AsyncStorage.setItem(NOTIFICATION_STORAGE_KEY, 'false');
            await Notifications.cancelAllScheduledNotificationsAsync();
        }
    };

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert(t('permissionNeeded'), t('galleryAccess'));
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (result.canceled || !result.assets[0]) return;

        const pickedUri = result.assets[0].uri;
        try {
            const filename = `profilePhoto_${Date.now()}.jpg`;
            const destUri = `${FileSystem.documentDirectory}${filename}`;
            await FileSystem.copyAsync({ from: pickedUri, to: destUri });
            setImage(destUri);
            const updated: Parameters<typeof saveUserProfile>[0] = {
                name: userProfile?.name ?? '',
                birthdate: userProfile?.birthdate ?? '',
                language: userProfile?.language ?? language ?? 'English',
                ...userProfile,
                profileImageUri: destUri,
            };
            await saveUserProfile(updated);
        } catch (e) {
            console.error('Failed to save profile image:', e);
            Alert.alert('', t('photoSaveError'));
        }
    };

    const handleDeleteAccount = () => {
        Alert.alert(
            t('deleteAccount'),
            t('deleteConfirm'),
            [
                { text: t('cancel'), style: 'cancel' },
                {
                    text: t('delete'),
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await clearUserData();
                            resetVault();
                            useOnboardingStore.getState().resetOnboarding();
                            clearCosmicPreviewCache();
                            await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
                            try {
                                const configured = await Purchases.isConfigured();
                                if (configured) {
                                    await Purchases.logOut();
                                }
                            } catch (e) {
                                console.warn('Purchases.logOut after delete:', e);
                            }
                            let nav: any = navigation;
                            while (nav?.getParent?.()) {
                                nav = nav.getParent();
                            }
                            nav?.dispatch?.(
                                CommonActions.reset({
                                    index: 0,
                                    routes: [{ name: 'Welcome' }],
                                }),
                            );
                        } catch (e) {
                            console.error('Delete account failed:', e);
                            Alert.alert(t('deleteAccount'), t('deleteAccountError'));
                        }
                    },
                },
            ],
        );
    };

    return (
        <GradientBackground style={styles.container}>
            <SafeAreaView style={styles.safe}>
                <ScrollView
                    contentContainerStyle={[styles.scroll, isRTL && styles.scrollRTL]}
                    keyboardShouldPersistTaps="handled"
                    delaysContentTouches={false}
                >
                    <View style={styles.header}>
                        <TouchableOpacity
                            onPress={pickImage}
                            activeOpacity={0.8}
                            style={styles.avatarBorder}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            {image ? (
                                <Image source={{ uri: image }} style={styles.avatarImage} />
                            ) : (
                                <View style={styles.avatar}>
                                    <User color={Colors.primary} size={40} />
                                </View>
                            )}
                            <View style={styles.badge}>
                                <Camera color="#000" size={12} />
                            </View>
                        </TouchableOpacity>
                        <MysticalText variant="h2" style={styles.name}>{name || t('seeker')}</MysticalText>

                        {isPro ? (
                            <TouchableOpacity style={styles.premiumLabel} onPress={presentCustomerCenter}>
                                <Star color={Colors.primary} size={16} fill={Colors.primary} />
                                <MysticalText style={styles.premiumText}>{t('premiumMember')}</MysticalText>
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity style={styles.upgradeButton} onPress={() => {
                                navigation.navigate('Paywall');
                            }}>
                                <Star color="#FFF" size={16} strokeWidth={2.5} />
                                <MysticalText style={styles.upgradeText}>{t('upgradePro')}</MysticalText>
                            </TouchableOpacity>
                        )}
                    </View>

                    {isPro && (
                        <TouchableOpacity style={styles.manageSubButton} onPress={presentCustomerCenter}>
                            <CreditCard color={Colors.textSecondary} size={16} />
                            <MysticalText style={styles.manageSubText}>{t('manageSubscription')}</MysticalText>
                        </TouchableOpacity>
                    )}

                    <NumerologyMapSection
                        lifePath={lifePath}
                        destiny={destiny}
                        soulUrge={soulUrge}
                        personality={personality}
                        destinyLabel={t('destiny')}
                        soulUrgeLabel={t('soulUrge')}
                        personalityLabel={t('personality')}
                        lifePathLabel={t('lifePath')}
                        mapTitle={t('cosmicIdentitySectionTitle')}
                        birthdate={userProfile?.birthdate}
                        sunCaption={t('cosmicCoreSunCaption')}
                        explanations={{
                            lifePath: t('mapExplainLifePath'),
                            destiny: t('mapExplainDestiny'),
                            soulUrge: t('mapExplainSoulUrge'),
                            personality: t('mapExplainPersonality'),
                        }}
                        closeLabel={t('continue')}
                        tapHint={t('cosmicMapTapHint')}
                    />

                    <View style={styles.detailsSection}>
                        <TouchableOpacity
                            style={styles.settingsButton}
                            onPress={() => navigation.navigate('Settings')}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <Globe color={Colors.textSecondary} size={20} />
                            <MysticalText style={styles.settingsText}>{t('language')}</MysticalText>
                        </TouchableOpacity>

                        <DetailItem icon={User} label={t('language')} value={t(LANGUAGE_LABEL_KEYS[language])} />
                        <DetailItem icon={Calendar} label={t('personalYear')} value={personalYear?.toString() || '0'} />
                        <DetailItem icon={Target} label={t('dailyFocus')} value={`${t('vibration')} ${dailyNumber || 0}`} />

                        <GlassCard style={styles.detailItem}>
                            <View style={styles.iconBox}>
                                <Star color={Colors.primary} size={20} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <MysticalText variant="body" style={styles.detailValue}>{t('dailyReminders')}</MysticalText>
                            </View>
                            <Switch
                                value={notificationsEnabled}
                                onValueChange={handleToggleNotification}
                                trackColor={{ false: '#767577', true: Colors.primary }}
                                thumbColor={notificationsEnabled ? '#fff' : '#f4f3f4'}
                            />
                        </GlassCard>

                        <TouchableOpacity
                            style={styles.settingsButton}
                            onPress={() => navigation.navigate('PrivacyPolicy')}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <Shield color={Colors.textSecondary} size={20} />
                            <MysticalText style={styles.settingsText}>{t('privacyPolicy')}</MysticalText>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.settingsButton}
                            onPress={() => navigation.navigate('TermsOfUse')}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <FileText color={Colors.textSecondary} size={20} />
                            <MysticalText style={styles.settingsText}>{t('termsOfUse')}</MysticalText>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.settingsButton, styles.deleteButton]}
                            onPress={handleDeleteAccount}
                        >
                            <Trash2 color="#FF453A" size={20} />
                            <MysticalText style={[styles.settingsText, styles.deleteText]}>{t('deleteAccount')}</MysticalText>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.numbersSection}>
                        <MysticalText variant="subtitle" style={styles.sectionTitle}>{t('coreNumbers')}</MysticalText>
                        <View style={styles.grid}>
                            <CoreNumber label={t('lifePath')} value={lifePath?.toString() || '0'} />
                            <CoreNumber label={t('destiny')} value={destiny?.toString() || '0'} color={Colors.secondary} />
                            <CoreNumber label={t('soulUrge')} value={soulUrge?.toString() || '0'} color="#3498db" />
                            <CoreNumber label={t('personality')} value={personality?.toString() || '0'} color="#e74c3c" />
                            <CoreNumber label={t('dailyNumber')} value={dailyNumber?.toString() || '0'} color="#2ecc71" />
                        </View>
                    </View>

                    <MysticalText variant="caption" style={styles.disclaimerText}>
                        {t('disclaimer')}
                    </MysticalText>
                </ScrollView>
            </SafeAreaView>
        </GradientBackground>
    );
};

const DetailItem = ({ icon: Icon, label, value }: { icon: any; label: string; value: string }) => (
    <GlassCard style={styles.detailItem}>
        <View style={styles.iconBox}>
            <Icon color={Colors.primary} size={20} />
        </View>
        <View>
            <MysticalText variant="caption" style={styles.detailLabel}>{label}</MysticalText>
            <MysticalText variant="body" style={styles.detailValue}>{value}</MysticalText>
        </View>
    </GlassCard>
);

const CoreNumber = ({ label, value, color = Colors.primary }: { label: string; value: string; color?: string }) => (
    <GlassCard style={styles.numberCard}>
        <MysticalText style={[styles.numberValue, { color, lineHeight: 34 }]}>{value}</MysticalText>
        <MysticalText variant="caption" style={styles.numberLabel}>{label}</MysticalText>
    </GlassCard>
);

const styles = StyleSheet.create({
    container: { flex: 1 },
    safe: { flex: 1 },
    scroll: { padding: 25 },
    scrollRTL: { direction: 'rtl' },
    header: { alignItems: 'center', marginBottom: 20 },
    avatarBorder: {
        width: 100,
        height: 100,
        borderRadius: 50,
        borderWidth: 2,
        borderColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
    },
    avatar: {
        width: 90,
        height: 90,
        borderRadius: 45,
        backgroundColor: 'rgba(212, 175, 55, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarImage: {
        width: 90,
        height: 90,
        borderRadius: 45,
    },
    badge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: Colors.background,
    },
    name: { marginBottom: 12 },
    premiumLabel: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(212, 175, 55, 0.1)',
        paddingHorizontal: 15,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 8,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
    },
    premiumText: { color: Colors.primary, fontWeight: '700', fontSize: 13 },
    upgradeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.primary,
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 25,
        gap: 8,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    upgradeText: { color: '#000', fontWeight: '700', fontSize: 14 },
    manageSubButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 20,
        padding: 10,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: 12,
        alignSelf: 'center',
    },
    manageSubText: { color: Colors.textSecondary, fontSize: 12 },
    settingsButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: 'rgba(255,255,255,0.05)',
        padding: 15,
        borderRadius: 12,
        marginBottom: 10,
    },
    settingsText: {
        fontSize: 16,
        fontWeight: '600',
    },
    detailsSection: { gap: 12, marginBottom: 30 },
    detailItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        gap: 15,
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: 'rgba(255,255,255,0.05)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    detailLabel: { opacity: 0.6 },
    detailValue: { fontWeight: '700' },
    numbersSection: {},
    sectionTitle: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.textSecondary,
        letterSpacing: 2,
        marginBottom: 15,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    numberCard: {
        width: '31%',
        aspectRatio: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.02)',
    },
    numberValue: { fontSize: 28, fontWeight: '700' },
    numberLabel: { marginTop: 4, textAlign: 'center' },
    disclaimerText: {
        textAlign: 'center',
        marginTop: 40,
        marginBottom: 20,
        opacity: 0.4,
        fontSize: 11,
        lineHeight: 16,
    },
    deleteButton: {
        marginTop: 20,
        borderColor: 'rgba(255, 69, 58, 0.3)',
        borderWidth: 1,
        backgroundColor: 'rgba(255, 69, 58, 0.05)',
    },
    deleteText: {
        color: '#FF453A',
    }
});
