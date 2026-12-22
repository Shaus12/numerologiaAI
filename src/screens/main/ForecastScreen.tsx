import React, { useMemo, useState } from 'react';
import { StyleSheet, View, TouchableOpacity, ScrollView, Modal, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { GradientBackground } from '../../components/shared/GradientBackground';
import { MysticalText } from '../../components/ui/MysticalText';
import { GlassCard } from '../../components/ui/GlassCard';
import { TimingSummaryCard } from '../../components/forecast/TimingSummaryCard';
import { CosmicRoadmap } from '../../components/forecast/CosmicRoadmap';
import { Button } from '../../components/ui/Button';
import { Colors } from '../../constants/Colors';
import { Lock, ArrowLeft, Calendar, Compass, Briefcase, Heart, AlertTriangle, Star, Moon, Sun, Sparkles, CheckCircle2 } from 'lucide-react-native';
import { useSettings } from '../../context/SettingsContext';
import { useRevenueCat } from '../../context/RevenueCatContext';
import { useUser } from '../../context/UserContext';
import { zodiacGlyphForBirthdate } from '../../utils/cosmicHeroBadges';
import { NumerologyEngine } from '../../utils/numerology';
import { PersonalYearInsights, PersonalMonthInsights, ForecastInsight } from '../../data/forecastData';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/types';
import { CompositeScreenProps } from '@react-navigation/native';
import { StackScreenProps } from '@react-navigation/stack';

type Props = CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList, 'Forecast'>,
    StackScreenProps<any>
>;

type ViewMode = 'month' | 'year';

export const ForecastScreen: React.FC<Props> = ({ navigation }) => {
    const { t, language } = useSettings();
    const { isPro } = useRevenueCat();
    const { userProfile } = useUser();

    const [viewMode, setViewMode] = useState<ViewMode>('month');
    const [isTimingModalVisible, setIsTimingModalVisible] = useState(false);

    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;

    const personalYear = useMemo(() => {
        if (!userProfile?.birthdate) return 0;
        return NumerologyEngine.calculatePersonalYear(userProfile.birthdate, currentYear);
    }, [userProfile?.birthdate, currentYear]);

    const personalMonth = useMemo(() => {
        if (!personalYear) return 0;
        return NumerologyEngine.calculatePersonalMonth(personalYear, currentMonth);
    }, [personalYear, currentMonth]);

    const currentLang = language || 'English';

    const baseYear = personalYear ? (PersonalYearInsights['English']?.[personalYear] || {}) : {};
    const localYear = personalYear ? (PersonalYearInsights[currentLang]?.[personalYear] || {}) : {};
    const activeYearInsight = personalYear ? { ...baseYear, ...localYear } : null;

    const baseMonth = personalMonth ? (PersonalMonthInsights['English']?.[personalMonth] || {}) : {};
    const localMonth = personalMonth ? (PersonalMonthInsights[currentLang]?.[personalMonth] || {}) : {};
    const activeMonthInsight = personalMonth ? { ...baseMonth, ...localMonth } : null;

    if (!isPro) {
        return <ForecastPaywallOverlay onBack={() => navigation.navigate('Home')} navigation={navigation} />;
    }

    const isMonth = viewMode === 'month';
    const activeNumber = isMonth ? personalMonth : personalYear;
    const activeInsight = (isMonth ? activeMonthInsight : activeYearInsight) as ForecastInsight | null;
    const HeroIcon = isMonth ? Moon : Sun;

    return (
        <GradientBackground>
            <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
                <View style={styles.header}>
                    <Compass color={Colors.primary} size={28} />
                    <MysticalText variant="h1" style={styles.headerTitle}>{t('tabForecast')}</MysticalText>
                </View>

                {/* Segmented Control */}
                <View style={styles.segmentContainer}>
                    <TouchableOpacity
                        style={styles.segmentButtonWrapper}
                        onPress={() => setViewMode('month')}
                        activeOpacity={0.9}
                    >
                        {isMonth ? (
                            <LinearGradient
                                colors={Colors.goldGradient as any}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.activeSegment}
                            >
                                <MysticalText style={styles.segmentTextActive}>{t('forecastMonthTitle')}</MysticalText>
                            </LinearGradient>
                        ) : (
                            <View style={styles.inactiveSegment}>
                                <MysticalText style={styles.segmentTextInactive}>{t('forecastMonthTitle')}</MysticalText>
                            </View>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.segmentButtonWrapper}
                        onPress={() => setViewMode('year')}
                        activeOpacity={0.9}
                    >
                        {!isMonth ? (
                            <LinearGradient
                                colors={Colors.goldGradient as any}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.activeSegment}
                            >
                                <MysticalText style={styles.segmentTextActive}>{t('forecastYearTitle')}</MysticalText>
                            </LinearGradient>
                        ) : (
                            <View style={styles.inactiveSegment}>
                                <MysticalText style={styles.segmentTextInactive}>{t('forecastYearTitle')}</MysticalText>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>

                <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    <TimingSummaryCard onPress={() => setIsTimingModalVisible(true)} personalYear={personalYear} />

                    {/* Hero Section - Monthly Cosmic Identity */}
                    <View style={styles.heroSection}>
                        <View style={styles.cosmicIdentityRow}>
                            <View style={styles.numerologyIcon}>
                                <MysticalText style={styles.numerologyIconText}>{activeNumber || '-'}</MysticalText>
                            </View>
                            <View style={styles.astrologicalIcon}>
                                <MysticalText style={styles.astrologicalIconText}>
                                    {zodiacGlyphForBirthdate(new Date().toISOString()).glyph}
                                </MysticalText>
                            </View>
                        </View>

                        <MysticalText variant="subtitle" style={styles.heroSubtitle}>
                            {isMonth ? t('forecastMonthTitle') : t('forecastYearTitle')}
                        </MysticalText>

                        {activeInsight && (
                            <MysticalText variant="h2" style={styles.heroTitleElegant}>
                                {activeInsight.title}
                            </MysticalText>
                        )}
                    </View>

                    {activeInsight ? (
                        <View style={styles.cardsContainer}>
                            {/* Forecast Insights Section */}
                            <MysticalText variant="subtitle" style={styles.sectionHeader}>{t('forecastInsightsTitle')}</MysticalText>

                            {/* Card 1: Key Theme */}
                            <GlassCard style={styles.insightCard}>
                                <View style={styles.cardHeader}>
                                    <Star color={Colors.primary} size={20} />
                                    <MysticalText variant="h3" style={styles.cardTitle}>{t('forecastKeyTheme')}</MysticalText>
                                </View>
                                <MysticalText style={styles.bodyText}>
                                    {activeInsight.overview}
                                </MysticalText>
                            </GlassCard>

                            {/* Card 2: Favorable For */}
                            <GlassCard style={styles.insightCard}>
                                <View style={styles.cardHeader}>
                                    <Sparkles color="#4ade80" size={20} />
                                    <MysticalText variant="h3" style={styles.cardTitle}>{t('forecastFavorableFor')}</MysticalText>
                                </View>
                                <View style={styles.bulletRow}>
                                    <CheckCircle2 color="#4ade80" size={14} style={styles.bulletIcon} />
                                    <MysticalText style={styles.bodyText}>{activeInsight.career}</MysticalText>
                                </View>
                                <View style={[styles.bulletRow, { marginTop: 12 }]}>
                                    <CheckCircle2 color="#4ade80" size={14} style={styles.bulletIcon} />
                                    <MysticalText style={styles.bodyText}>{activeInsight.love}</MysticalText>
                                </View>
                            </GlassCard>

                            {/* Card 3: Challenges to Avoid */}
                            <GlassCard style={styles.warningCardRedesigned}>
                                <View style={styles.cardHeader}>
                                    <AlertTriangle color="#fb923c" size={20} />
                                    <MysticalText variant="h3" style={styles.warningTitleRedesigned}>{t('forecastChallengesToAvoid')}</MysticalText>
                                </View>
                                <View style={styles.bulletRow}>
                                    <Moon color="#fb923c" size={14} style={styles.bulletIcon} />
                                    <MysticalText style={styles.warningBodyRedesigned}>{activeInsight.oracleWarning}</MysticalText>
                                </View>
                            </GlassCard>

                            {/* Lucky Days Footer */}
                            {activeInsight.luckyDays && activeInsight.luckyDays.length > 0 && (
                                <View style={styles.luckyDaysContainer}>
                                    <Star color={Colors.primary} size={16} />
                                    <MysticalText style={styles.luckyDaysText}>
                                        {t('forecastLuckyDays')} {activeInsight.luckyDays.join(', ')}
                                    </MysticalText>
                                </View>
                            )}
                        </View>
                    ) : (
                        <View style={styles.cardsContainer}>
                            <GlassCard style={styles.contentCard}>
                                <MysticalText style={styles.bodyText}>
                                    {t('forecastPlaceholder')}
                                </MysticalText>
                            </GlassCard>
                        </View>
                    )}
                </ScrollView>

                <Modal
                    visible={isTimingModalVisible}
                    animationType="slide"
                    presentationStyle="pageSheet"
                    onRequestClose={() => setIsTimingModalVisible(false)}
                >
                    <SafeAreaView style={styles.modalBg}>
                        <View style={styles.modalHeader}>
                            <TouchableOpacity onPress={() => setIsTimingModalVisible(false)}>
                                <MysticalText style={styles.modalCloseText}>{t('close')}</MysticalText>
                            </TouchableOpacity>
                        </View>
                        <View style={{flex: 1}}>
                            <CosmicRoadmap birthdate={userProfile?.birthdate} />
                        </View>
                    </SafeAreaView>
                </Modal>
            </SafeAreaView>
        </GradientBackground>
    );
};

// Quick missing icon definitions internally since we can't easily add more to lucide via text if they aren't imported
const SparklesIcon = ({ color }: { color: string }) => <Compass color={color} size={20} />;

const ForecastPaywallOverlay = ({ onBack, navigation }: { onBack: () => void; navigation: any }) => {
    const { t } = useSettings();
    const openPaywall = () => {
        onBack();
        navigation.getParent()?.navigate('Paywall');
    };

    return (
        <GradientBackground>
            <SafeAreaView style={styles.safe}>
                <View style={styles.paywallContainer}>
                    <TouchableOpacity onPress={onBack} style={styles.backButton}>
                        <ArrowLeft color={Colors.textSecondary} size={24} />
                        <MysticalText style={styles.backText}>{t('oraclePaywallBack')}</MysticalText>
                    </TouchableOpacity>

                    <View style={styles.paywallContent}>
                        <View style={styles.lockIconContainer}>
                            <Lock color={Colors.primary} size={50} />
                        </View>

                        <MysticalText variant="h2" style={styles.paywallTitle}>
                            {t('forecastPaywallTitle')}
                        </MysticalText>

                        <MysticalText style={styles.paywallSubtitle}>
                            {t('forecastPaywallSubtitle')}
                        </MysticalText>

                        <View style={styles.offerContainer}>
                            <Button
                                title={t('startFreeTrial')}
                                onPress={openPaywall}
                                style={styles.paywallBtn}
                            />
                            <MysticalText variant="caption" style={styles.cancelText}>
                                {t('trialSubtext')}
                            </MysticalText>
                        </View>
                    </View>
                </View>
            </SafeAreaView>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    safe: { flex: 1 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 20,
        gap: 12,
    },
    headerTitle: {
        fontSize: 28,
        color: Colors.primary,
        fontFamily: 'Outfit-Bold',
    },
    segmentContainer: {
        flexDirection: 'row',
        marginHorizontal: 20,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 30,
        padding: 4,
        marginBottom: 25,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
    },
    segmentButtonWrapper: {
        flex: 1,
        height: 44,
    },
    activeSegment: {
        flex: 1,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    inactiveSegment: {
        flex: 1,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    segmentTextActive: {
        color: '#0a0612',
        fontWeight: '700',
        fontSize: 15,
    },
    segmentTextInactive: {
        color: Colors.textSecondary,
        fontWeight: '500',
        fontSize: 15,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 40,
        paddingHorizontal: 20,
    },
    heroSection: {
        alignItems: 'center',
        marginBottom: 35,
        marginTop: 5,
    },
    cosmicIdentityRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 15,
        marginBottom: 20,
    },
    numerologyIcon: {
        width: 68,
        height: 68,
        borderRadius: 18,
        backgroundColor: 'rgba(212, 175, 55, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    numerologyIconText: {
        fontSize: 30,
        fontWeight: 'bold',
        color: Colors.primary,
        lineHeight: 36,
    },
    astrologicalIcon: {
        width: 68,
        height: 68,
        borderRadius: 18,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    astrologicalIconText: {
        fontSize: 30,
        color: Colors.text,
        lineHeight: 36,
    },
    heroSubtitle: {
        fontSize: 14,
        letterSpacing: 3,
        textTransform: 'uppercase',
        color: Colors.textSecondary,
        marginBottom: 8,
        opacity: 0.8,
    },
    heroTitleElegant: {
        fontSize: 26,
        textAlign: 'center',
        color: Colors.text,
        paddingHorizontal: 10,
        textShadowColor: 'rgba(212, 175, 55, 0.3)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 10,
    },
    sectionHeader: {
        fontSize: 16,
        letterSpacing: 1,
        color: Colors.textSecondary,
        marginBottom: 5,
        marginLeft: 4,
    },
    cardsContainer: {
        gap: 20,
    },
    insightCard: {
        padding: 20,
        backgroundColor: 'rgba(27, 10, 46, 0.4)',
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 15,
    },
    cardTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: Colors.primary,
        letterSpacing: 0.5,
    },
    bulletRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    bulletIcon: {
        marginTop: 4,
    },
    bodyText: {
        fontSize: 15,
        lineHeight: 22,
        color: Colors.textSecondary,
        flex: 1,
    },
    warningCardRedesigned: {
        padding: 20,
        borderColor: 'rgba(251, 146, 60, 0.2)',
        borderWidth: 1,
        backgroundColor: 'rgba(251, 146, 60, 0.03)',
    },
    warningTitleRedesigned: {
        fontSize: 17,
        fontWeight: '600',
        color: '#fb923c',
    },
    warningBodyRedesigned: {
        fontSize: 15,
        lineHeight: 22,
        color: 'rgba(251, 146, 60, 0.8)',
        flex: 1,
    },
    luckyDaysContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 5,
        paddingVertical: 18,
        borderRadius: 15,
        backgroundColor: 'rgba(212, 175, 55, 0.05)',
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.1)',
    },
    luckyDaysText: {
        fontSize: 14,
        color: Colors.text,
        fontWeight: '600',
        letterSpacing: 2,
    },
    // Paywall Styles
    paywallContainer: {
        flex: 1,
        padding: 25,
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 40,
        gap: 10,
    },
    backText: {
        color: Colors.textSecondary,
        fontSize: 16,
    },
    paywallContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingBottom: 100,
    },
    lockIconContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(212, 175, 55, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 30,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
    },
    paywallTitle: {
        textAlign: 'center',
        marginBottom: 15,
        fontSize: 28,
    },
    paywallSubtitle: {
        textAlign: 'center',
        color: Colors.textSecondary,
        marginBottom: 40,
        lineHeight: 24,
        paddingHorizontal: 10,
    },
    offerContainer: {
        width: '100%',
        alignItems: 'center',
    },
    paywallBtn: {
        width: '100%',
        marginBottom: 15,
    },
    cancelText: {
        opacity: 0.6,
    },
    modalBg: {
        flex: 1,
        backgroundColor: '#0a0612',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        padding: 16,
    },
    modalCloseText: {
        color: Colors.textSecondary,
        fontSize: 16,
    },
    modalContent: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
});
