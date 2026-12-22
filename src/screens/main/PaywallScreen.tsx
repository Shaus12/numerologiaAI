import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Text,
    Pressable,
    useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Purchases, { PurchasesPackage } from 'react-native-purchases';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withTiming,
    interpolate,
    Extrapolation,
} from 'react-native-reanimated';

import { GradientBackground } from '../../components/shared/GradientBackground';
import { AnalysisMagicalBackground } from '../../components/analysis/AnalysisMagicalBackground';
import { MysticalText } from '../../components/ui/MysticalText';
import { Colors } from '../../constants/Colors';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useRoute } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/types';
import { useRevenueCat, computeIsPro } from '../../context/RevenueCatContext';
import { useUser } from '../../context/UserContext';
import { useSettings } from '../../context/SettingsContext';
import { usePostHog } from 'posthog-react-native';
import { scheduleSubscriberJourney, scheduleTrialRetentionNotifications, scheduleMonthlyForecastNotifications } from '../../utils/notifications';
import { buildCalculatingUserPayload } from '../../utils/buildCalculatingUserPayload';
import { Sparkles, X } from 'lucide-react-native';
import { useOnboardingStore, type FocusId, type BranchId } from '../../../store/onboardingStore';
import { usePathStore, resolvePathBranch } from '../../../store/pathStore';
import { PATH_STAGES, type PathStage } from '../../data/pathSkeletons';
import { persistOnboardingResumeForPaywall } from '../../utils/onboardingResumeStorage';

type Props = NativeStackScreenProps<RootStackParamList, 'Paywall'>;

type PaywallHybridFocus = 'love' | 'career' | 'growth' | 'wellness' | 'default';

function resolvePaywallHybridFocus(focusId: FocusId | '', branchId: BranchId): PaywallHybridFocus {
    if (focusId === 'love') return 'love';
    if (focusId === 'career') return 'career';
    if (focusId === 'growth') return 'growth';
    if (focusId === 'wellness') return 'wellness';
    if (branchId === 'love_single' || branchId === 'love_rel') return 'love';
    if (branchId === 'career') return 'career';
    if (branchId === 'growth') return 'growth';
    if (branchId === 'wellness') return 'wellness';
    return 'default';
}

const HYBRID_FOCUS_LABEL_KEY: Record<PaywallHybridFocus, string> = {
    love: 'paywallHybridFocusLove',
    career: 'paywallHybridFocusCareer',
    growth: 'paywallHybridFocusGrowth',
    wellness: 'paywallHybridFocusWellness',
    default: 'paywallHybridFocusDefault',
};

const HYBRID_PATH_TITLE_KEY: Record<PaywallHybridFocus, string> = {
    love: 'paywallPathTitleLove',
    career: 'paywallPathTitleCareer',
    growth: 'paywallPathTitleGrowth',
    wellness: 'paywallPathTitleWellness',
    default: 'paywallPathTitleDefault',
};

const HYBRID_FEATURE_KEYS: Record<PaywallHybridFocus, readonly [string, string, string]> = {
    love: ['paywallHybridFeatLove1', 'paywallHybridFeatLove2', 'paywallHybridFeatLove3'],
    career: ['paywallHybridFeatCareer1', 'paywallHybridFeatCareer2', 'paywallHybridFeatCareer3'],
    growth: ['paywallHybridFeatGrowth1', 'paywallHybridFeatGrowth2', 'paywallHybridFeatGrowth3'],
    wellness: ['paywallHybridFeatWellness1', 'paywallHybridFeatWellness2', 'paywallHybridFeatWellness3'],
    default: ['paywallHybridFeatDefault1', 'paywallHybridFeatDefault2', 'paywallHybridFeatDefault3'],
};

const TIMELINE_STEP_KEYS = [
    'paywallHybridTimelineToday',
    'paywallHybridTimelineDay2',
    'paywallHybridTimelineDay3',
] as const;

const DEMO_MONTHLY = '$9.99';
const DEMO_ANNUAL = '$49.99';
const DEMO_ANNUAL_PER_MO = '$4.17';

function getMonthlyPackage(packages: PurchasesPackage[]): PurchasesPackage | null {
    return (
        packages.find((p) => p.packageType === Purchases.PACKAGE_TYPE.MONTHLY) ??
        packages.find((p) => p.identifier === '$rc_monthly') ??
        packages.find((p) => p.product.identifier === 'new_monthly' || p.product.identifier.toLowerCase().includes('monthly')) ??
        null
    );
}

function getAnnualPackage(packages: PurchasesPackage[]): PurchasesPackage | null {
    return (
        packages.find((p) => p.packageType === Purchases.PACKAGE_TYPE.ANNUAL) ??
        packages.find((p) => p.identifier === '$rc_annual') ??
        packages.find((p) => p.product.identifier === 'new_yearly' || p.product.identifier.toLowerCase().includes('yearly')) ??
        null
    );
}

function computeSavePercent(monthlyPkg: PurchasesPackage, annualPkg: PurchasesPackage): number | null {
    try {
        const monthlyPrice = monthlyPkg.product.price;
        const annualPrice = annualPkg.product.price;
        if (monthlyPrice <= 0) return null;
        const monthlyEquivalent = monthlyPrice * 12;
        const percent = (1 - annualPrice / monthlyEquivalent) * 100;
        return Math.round(percent);
    } catch {
        return null;
    }
}

function formatMonthlyEquivalent(annualPkg: PurchasesPackage): string {
    try {
        const annualPrice = annualPkg.product.price;
        if (!annualPrice || annualPrice <= 0) {
            return DEMO_ANNUAL_PER_MO;
        }
        const monthlyPrice = annualPrice / 12;
        const priceString = annualPkg.product.priceString;

        if (priceString) {
            const match = priceString.match(/(\d[\d\s.,]*\d|\d)/);
            if (match) {
                const numStr = match[0];
                const hasCommaDecimal = /,\d{1,2}$/.test(numStr);
                const hasDotDecimal = /\.\d{1,2}$/.test(numStr);

                let formattedNumber: string;
                if (!hasCommaDecimal && !hasDotDecimal && annualPrice >= 100 && Number.isInteger(annualPrice)) {
                    formattedNumber = Math.round(monthlyPrice).toString();
                } else if (hasCommaDecimal) {
                    formattedNumber = monthlyPrice.toFixed(2).replace('.', ',');
                } else {
                    formattedNumber = monthlyPrice.toFixed(2);
                }

                return priceString.replace(numStr, formattedNumber).replace(/\s{2,}/g, ' ').trim();
            }
        }

        const currencyCode = (annualPkg.product as any).currencyCode ?? 'USD';
        return new Intl.NumberFormat(undefined, {
            style: 'currency',
            currency: currencyCode,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(monthlyPrice).replace(/\s{2,}/g, ' ').trim();
    } catch {
        return (annualPkg.product.priceString || DEMO_ANNUAL_PER_MO).replace(/\s{2,}/g, ' ').trim();
    }
}

type PlanCardProps = {
    isSelected: boolean;
    onPress: () => void;
    children: React.ReactNode;
    hero?: boolean;
    /** When true, content hugs the top of the card (e.g. monthly vs taller annual). */
    alignTop?: boolean;
};

function AnimatedPlanCard({ isSelected, onPress, children, hero, alignTop }: PlanCardProps) {
    const progress = useSharedValue(isSelected ? 1 : 0);

    useEffect(() => {
        progress.value = withTiming(isSelected ? 1 : 0, { duration: 260 });
    }, [isSelected, progress]);

    const animatedStyle = useAnimatedStyle(() => {
        const scale = interpolate(progress.value, [0, 1], [1, 1.02], Extrapolation.CLAMP);
        const borderOpacity = interpolate(progress.value, [0, 1], [0.14, 0.95]);
        const glow = interpolate(progress.value, [0, 1], [0, 1]);
        return {
            transform: [{ scale }],
            borderColor: `rgba(212, 175, 55, ${borderOpacity})`,
            borderWidth: interpolate(progress.value, [0, 1], [1, 2.5]),
            shadowOpacity: 0.12 + glow * 0.38,
            shadowRadius: 6 + glow * 14,
            elevation: 4 + glow * 10,
        };
    });

    return (
        <Pressable onPress={onPress} style={styles.planCardPress}>
            <Animated.View
                style={[
                    styles.planCardInner,
                    hero && styles.planCardHeroTint,
                    alignTop && styles.planCardInnerAlignTop,
                    animatedStyle,
                ]}
            >
                {children}
            </Animated.View>
        </Pressable>
    );
}

export const PaywallScreen: React.FC<Props> = ({ navigation }) => {
    const route = useRoute();
    const params = route.params as { variant?: 'onboarding' } | undefined;
    const isOnboarding = params?.variant === 'onboarding';
    const branchId = useOnboardingStore((s) => s.branchId);
    const focusId = useOnboardingStore((s) => s.focusId);
    const relationshipStatus = useOnboardingStore((s) => s.relationshipStatus);
    const lifePathNumber = useOnboardingStore((s) => s.lifePathNumber);

    const { t, language, isRTL } = useSettings();
    const hybridFocus = resolvePaywallHybridFocus(focusId, branchId);
    const titleKey = HYBRID_PATH_TITLE_KEY[hybridFocus];
    const hybridHeaderTitle = t(titleKey) || t('paywallHybridTitleTemplate').replace(
        '{{focus}}',
        t(HYBRID_FOCUS_LABEL_KEY[hybridFocus]),
    );
    const hybridFeatureKeys = HYBRID_FEATURE_KEYS[hybridFocus];
    const { numerologyResults, userProfile } = useUser();
    const posthog = usePostHog();
    const { restorePurchases, isPro } = useRevenueCat();
    const insets = useSafeAreaInsets();
    const { height } = useWindowDimensions();
    const compact = height < 700;
    const bottomPad = Math.max(insets.bottom, 14);
    /** Safe area + sticky footer (links + CTA + trust) + plan block. */
    const scrollPadBottom = Math.round(insets.bottom + (Platform.OS === 'ios' ? 214 : 190));

    const [packages, setPackages] = useState<PurchasesPackage[]>([]);
    const [loadingOfferings, setLoadingOfferings] = useState(true);
    const [selectedPackage, setSelectedPackage] = useState<PurchasesPackage | null>(null);
    const [trialEligibility, setTrialEligibility] = useState<Record<string, { status: number }>>({});
    const [isPurchasing, setIsPurchasing] = useState(false);

    const monthlyPackage = getMonthlyPackage(packages);
    const annualPackage = getAnnualPackage(packages);
    const savePercent =
        monthlyPackage && annualPackage ? computeSavePercent(monthlyPackage, annualPackage) : 58;

    const loadOfferings = useCallback(async () => {
        setLoadingOfferings(true);
        try {
            const offerings = await Purchases.getOfferings();
            const offering = offerings.current ?? offerings.all['memberships'] ?? null;
            const list = offering?.availablePackages ?? [];
            setPackages(list);
            const annual = getAnnualPackage(list);
            const monthly = getMonthlyPackage(list);
            setSelectedPackage(annual ?? monthly ?? list[0] ?? null);

            const productIds = list.map((p) => p.product.identifier).filter(Boolean);
            if (productIds.length > 0) {
                try {
                    const eligibility = await Purchases.checkTrialOrIntroductoryPriceEligibility(productIds);
                    setTrialEligibility(eligibility);
                } catch (eligErr) {
                    console.warn('Paywall checkTrialOrIntroductoryPriceEligibility error:', eligErr);
                }
            }
        } catch (e) {
            console.error('Paywall getOfferings error:', e);
            setPackages([]);
            setSelectedPackage(null);
        } finally {
            setLoadingOfferings(false);
        }
    }, []);

    useEffect(() => {
        loadOfferings();
    }, [loadOfferings]);

    useEffect(() => {
        if (posthog) {
            posthog.capture('paywall_viewed');
        }
    }, [posthog]);

    useEffect(() => {
        if (isOnboarding) {
            void persistOnboardingResumeForPaywall();
        }
    }, [isOnboarding]);

    useEffect(() => {
        if (!isPro) return;
        if (isOnboarding) {
            const payload = buildCalculatingUserPayload(useOnboardingStore.getState(), language);
            navigation.reset({
                index: 0,
                routes: [{ name: 'Calculating', params: { userData: payload } }],
            });
            return;
        }
        navigation.goBack();
    }, [isPro, navigation, isOnboarding, language]);

    const annualSelected = annualPackage ? selectedPackage?.identifier === annualPackage.identifier : false;
    const monthlySelected = monthlyPackage ? selectedPackage?.identifier === monthlyPackage.identifier : false;

    // Show trial copy only when the status is ELIGIBLE (2) or UNKNOWN (0 / undefined).
    // Hide it for both INELIGIBLE (1) and NO_INTRO_OFFER_EXISTS (3), since the latter means no trial is configured.
    const isTrialEligibleStatus = (status?: number) => {
        if (status === undefined) return true;
        const isEligible =
            status === Purchases.INTRO_ELIGIBILITY_STATUS?.INTRO_ELIGIBILITY_STATUS_ELIGIBLE ||
            status === 2;
        const isUnknown =
            status === Purchases.INTRO_ELIGIBILITY_STATUS?.INTRO_ELIGIBILITY_STATUS_UNKNOWN ||
            status === 0;
        return isEligible || isUnknown;
    };

    const isUserTrialEligible =
        packages.length === 0 ||
        packages.some((p) => isTrialEligibleStatus(trialEligibility[p.product.identifier]?.status));

    const isSelectedPackageTrialEligible = Boolean(
        selectedPackage?.product.identifier &&
        isTrialEligibleStatus(trialEligibility[selectedPackage.product.identifier]?.status)
    );

    const rawSelectedPrice =
        selectedPackage?.product.priceString ?? (annualSelected ? DEMO_ANNUAL : DEMO_MONTHLY);
    const cleanSelectedPrice = rawSelectedPrice.replace(/\s{2,}/g, ' ').trim();
    const selectedPrice = cleanSelectedPrice;
    const selectedPeriod = annualSelected
        ? t('paywallPeriodYearFull') || t('paywallPeriodYear') || 'year'
        : t('paywallPeriodMonthFull') || t('paywallPeriodMonth') || 'month';

    const pathCompletedDays = usePathStore((s) => s.completedDays);
    const pathIsStarted = usePathStore((s) => s.isStarted);
    const completedCount = pathCompletedDays?.length ?? 0;
    const hasStartedPath = pathIsStarted && completedCount > 0;

    const getNextStageInfo = (completed: number) => {
        if (completed < 7) {
            return {
                stageNum: 2,
                nameKey: PATH_STAGES.release.nameKey,
                purposeKey: PATH_STAGES.release.purposeKey,
                defaultName: PATH_STAGES.release.defaultName,
                defaultPurpose: PATH_STAGES.release.defaultPurpose,
            };
        }
        if (completed < 14) {
            return {
                stageNum: 3,
                nameKey: PATH_STAGES.action.nameKey,
                purposeKey: PATH_STAGES.action.purposeKey,
                defaultName: PATH_STAGES.action.defaultName,
                defaultPurpose: PATH_STAGES.action.defaultPurpose,
            };
        }
        return {
            stageNum: 4,
            nameKey: PATH_STAGES.integration.nameKey,
            purposeKey: PATH_STAGES.integration.purposeKey,
            defaultName: PATH_STAGES.integration.defaultName,
            defaultPurpose: PATH_STAGES.integration.defaultPurpose,
        };
    };

    const nextStage = getNextStageInfo(completedCount);
    const nextStageName = t(nextStage.nameKey) || nextStage.defaultName;
    const nextStagePurpose = t(nextStage.purposeKey) || nextStage.defaultPurpose;
    const progressText = completedCount >= 3
        ? t('pathLockedProgressWithInsight').replace('{{count}}', String(completedCount))
        : completedCount === 1
        ? t('paywallPathProgressCompletedSingle')
        : t('pathLockedProgressCount').replace('{{count}}', String(completedCount));

    const handlePurchase = async () => {
        if (!selectedPackage || isPurchasing) return;
        if (posthog) {
            posthog.capture(isSelectedPackageTrialEligible ? 'trial_button_clicked' : 'subscribe_button_clicked');
        }
        setIsPurchasing(true);
        try {
            const { customerInfo } = await Purchases.purchasePackage(selectedPackage);
            if (!computeIsPro(customerInfo)) {
                Alert.alert('', t('paywallErrorPurchase'));
                return;
            }

            const lp = Number(lifePathNumber ?? numerologyResults?.lifePath ?? 9) || 9;
            const branchForJourney =
                branchId && String(branchId).length > 0 ? branchId : 'growth';
            const userBirthDate = userProfile?.birthdate || useOnboardingStore.getState().birthDate || new Date().toISOString();

            const targetBranch = resolvePathBranch(branchId, focusId, relationshipStatus);
            usePathStore.getState().startPath(targetBranch);

            const userGender = userProfile?.identity || userProfile?.gender || useOnboardingStore.getState().gender;
            scheduleSubscriberJourney(lp, branchForJourney, language, userGender).catch((err) =>
                console.warn('scheduleSubscriberJourney error:', err),
            );
            scheduleMonthlyForecastNotifications(lp, userBirthDate, branchForJourney, language).catch((err) =>
                console.warn('scheduleMonthlyForecastNotifications error:', err),
            );
            scheduleTrialRetentionNotifications(language).catch(() => undefined);

            if (posthog) {
                posthog.capture('subscription_purchase_success', { onboarding: isOnboarding });
            }
            
            if (isOnboarding) {
                const payload = buildCalculatingUserPayload(useOnboardingStore.getState(), language);
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'Calculating', params: { userData: payload } }],
                });
            } else {
                navigation.goBack();
            }
        } catch (e: any) {
            if (e?.userCancelled === true) return;
            console.error('Paywall purchase error:', e);
            const msg = e?.userInfo?.readableErrorCode ?? e?.userInfo?.message ?? e?.message ?? t('paywallErrorPurchase');
            Alert.alert('', String(msg));
        } finally {
            setIsPurchasing(false);
        }
    };

    const handleRestore = async () => {
        try {
            const info = await restorePurchases();
            if (info && computeIsPro(info)) {
                const lp = Number(lifePathNumber ?? numerologyResults?.lifePath ?? 9) || 9;
                const branchForJourney =
                    branchId && String(branchId).length > 0 ? branchId : 'growth';
                const userBirthDate = userProfile?.birthdate || useOnboardingStore.getState().birthDate || new Date().toISOString();

                const targetBranch = resolvePathBranch(branchId, focusId, relationshipStatus);
                usePathStore.getState().startPath(targetBranch);

                scheduleSubscriberJourney(lp, branchForJourney, language).catch((err) =>
                    console.warn('scheduleSubscriberJourney (restore) error:', err),
                );
                scheduleMonthlyForecastNotifications(lp, userBirthDate, branchForJourney, language).catch((err) =>
                    console.warn('scheduleMonthlyForecastNotifications (restore) error:', err),
                );

                if (isOnboarding) {
                    const payload = buildCalculatingUserPayload(useOnboardingStore.getState(), language);
                    navigation.reset({
                        index: 0,
                        routes: [{ name: 'Calculating', params: { userData: payload } }],
                    });
                } else {
                    navigation.goBack();
                }
            } else {
                Alert.alert('', t('paywallErrorRestore'));
            }
        } catch {
            Alert.alert('', t('paywallErrorRestore'));
        }
    };

    const handleRedeemCode = () => {
        if (Platform.OS !== 'ios') return;
        try {
            const anyPurchases = Purchases as any;
            if (typeof anyPurchases.presentCodeRedemptionSheet === 'function') {
                anyPurchases.presentCodeRedemptionSheet();
            }
        } catch (e) {
            console.warn('Redeem code sheet error', e);
        }
    };

    const openTerms = () => navigation.navigate('TermsOfUse');
    const openPrivacy = () => navigation.navigate('PrivacyPolicy');

    const useMagicalBg = isOnboarding;

    const planSection = loadingOfferings ? (
        <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <MysticalText variant="body" style={styles.loadingText}>
                {t('paywallLoadingOfferings')}
            </MysticalText>
        </View>
    ) : (
        <>
            <View style={styles.cardsRow}>
                {/* Annual plan (Default option) */}
                <View style={[styles.cardColumn, styles.annualColumn]}>
                    <AnimatedPlanCard
                        isSelected={!!annualPackage && annualSelected}
                        onPress={() => annualPackage && setSelectedPackage(annualPackage)}
                        hero
                    >
                        <View style={[styles.cardHeaderRow, isRTL && styles.cardHeaderRowRtl]}>
                            <MysticalText variant="body" style={styles.packageTitle}>
                                {t('paywallYearly')}
                            </MysticalText>
                            {savePercent != null && savePercent > 0 ? (
                                <View style={styles.savePill}>
                                    <Text style={styles.savePillText}>
                                        {t('paywallSavePercent').replace('{{n}}', String(savePercent))}
                                    </Text>
                                </View>
                            ) : null}
                        </View>
                        <View style={[styles.priceInlineRow, isRTL && styles.priceInlineRowRtl]}>
                            <Text style={[styles.annualPriceMain, styles.ltrText]} maxFontSizeMultiplier={1.08}>
                                {annualPackage?.product.priceString ?? DEMO_ANNUAL}
                            </Text>
                            <Text style={styles.annualPriceSuffix} maxFontSizeMultiplier={1.08}>
                                {` / ${t('paywallPeriodYear') || 'yr'}`}
                            </Text>
                        </View>
                        {annualPackage ? (
                            <View style={[styles.annualSubInlineRow, isRTL && styles.annualSubInlineRowRtl]}>
                                <Text style={[styles.annualTotalSub, styles.ltrText]} maxFontSizeMultiplier={1.05}>
                                    {formatMonthlyEquivalent(annualPackage)}
                                </Text>
                                <Text style={styles.annualTotalSub} maxFontSizeMultiplier={1.05}>
                                    {` / ${t('paywallPeriodMonth') || 'mo'}`}
                                </Text>
                            </View>
                        ) : (
                            <View style={[styles.annualSubInlineRow, isRTL && styles.annualSubInlineRowRtl]}>
                                <Text style={[styles.annualTotalSub, styles.ltrText]} maxFontSizeMultiplier={1.05}>
                                    {DEMO_ANNUAL_PER_MO}
                                </Text>
                                <Text style={styles.annualTotalSub} maxFontSizeMultiplier={1.05}>
                                    {` / ${t('paywallPeriodMonth') || 'mo'}`}
                                </Text>
                            </View>
                        )}
                    </AnimatedPlanCard>
                </View>
                {/* Option B: Monthly */}
                <View style={styles.cardColumn}>
                    <AnimatedPlanCard
                        isSelected={!!monthlyPackage && monthlySelected}
                        onPress={() => monthlyPackage && setSelectedPackage(monthlyPackage)}
                        hero={false}
                        alignTop
                    >
                        <MysticalText variant="body" style={styles.packageTitle}>
                            {t('paywallMonthly')}
                        </MysticalText>
                        <View style={[styles.priceInlineRow, isRTL && styles.priceInlineRowRtl]}>
                            <Text style={[styles.packagePriceGold, styles.ltrText]} maxFontSizeMultiplier={1.1}>
                                {monthlyPackage?.product.priceString ?? DEMO_MONTHLY}
                            </Text>
                            <Text style={styles.perMonth} maxFontSizeMultiplier={1.1}>
                                {` / ${t('paywallPeriodMonth') || 'mo'}`}
                            </Text>
                        </View>
                    </AnimatedPlanCard>
                </View>
            </View>
            {packages.length === 0 && !loadingOfferings && (
                <MysticalText variant="body" style={styles.noPackages}>
                    {t('paywallNoPackagesAvailable')}
                </MysticalText>
            )}
        </>
    );

    const stickyFooter = (
        <View style={[styles.bottomDock, { paddingBottom: bottomPad }]}>
            <LinearGradient
                colors={['transparent', 'rgba(8, 6, 20, 0.94)', 'rgba(8, 6, 20, 0.98)']}
                locations={[0, 0.25, 1]}
                style={[
                    styles.bottomDockFade,
                    { height: (Platform.OS === 'ios' ? 210 : 172) + bottomPad },
                ]}
                pointerEvents="none"
            />
            <View style={styles.bottomDockInner}>
                <View style={styles.dockLinksBlock}>
                    {Platform.OS === 'ios' && (
                        <TouchableOpacity
                            style={styles.redeemCodeButtonDock}
                            onPress={handleRedeemCode}
                            activeOpacity={0.85}
                            hitSlop={{ top: 8, bottom: 8, left: 16, right: 16 }}
                        >
                            <MysticalText variant="caption" style={styles.redeemCodeText}>
                                {t('paywallRedeemCode')}
                            </MysticalText>
                        </TouchableOpacity>
                    )}
                    <View style={styles.footerDock}>
                        <TouchableOpacity
                            onPress={handleRestore}
                            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        >
                            <MysticalText variant="caption" style={styles.footerLink}>
                                {t('paywallRestorePurchases')}
                            </MysticalText>
                        </TouchableOpacity>
                        <View style={styles.footerDivider} />
                        <TouchableOpacity onPress={openTerms} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                            <MysticalText variant="caption" style={styles.footerLink}>
                                {t('termsOfUse')}
                            </MysticalText>
                        </TouchableOpacity>
                        <View style={styles.footerDivider} />
                        <TouchableOpacity onPress={openPrivacy} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                            <MysticalText variant="caption" style={styles.footerLink}>
                                {t('privacyPolicy')}
                            </MysticalText>
                        </TouchableOpacity>
                    </View>
                </View>
                <Pressable
                    style={({ pressed }) => [
                        styles.ctaOuter,
                        pressed && styles.ctaPressed,
                        (!selectedPackage || isPurchasing) && styles.ctaDisabled,
                    ]}
                    onPress={handlePurchase}
                    disabled={!selectedPackage || isPurchasing}
                >
                    <LinearGradient
                        colors={Colors.goldGradient as [string, string, string]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.ctaGradient}
                    >
                        {isPurchasing ? (
                            <ActivityIndicator color="#1a1408" size="small" />
                        ) : (
                            <Text style={styles.ctaLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
                                {isSelectedPackageTrialEligible
                                    ? t('paywallHybridCtaTryFreeCancel')
                                    : `${t('continue') || 'Continue'} · \u200E${cleanSelectedPrice}\u200E/${selectedPeriod}`}
                            </Text>
                        )}
                    </LinearGradient>
                </Pressable>
                <View style={styles.ctaSubtextWrap}>
                    <Text style={[styles.postTrialPriceText, isRTL && styles.rtlText]}>
                        {isSelectedPackageTrialEligible
                            ? (t('paywallPostTrialPricing') || '3 days free, then {{price}}/{{period}}')
                                .replace('{{price}}', `\u200E${cleanSelectedPrice}\u200E`)
                                .replace('{{period}}', selectedPeriod)
                                .replace(/\s{2,}/g, ' ')
                                .trim()
                            : (annualSelected && annualPackage
                                ? (t('paywallBilledAnnuallyAt') || 'Billed annually at {{price}}')
                                      .replace('{{price}}', `\u200E${cleanSelectedPrice}\u200E`)
                                      .replace(/\s{2,}/g, ' ')
                                      .trim()
                                : `${cleanSelectedPrice} / ${selectedPeriod}`.replace(/\s{2,}/g, ' ').trim())}
                    </Text>
                    {isSelectedPackageTrialEligible ? (
                        <MysticalText style={styles.trustMini}>{t('paywallTrustLine')}</MysticalText>
                    ) : null}
                </View>
            </View>
        </View>
    );

    const inner = (
        <>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardAvoid}
            >
                <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={[
                        styles.scrollContent,
                        styles.scrollContentGrow,
                        { paddingBottom: scrollPadBottom },
                        compact && styles.scrollContentCompact,
                    ]}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={[styles.header, isOnboarding && styles.headerOnboardingPaywall]}>
                        <MysticalText variant="h1" style={styles.hybridTitle}>
                            {hybridHeaderTitle}
                        </MysticalText>
                    </View>

                    <View style={styles.features}>
                        {hybridFeatureKeys.map((key) => (
                            <View key={key} style={[styles.featureRow, isRTL && styles.featureRowRtl]}>
                                <Sparkles color={Colors.primary} size={22} style={styles.featureIcon} />
                                <MysticalText variant="body" style={styles.featureText}>
                                    {t(key)}
                                </MysticalText>
                            </View>
                        ))}
                    </View>

                    {isUserTrialEligible ? (
                        <View style={styles.timelineCard}>
                            <MysticalText variant="caption" style={styles.timelineHeading}>
                                {t('paywallHybridTimelineHeading')}
                            </MysticalText>
                            <View style={styles.timelineSteps}>
                                {TIMELINE_STEP_KEYS.map((stepKey, index) => (
                                    <View
                                        key={stepKey}
                                        style={[styles.timelineStepBlock, isRTL && styles.timelineStepBlockRtl]}
                                    >
                                        <View style={styles.timelineRail}>
                                            <View style={styles.timelineDot} />
                                            {index < TIMELINE_STEP_KEYS.length - 1 ? (
                                                <View style={styles.timelineConnector} />
                                            ) : null}
                                        </View>
                                        <MysticalText variant="body" style={styles.timelineStepText}>
                                            {t(stepKey)}
                                        </MysticalText>
                                    </View>
                                ))}
                            </View>
                            <View style={[styles.timelineContinuationWrap, isRTL && styles.timelineContinuationWrapRtl]}>
                                <Sparkles size={14} color={Colors.primary} style={styles.timelineContinuationIcon} />
                                <MysticalText variant="caption" style={styles.timelineContinuationText}>
                                    {t('paywallPathContinuation')}
                                </MysticalText>
                            </View>
                        </View>
                    ) : hasStartedPath ? (
                        /* Case A: Started path progress card */
                        <View style={styles.timelineCard}>
                            <MysticalText variant="caption" style={styles.timelineHeading}>
                                {t('paywallPathProgressHeading')}
                            </MysticalText>
                            <View style={[styles.progressContentRow, isRTL && styles.progressContentRowRtl]}>
                                <Sparkles size={18} color={Colors.primary} style={styles.progressIcon} />
                                <Text style={[styles.progressTextMain, isRTL && styles.rtlText]}>
                                    {progressText}
                                </Text>
                            </View>
                            <View style={styles.progressBarTrack}>
                                <View
                                    style={[
                                        styles.progressBarFill,
                                        { width: `${Math.min(100, Math.max(6, Math.round((completedCount / 30) * 100)))}%` },
                                    ]}
                                />
                            </View>
                            <View style={[styles.timelineContinuationWrap, isRTL && styles.timelineContinuationWrapRtl]}>
                                <Sparkles size={14} color={Colors.primary} style={styles.timelineContinuationIcon} />
                                <View style={styles.nextStageTextCol}>
                                    <Text style={[styles.nextStageTitle, isRTL && styles.rtlText]}>
                                        {`${t('paywallPathNextStage')}: ${nextStageName}`}
                                    </Text>
                                    <Text style={[styles.nextStagePurpose, isRTL && styles.rtlText]}>
                                        {nextStagePurpose}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    ) : (
                        /* Case B: Four path stages card */
                        <View style={styles.timelineCard}>
                            <MysticalText variant="caption" style={styles.timelineHeading}>
                                {t('paywallPathStagesHeading')}
                            </MysticalText>
                            <View style={styles.stagesList}>
                                {(['clarity', 'release', 'action', 'integration'] as PathStage[]).map((stageKey, idx) => {
                                    const stage = PATH_STAGES[stageKey];
                                    const stageName = t(stage.nameKey) || stage.defaultName;
                                    const stagePurpose = t(stage.purposeKey) || stage.defaultPurpose;
                                    return (
                                        <View key={stageKey} style={[styles.stageItemRow, isRTL && styles.stageItemRowRtl]}>
                                            <View style={styles.stageNumberCircle}>
                                                <Text style={styles.stageNumberText}>{idx + 1}</Text>
                                            </View>
                                            <View style={[styles.stageTextCol, isRTL && styles.stageTextColRtl]}>
                                                <Text style={[styles.stageNameHeading, isRTL && styles.rtlText]}>
                                                    {stageName}
                                                </Text>
                                                <Text style={[styles.stagePurposeSubtitle, isRTL && styles.rtlText]}>
                                                    {stagePurpose}
                                                </Text>
                                            </View>
                                        </View>
                                    );
                                })}
                            </View>
                        </View>
                    )}

                    <MysticalText variant="caption" style={styles.choosePlanLabel}>
                        {t('paywallHybridChoosePlan')}
                    </MysticalText>
                    <View style={styles.planSectionWrap}>{planSection}</View>
                    <View style={styles.planPushSpacer} />
                </ScrollView>
            </KeyboardAvoidingView>

            {stickyFooter}

            <TouchableOpacity
                style={[styles.closeButton, { top: insets.top + 8 }]}
                onPress={() => {
                    if (navigation.canGoBack()) {
                        navigation.goBack();
                        return;
                    }
                    if (isOnboarding) {
                        navigation.replace('Analysis', {});
                    }
                }}
                hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
            >
                <X color={Colors.textSecondary} size={26} />
            </TouchableOpacity>
        </>
    );

    if (useMagicalBg) {
        return (
            <View style={styles.rootPremium}>
                <AnalysisMagicalBackground />
                <SafeAreaView style={styles.safePremium} edges={['top', 'left', 'right', 'bottom']}>
                    {inner}
                </SafeAreaView>
            </View>
        );
    }

    return (
        <GradientBackground>
            <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
                {inner}
            </SafeAreaView>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    rootPremium: {
        flex: 1,
        backgroundColor: '#080614',
    },
    safePremium: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    safe: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    keyboardAvoid: {
        flex: 1,
    },
    scroll: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 22,
        paddingTop: 18,
    },
    scrollContentCompact: {
        paddingTop: 12,
    },
    scrollContentGrow: {
        flexGrow: 1,
    },
    closeButton: {
        position: 'absolute',
        right: 18,
        zIndex: 20,
        padding: 4,
    },
    header: {
        alignItems: 'center',
        marginTop: 0,
        marginBottom: 14,
    },
    headerOnboardingPaywall: {
        marginBottom: 16,
    },
    title: {
        color: Colors.text,
        textAlign: 'center',
        marginBottom: 10,
    },
    hybridTitle: {
        color: Colors.text,
        textAlign: 'center',
        marginBottom: 4,
        paddingHorizontal: 4,
        lineHeight: 30,
        fontSize: 22,
        fontWeight: '800',
    },
    features: {
        marginTop: 4,
        marginBottom: 6,
    },
    featureRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 14,
    },
    featureRowRtl: {
        flexDirection: 'row-reverse',
    },
    featureIcon: {
        marginEnd: 12,
        marginTop: 2,
        flexShrink: 0,
    },
    featureText: {
        color: Colors.text,
        flex: 1,
        fontSize: 15,
        lineHeight: 22,
    },
    timelineCard: {
        marginTop: 10,
        marginBottom: 20,
        paddingVertical: 16,
        paddingHorizontal: 14,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.22)',
        borderStartWidth: 3,
        borderStartColor: 'rgba(212, 175, 55, 0.75)',
    },
    timelineStepBlockRtl: {
        flexDirection: 'row-reverse',
    },
    timelineHeading: {
        color: Colors.primary,
        fontWeight: '800',
        fontSize: 13,
        letterSpacing: 0.6,
        textTransform: 'uppercase',
        textAlign: 'center',
        marginBottom: 14,
    },
    timelineSteps: {
        gap: 0,
    },
    timelineStepBlock: {
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: 12,
    },
    timelineRail: {
        width: 26,
        alignItems: 'center',
    },
    timelineDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: Colors.primary,
        marginTop: 5,
    },
    timelineConnector: {
        width: 2,
        flex: 1,
        minHeight: 14,
        marginTop: 2,
        backgroundColor: 'rgba(212, 175, 55, 0.35)',
    },
    timelineStepText: {
        flex: 1,
        color: Colors.text,
        fontSize: 14,
        lineHeight: 21,
        paddingTop: 1,
    },
    timelineContinuationWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 14,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: 'rgba(212, 175, 55, 0.16)',
    },
    timelineContinuationWrapRtl: {
        flexDirection: 'row-reverse',
    },
    timelineContinuationIcon: {
        opacity: 0.9,
    },
    timelineContinuationText: {
        flex: 1,
        color: 'rgba(255, 255, 255, 0.8)',
        fontSize: 12.5,
        lineHeight: 18,
        fontWeight: '500',
    },
    choosePlanLabel: {
        textAlign: 'center',
        color: Colors.textSecondary,
        fontSize: 13,
        fontWeight: '700',
        marginBottom: 10,
        letterSpacing: 0.3,
    },
    planPushSpacer: {
        flexGrow: 1,
        minHeight: 8,
    },
    planSectionWrap: {
        marginBottom: 0,
    },
    loadingBox: {
        alignItems: 'center',
        paddingVertical: 28,
    },
    loadingText: {
        color: Colors.textSecondary,
        marginTop: 12,
    },
    cardsRow: {
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: 10,
    },
    cardColumn: {
        flex: 1,
    },
    annualColumn: {
        position: 'relative',
    },
    planCardPress: {
        flex: 1,
    },
    planCardInner: {
        flex: 1,
        borderRadius: 14,
        paddingVertical: 10,
        paddingHorizontal: 8,
        backgroundColor: 'rgba(255,255,255,0.04)',
        minHeight: 110,
        justifyContent: 'center',
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 0 },
    },
    planCardHeroTint: {
        backgroundColor: 'rgba(212, 175, 55, 0.08)',
    },
    planCardInnerAlignTop: {
        justifyContent: 'flex-start',
        paddingTop: 12,
    },
    cardHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 2,
    },
    cardHeaderRowRtl: {
        flexDirection: 'row-reverse',
    },
    packageTitle: {
        color: Colors.text,
        marginBottom: 2,
        fontSize: 14,
        fontWeight: '700',
    },
    annualPriceMain: {
        color: Colors.primary,
        fontWeight: '800',
        fontSize: 16,
        marginTop: 0,
    },
    annualPriceSuffix: {
        color: 'rgba(220, 210, 180, 0.9)',
        fontWeight: '600',
        fontSize: 12,
    },
    annualTotalSub: {
        color: 'rgba(200, 206, 220, 0.85)',
        fontWeight: '500',
        fontSize: 11,
        lineHeight: 14,
    },
    annualTotalSubRtl: {
        textAlign: 'right',
    },
    annualSubInlineRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginTop: 2,
    },
    annualSubInlineRowRtl: {
        flexDirection: 'row-reverse',
    },
    progressContentRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 10,
    },
    progressContentRowRtl: {
        flexDirection: 'row-reverse',
    },
    progressIcon: {
        flexShrink: 0,
    },
    progressTextMain: {
        flex: 1,
        color: Colors.text,
        fontSize: 14,
        lineHeight: 20,
        fontWeight: '600',
    },
    progressBarTrack: {
        height: 5,
        borderRadius: 3,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        overflow: 'hidden',
        marginBottom: 8,
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 3,
        backgroundColor: Colors.primary,
    },
    nextStageTextCol: {
        flex: 1,
    },
    nextStageTitle: {
        color: Colors.primary,
        fontSize: 12.5,
        fontWeight: '700',
        marginBottom: 2,
    },
    nextStagePurpose: {
        color: 'rgba(200, 206, 220, 0.85)',
        fontSize: 12,
        lineHeight: 16,
    },
    stagesList: {
        gap: 12,
        marginTop: 2,
    },
    stageItemRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    stageItemRowRtl: {
        flexDirection: 'row-reverse',
    },
    stageNumberCircle: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: 'rgba(212, 175, 55, 0.18)',
        borderWidth: 1,
        borderColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 1,
    },
    stageNumberText: {
        color: Colors.primary,
        fontSize: 11,
        fontWeight: '800',
    },
    stageTextCol: {
        flex: 1,
    },
    stageTextColRtl: {
        alignItems: 'flex-end',
    },
    stageNameHeading: {
        color: Colors.text,
        fontSize: 14,
        fontWeight: '700',
        marginBottom: 2,
    },
    stagePurposeSubtitle: {
        color: 'rgba(200, 206, 220, 0.85)',
        fontSize: 12.5,
        lineHeight: 17,
    },
    packagePriceGold: {
        color: Colors.primary,
        fontWeight: '700',
        fontSize: 16,
        marginTop: 0,
    },
    priceInlineRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    priceInlineRowRtl: {
        flexDirection: 'row-reverse',
    },
    ltrText: {
        writingDirection: 'ltr',
    },
    ctaSubtextWrap: {
        alignItems: 'center',
        marginTop: 6,
        gap: 2,
    },
    postTrialPriceText: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.primary,
        textAlign: 'center',
        letterSpacing: 0.2,
    },
    rtlText: {
        textAlign: 'right',
    },
    perMonth: {
        color: 'rgba(200, 206, 220, 0.85)',
        fontWeight: '500',
        fontSize: 12,
    },
    savePill: {
        backgroundColor: 'rgba(212, 175, 55, 0.22)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.4)',
    },
    savePillText: {
        color: Colors.primary,
        fontWeight: '800',
        fontSize: 10,
        letterSpacing: 0.2,
    },
    noPackages: {
        color: Colors.textSecondary,
        textAlign: 'center',
        paddingVertical: 16,
    },
    bottomDock: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 22,
        zIndex: 15,
    },
    bottomDockFade: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: Platform.OS === 'ios' ? 210 : 172,
        top: undefined,
    },
    bottomDockInner: {
        paddingTop: 8,
        paddingBottom: 6,
    },
    dockLinksBlock: {
        width: '100%',
        alignItems: 'center',
        marginBottom: 12,
    },
    redeemCodeButtonDock: {
        alignItems: 'center',
        paddingVertical: 2,
        marginBottom: 6,
    },
    footerDock: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 4,
    },
    ctaOuter: {
        borderRadius: 28,
        overflow: 'hidden',
        minHeight: 62,
        ...Platform.select({
            ios: {
                shadowColor: Colors.primary,
                shadowOffset: { width: 0, height: 12 },
                shadowOpacity: 0.42,
                shadowRadius: 20,
            },
            android: { elevation: 16 },
        }),
    },
    ctaPressed: {
        opacity: 0.94,
        transform: [{ scale: 0.99 }],
    },
    ctaDisabled: {
        opacity: 0.55,
    },
    ctaGradient: {
        minHeight: 62,
        paddingVertical: 20,
        paddingHorizontal: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    ctaLabel: {
        color: '#1a1408',
        fontWeight: '900',
        fontSize: 18,
        textAlign: 'center',
        letterSpacing: 0.3,
        ...Platform.select({
            ios: { fontFamily: 'Avenir Next' },
            android: { fontFamily: 'sans-serif-medium' },
        }),
    },
    trustMini: {
        marginTop: 10,
        color: 'rgba(130, 138, 158, 0.75)',
        fontSize: 11,
        textAlign: 'center',
    },
    redeemCodeText: {
        color: Colors.textSecondary,
        textDecorationLine: 'underline',
        opacity: 0.9,
    },
    footerLink: {
        color: Colors.textSecondary,
        textDecorationLine: 'underline',
    },
    footerDivider: {
        width: 1,
        height: 12,
        backgroundColor: Colors.textSecondary,
        opacity: 0.5,
    },
});
