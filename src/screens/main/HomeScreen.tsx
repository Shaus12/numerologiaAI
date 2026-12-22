import React from 'react';
import { StyleSheet, View, ScrollView, TouchableOpacity, Modal, Animated, Dimensions, Pressable, LayoutChangeEvent, Text } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GradientBackground } from '../../components/shared/GradientBackground';
import { MysticalText } from '../../components/ui/MysticalText';
import { GlassCard } from '../../components/ui/GlassCard';
import { Colors } from '../../constants/Colors';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { ChevronRight, BookOpen, Zap, MessageCircle, Users, Phone, Home, Type, Calendar, Info, X, Heart, Compass, AlertTriangle } from 'lucide-react-native';
import { DailyTrinityCards } from '../../components/home/DailyTrinityCards';
import { DailyForecastSheet } from '../../components/home/DailyForecastSheet';
import { CosmicIdentityBadge } from '../../components/home/CosmicIdentityBadge';
import { OracleBanner } from '../../components/home/OracleBanner';
import { TarotRevealModal } from '../../components/home/TarotRevealModal';
import { PathHomeCard } from '../../components/home/PathHomeCard';
// import { DeepDiveCta } from '../../components/home/DeepDiveCta';
import { StatPillsRow } from '../../components/home/StatPillsRow';
import { zodiacGlyphForBirthdate } from '../../utils/cosmicHeroBadges';
import { AIService } from '../../services/ai';
import { useSettings } from '../../context/SettingsContext';
import { useUser } from '../../context/UserContext';
import { useRevenueCat } from '../../context/RevenueCatContext';
import { localeForLanguage } from '../../utils/translations';
import { useFocusEffect } from '@react-navigation/native';
import {
    requestNotificationPermissions,
    scheduleDailyMorningReminder,
    scheduleDailyMorningReminderIfGranted,
    isNotificationPermissionDetermined,
    scheduleStep1SkippedEveningNotification,
} from '../../utils/notifications';
import { buildLifePathFallbackInsight } from '../../utils/dailyOracleStorage';
import {
    getStoredLastFetchedDate,
    getTodayLocalDateKey,
    loadDailyBlueprint,
    saveDailyBlueprint,
} from '../../utils/dailyBlueprintStorage';
import { getWesternSunSign, NumerologyEngine } from '../../utils/numerology';
import { getDailyTarotCard, getDailyPersonalNumber } from '../../utils/dailyCosmic';
import { useOnboardingStore } from '../../../store/onboardingStore';
import { usePathStore } from '../../../store/pathStore';
import { ScoreExplanationModal } from '../../components/shared/ScoreExplanationModal';
import { getDailyGuidancePathContext } from '../../utils/pathPersonalizationStorage';
import { cleanDashes } from '../../utils/cleanDashes';

/** Only show the OS notification prompt once, on the user's first visit to Home (e.g. after analysis → MainTabs). */
const NOTIFICATION_FIRST_HOME_PROMPT_KEY = 'notification_first_home_prompt_v1';
import { dailyNumberForGuide } from '../../data/dailyActionGuide';

export type DailyInsightData = {
    cosmicMessage: string;
    energyScore: number;
    luckyHour: string;
    luckyColor: string;
};

export type DailyActionGuideData = {
    cosmicMessage: string;
    todaysAction: string;
    deepDiveCareer: string;
    deepDiveLove: string;
    deepDiveSelf: string;
};

function extractJsonString(raw: string): string {
    let s = raw.trim();
    // Strip markdown code fences (e.g. ```json ... ``` or ``` ... ```)
    const codeFence = /^```(?:json)?\s*\n?([\s\S]*?)\n?```\s*$/;
    const match = s.match(codeFence);
    if (match) s = match[1].trim();
    return s;
}

function parseDailyActionGuide(raw: string): DailyActionGuideData | null {
    if (!raw) return null;
    const toParse = extractJsonString(raw);
    try {
        const parsed = JSON.parse(toParse) as Record<string, unknown>;
        if (
            typeof parsed.cosmicMessage === 'string' &&
            typeof parsed.todaysAction === 'string' &&
            typeof parsed.deepDiveCareer === 'string' &&
            typeof parsed.deepDiveLove === 'string' &&
            typeof parsed.deepDiveSelf === 'string'
        ) {
            return {
                cosmicMessage: cleanDashes(parsed.cosmicMessage.trim()),
                todaysAction: cleanDashes(parsed.todaysAction.trim()),
                deepDiveCareer: cleanDashes(parsed.deepDiveCareer.trim()),
                deepDiveLove: cleanDashes(parsed.deepDiveLove.trim()),
                deepDiveSelf: cleanDashes(parsed.deepDiveSelf.trim()),
            };
        }
        return null;
    } catch {
        return null;
    }
}

function parseDailyInsight(raw: string, fallbackMessage: string): DailyInsightData | null {
    if (!raw) return null;
    const toParse = extractJsonString(raw);
    try {
        const parsed = JSON.parse(toParse) as Record<string, unknown>;
        if (typeof parsed.cosmicMessage !== 'string' || !parsed.cosmicMessage.trim()) {
            return null;
        }
        const cosmicMessage = cleanDashes(parsed.cosmicMessage.trim());
        const energyScore = typeof parsed.energyScore === 'number' && parsed.energyScore >= 1 && parsed.energyScore <= 100
            ? Math.round(parsed.energyScore) : 50;
        const luckyHour = typeof parsed.luckyHour === 'string' && parsed.luckyHour.trim()
            ? cleanDashes(parsed.luckyHour.trim()) : '—';
        const luckyColor = typeof parsed.luckyColor === 'string' && parsed.luckyColor.trim()
            ? cleanDashes(parsed.luckyColor.trim()) : '—';
        return { cosmicMessage, energyScore, luckyHour, luckyColor };
    } catch {
        return null;
    }
}

const getAstroMeaning = (sign: string, t: (key: string) => string) => {
    const s = sign.toLowerCase();
    if (s.includes('aries')) return t('astroMeaningAries');
    if (s.includes('taurus')) return t('astroMeaningTaurus');
    if (s.includes('gemini')) return t('astroMeaningGemini');
    if (s.includes('cancer')) return t('astroMeaningCancer');
    if (s.includes('leo')) return t('astroMeaningLeo');
    if (s.includes('virgo')) return t('astroMeaningVirgo');
    if (s.includes('libra')) return t('astroMeaningLibra');
    if (s.includes('scorpio')) return t('astroMeaningScorpio');
    if (s.includes('sagittarius')) return t('astroMeaningSagittarius');
    if (s.includes('capricorn')) return t('astroMeaningCapricorn');
    if (s.includes('aquarius')) return t('astroMeaningAquarius');
    if (s.includes('pisces')) return t('astroMeaningPisces');
    return t('astroMeaningDefault');
};

const getNumMeaning = (num: number, t: (key: string) => string) => {
    const n = Number(num);
    switch (n) {
        case 1: return t('numMeaning1');
        case 2: return t('numMeaning2');
        case 3: return t('numMeaning3');
        case 4: return t('numMeaning4');
        case 5: return t('numMeaning5');
        case 6: return t('numMeaning6');
        case 7: return t('numMeaning7');
        case 8: return t('numMeaning8');
        case 9: return t('numMeaning9');
        case 11: return t('numMeaning11');
        case 22: return t('numMeaning22');
        case 33: return t('numMeaning33');
        default: return t('numMeaningDefault');
    }
};

type Props = BottomTabScreenProps<MainTabParamList, 'Home'> & {
    route: { params?: MainTabParamList['Home'] & { openDailyInsight?: boolean } }
};

export const HomeScreen: React.FC<Props> = ({ route, navigation }) => {
    const { language, t, isRTL } = useSettings();
    const { userProfile, numerologyResults } = useUser();
    const { isPro, hasBillingIssue, presentCustomerCenter } = useRevenueCat();
    const [billingBannerDismissed, setBillingBannerDismissed] = React.useState(false);

    const hasStoredReading = Boolean(numerologyResults?.reading?.trim());
    // ── Walkthrough ──────────────────────────────────────────────────────────
    const WALKTHROUGH_KEY = 'home_walkthrough_v2';
    const [showWelcomeOrientation, setShowWelcomeOrientation] = React.useState(false);
    const [walkthroughStep, setWalkthroughStep] = React.useState(0);
    const [guideCardY, setGuideCardY] = React.useState(0);
    const pulseAnim = React.useRef(new Animated.Value(1)).current;
    const insets = useSafeAreaInsets();
    const SCREEN_W = Dimensions.get('window').width;

    const onAnalysisCardPress = () => {
        if (!hasStoredReading) return;
        const parent = navigation.getParent();
        const params: RootStackParamList['AnalysisComplete'] = {
            reading: numerologyResults!.reading!,
            lifePath: numerologyResults!.lifePath ?? 0,
            destiny: numerologyResults!.destiny ?? 0,
            soulUrge: numerologyResults!.soulUrge ?? 0,
            personality: numerologyResults!.personality ?? 0,
            language: userProfile?.language ?? language,
            personalYear: numerologyResults!.personalYear ?? 0,
            dailyNumber: numerologyResults!.dailyNumber ?? 0,
            birthdate: userProfile?.birthdate,
        };
        (parent as any)?.navigate('AnalysisComplete', params);
    };

    const openPathStep = (day?: number) => {
        const parent = navigation.getParent();
        if (parent) {
            (parent as any).navigate('PathStep', day ? { day } : undefined);
        } else {
            (navigation as any).navigate('PathStep', day ? { day } : undefined);
        }
    };

    // Use context (persistent) data as primary, route.params as fallback for fresh navigation
    const name = userProfile?.name ?? route.params?.name ?? t('seeker');
    const lifePath = numerologyResults?.lifePath ?? route.params?.lifePath ?? 0;
    const destiny = numerologyResults?.destiny ?? route.params?.destiny ?? 0;
    const soulUrge = numerologyResults?.soulUrge ?? route.params?.soulUrge ?? 0;
    const personality = numerologyResults?.personality ?? route.params?.personality ?? 0;
    const personalYear = numerologyResults?.personalYear ?? route.params?.personalYear ?? 0;
    const dailyNumber = numerologyResults?.dailyNumber ?? route.params?.dailyNumber ?? 0;


    const [dailyInsight, setDailyInsight] = React.useState<DailyInsightData>(() => ({
        cosmicMessage: t('dailyInsight'),
        energyScore: 50,
        luckyHour: '—',
        luckyColor: '—',
    }));
    const [loadingInsight, setLoadingInsight] = React.useState(true);
    /** Tarot + Personal Daily Number from daily blueprint cache or fresh daily engine (requires birthdate). */
    const [blueprintTarotName, setBlueprintTarotName] = React.useState<string | null>(null);
    const [blueprintPersonalNum, setBlueprintPersonalNum] = React.useState<number | null>(null);
    const skeletonPulse = React.useRef(new Animated.Value(0.38)).current;

    const [dailyGuide, setDailyGuide] = React.useState<DailyActionGuideData | null>(null);
    const [loadingGuide, setLoadingGuide] = React.useState(true);
    const scrollViewRef = React.useRef<ScrollView>(null);
    const [showToolkitInfo, setShowToolkitInfo] = React.useState(false);
    const [showForecastSheet, setShowForecastSheet] = React.useState(false);
    const [showTarotModal, setShowTarotModal] = React.useState(false);
    const [isTarotRevealed, setIsTarotRevealed] = React.useState(false);
    const [showEnergyExplainModal, setShowEnergyExplainModal] = React.useState(false);

    const todayDateKey = React.useMemo(() => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    }, []);

    React.useEffect(() => {
        AsyncStorage.getItem(`tarot_revealed_${todayDateKey}`).then((val) => {
            if (val === 'true') {
                setIsTarotRevealed(true);
            }
        }).catch(() => {});
    }, [todayDateKey]);

    const energyBreakdown = React.useMemo(() => {
        const activeDailyNum = blueprintPersonalNum ?? dailyNumber ?? 1;
        return NumerologyEngine.getDailyEnergyBreakdown(
            lifePath,
            activeDailyNum,
            new Date(),
            dailyInsight.energyScore,
            t
        );
    }, [blueprintPersonalNum, dailyNumber, lifePath, dailyInsight.energyScore, t]);

    React.useEffect(() => {
        if (route.params?.openDailyInsight) {
            scrollViewRef.current?.scrollTo({ x: 0, y: 0, animated: true });
        }
    }, [route.params?.openDailyInsight]);

    // Fallback permission request: if the user reaches Home and notification permission is still undetermined
    // (e.g. they left Step 1 without completing it), show the NotificationPermissionScreen with the path variant once,
    // the first time Home is opened. Never show it more than once per install.
    React.useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(async () => {
            try {
                if (cancelled) return;

                const alreadyPrompted = await AsyncStorage.getItem(NOTIFICATION_FIRST_HOME_PROMPT_KEY);
                if (cancelled) return;

                if (alreadyPrompted === '1') {
                    if (!isPro) {
                        await scheduleDailyMorningReminderIfGranted(language);
                    }
                    await scheduleStep1SkippedEveningNotification(language);
                    return;
                }

                // Mark immediately so it never shows more than once per install
                await AsyncStorage.setItem(NOTIFICATION_FIRST_HOME_PROMPT_KEY, '1');

                const determined = await isNotificationPermissionDetermined();
                if (cancelled) return;

                if (determined) {
                    if (!isPro) {
                        await scheduleDailyMorningReminderIfGranted(language);
                    }
                    await scheduleStep1SkippedEveningNotification(language);
                    return;
                }

                // Notification permission is still undetermined: show NotificationPermissionScreen with path variant
                const parent = navigation.getParent();
                const targetNav = parent && typeof (parent as any).navigate === 'function' ? parent : navigation;
                (targetNav as any).navigate('NotificationPermission', { variant: 'path' });
            } catch (err) {
                console.warn('HomeScreen: notification fallback check failed', err);
            }
        }, 800);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [language, isPro, navigation]);

    React.useEffect(() => {
        AsyncStorage.getItem(WALKTHROUGH_KEY)
            .then(done => { if (!done) setTimeout(() => setShowWelcomeOrientation(true), 900); })
            .catch(() => {});
    }, []);

    React.useEffect(() => {
        if (walkthroughStep === 2 || walkthroughStep === 3 || walkthroughStep === 4) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1.45, duration: 750, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
                ])
            ).start();
        } else {
            pulseAnim.stopAnimation?.();
            pulseAnim.setValue(1);
        }
    }, [walkthroughStep]);

    React.useEffect(() => {
        if (!loadingInsight) return;
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(skeletonPulse, {
                    toValue: 0.92,
                    duration: 650,
                    useNativeDriver: true,
                }),
                Animated.timing(skeletonPulse, {
                    toValue: 0.32,
                    duration: 650,
                    useNativeDriver: true,
                }),
            ]),
        );
        loop.start();
        return () => {
            loop.stop();
            skeletonPulse.setValue(0.38);
        };
    }, [loadingInsight, skeletonPulse]);

    /** Scroll Daily Action Guide into view when step 1 opens */
    React.useEffect(() => {
        if (walkthroughStep !== 1) return;
        const scrollToGuide = () => {
            const y = guideCardY > 0 ? Math.max(0, guideCardY - 12) : 260;
            scrollViewRef.current?.scrollTo({ y, animated: true });
        };
        const t1 = setTimeout(scrollToGuide, 400);
        const t2 = setTimeout(scrollToGuide, 1100);
        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
        };
    }, [walkthroughStep, guideCardY]);

    const onGuideCardLayout = React.useCallback((e: LayoutChangeEvent) => {
        setGuideCardY(e.nativeEvent.layout.y);
    }, []);

    useFocusEffect(
        React.useCallback(() => {
            let active = true;

            const runDailyEngine = async () => {
                const todayKey = getTodayLocalDateKey();
                const birthdate = (userProfile?.birthdate ?? '').trim();
                const focusArea = userProfile?.focus ?? '';

                try {
                    const [lastDate, cached] = await Promise.all([
                        getStoredLastFetchedDate(),
                        loadDailyBlueprint(),
                    ]);
                    if (!active) return;

                    const cacheValid =
                        lastDate === todayKey &&
                        cached !== null &&
                        birthdate.length > 0 &&
                        cached.birthdate === birthdate &&
                        cached.language === language;

                    if (cacheValid && cached) {
                        setDailyInsight({
                            cosmicMessage: cached.insight.cosmicMessage,
                            energyScore: cached.insight.energyScore,
                            luckyHour: cached.insight.luckyHour,
                            luckyColor: cached.insight.luckyColor,
                        });
                        setBlueprintTarotName(cached.tarotCardName);
                        setBlueprintPersonalNum(cached.personalDailyNumber);
                        setLoadingInsight(false);
                        return;
                    }

                    if (!birthdate) {
                        setLoadingInsight(true);
                        setBlueprintTarotName(null);
                        setBlueprintPersonalNum(null);
                        try {
                            const fetchLive = () => AIService.getDailyInsight(
                                lifePath,
                                language,
                                {
                                    identity: userProfile?.identity,
                                    focus: focusArea,
                                },
                            );
                            let live = await fetchLive();
                            let parsed = live ? parseDailyInsight(live, t('dailyInsightFallback')) : null;
                            if (!parsed) {
                                console.warn('[HomeScreen] First daily insight parse failed, retrying once...');
                                try {
                                    live = await fetchLive();
                                    parsed = live ? parseDailyInsight(live, t('dailyInsightFallback')) : null;
                                } catch {
                                    parsed = null;
                                }
                            }
                            if (!active) return;
                            setDailyInsight(parsed ?? buildLifePathFallbackInsight(lifePath, focusArea, language));
                        } catch (error) {
                            console.error('Daily insight (no birthdate) error:', error);
                            if (!active) return;
                            setDailyInsight(buildLifePathFallbackInsight(lifePath, focusArea, language));
                        } finally {
                            if (active) setLoadingInsight(false);
                        }
                        return;
                    }

                    setLoadingInsight(true);
                    setBlueprintTarotName(null);
                    setBlueprintPersonalNum(null);

                    const personalDailyNumber = getDailyPersonalNumber(birthdate);
                    const zodiacSign = getWesternSunSign(birthdate);
                    const card = getDailyTarotCard(birthdate, name || t('seeker'), todayKey);

                    const pathContext = getDailyGuidancePathContext(
                        userProfile,
                        language as any,
                        userProfile?.identity || userProfile?.gender || useOnboardingStore.getState().gender
                    );

                    const personalDailyNumberMeaning = getNumMeaning(personalDailyNumber, t);
                    const fetchDaily = () => AIService.generateDailyMessage({
                        zodiacSign,
                        personalDailyNumber,
                        personalDailyNumberMeaning,
                        tarotCardName: card.name,
                        lifePath,
                        language,
                        context: { identity: userProfile?.identity, focus: focusArea },
                        pathContext,
                    });

                    let raw = await fetchDaily();
                    let parsedInsight = raw ? parseDailyInsight(raw, t('dailyInsightFallback')) : null;
                    if (!parsedInsight) {
                        console.warn('[HomeScreen] First daily message parse failed, retrying once...');
                        try {
                            raw = await fetchDaily();
                            parsedInsight = raw ? parseDailyInsight(raw, t('dailyInsightFallback')) : null;
                        } catch {
                            parsedInsight = null;
                        }
                    }

                    const insight = parsedInsight ?? buildLifePathFallbackInsight(lifePath, focusArea, language);

                    await saveDailyBlueprint(todayKey, {
                        birthdate,
                        language,
                        zodiacSign,
                        personalDailyNumber,
                        tarotCardId: card.id,
                        tarotCardName: card.name,
                        insight: {
                            cosmicMessage: insight.cosmicMessage,
                            energyScore: insight.energyScore,
                            luckyHour: insight.luckyHour,
                            luckyColor: insight.luckyColor,
                        },
                    });

                    if (!active) return;
                    setDailyInsight(insight);
                    setBlueprintTarotName(card.name);
                    setBlueprintPersonalNum(personalDailyNumber);
                } catch (error) {
                    console.error('Daily engine error:', error);
                    if (!active) return;
                    const fallbackInsight = buildLifePathFallbackInsight(lifePath, focusArea, language);
                    setDailyInsight(fallbackInsight);
                    if (birthdate) {
                        try {
                            const personalDailyNumber = getDailyPersonalNumber(birthdate);
                            const card = getDailyTarotCard(birthdate, name || t('seeker'), todayKey);
                            setBlueprintTarotName(card.name);
                            setBlueprintPersonalNum(personalDailyNumber);
                            await saveDailyBlueprint(todayKey, {
                                birthdate,
                                language,
                                zodiacSign: getWesternSunSign(birthdate),
                                personalDailyNumber,
                                tarotCardId: card.id,
                                tarotCardName: card.name,
                                insight: {
                                    cosmicMessage: fallbackInsight.cosmicMessage,
                                    energyScore: fallbackInsight.energyScore,
                                    luckyHour: fallbackInsight.luckyHour,
                                    luckyColor: fallbackInsight.luckyColor,
                                },
                            });
                        } catch {
                            /* noop */
                        }
                    } else {
                        setBlueprintTarotName(null);
                        setBlueprintPersonalNum(null);
                    }
                } finally {
                    if (active) setLoadingInsight(false);
                }
            };

            runDailyEngine();

            return () => {
                active = false;
            };
        }, [lifePath, language, name, t, userProfile?.birthdate, userProfile?.focus, userProfile?.identity]),
    );

    React.useEffect(() => {
        if (!userProfile?.birthdate) {
            setLoadingGuide(false);
            return;
        }
        const fetchGuide = async () => {
            const todayKey = getTodayLocalDateKey();
            const cacheKey = `daily_action_guide_v4_${userProfile.birthdate}_${language}_${todayKey}`;
            try {
                const cached = await AsyncStorage.getItem(cacheKey);
                if (cached) {
                    setDailyGuide(parseDailyActionGuide(cached));
                    setLoadingGuide(false);
                    return;
                }
                const zodiacSign = getWesternSunSign(userProfile.birthdate);
                const personalDailyNumber = getDailyPersonalNumber(userProfile.birthdate);
                const personalDailyNumberMeaning = getNumMeaning(personalDailyNumber, t);
                const card = getDailyTarotCard(userProfile.birthdate, name || t('seeker'), todayKey);
                const pathContext = getDailyGuidancePathContext(
                    userProfile,
                    language as any,
                    userProfile?.identity || userProfile?.gender || useOnboardingStore.getState().gender
                );
                const fetchGuideCall = () => AIService.getDailyActionGuide({
                    birthdate: userProfile.birthdate,
                    zodiacSign,
                    dailyNumber: personalDailyNumber,
                    dailyNumberMeaning: personalDailyNumberMeaning,
                    tarotCardName: card.name,
                    language,
                    identity: userProfile?.identity || userProfile?.gender || useOnboardingStore.getState().gender,
                    pathContext,
                });
                let raw = await fetchGuideCall();
                let parsed = raw ? parseDailyActionGuide(raw) : null;
                if (!parsed) {
                    console.warn('[HomeScreen] First daily action guide parse failed, retrying once...');
                    try {
                        raw = await fetchGuideCall();
                        parsed = raw ? parseDailyActionGuide(raw) : null;
                    } catch {
                        parsed = null;
                    }
                }
                if (parsed && raw) {
                    setDailyGuide(parsed);
                    await AsyncStorage.setItem(cacheKey, raw);
                }
            } catch (error) {
                console.error('Daily guide fetch error:', error);
            } finally {
                setLoadingGuide(false);
            }
        };
        fetchGuide();
    }, [userProfile?.birthdate, language]);

    const dismissWalkthrough = () => {
        setWalkthroughStep(0);
        setShowWelcomeOrientation(false);
        AsyncStorage.setItem(WALKTHROUGH_KEY, 'true').catch(() => {});
    };
    const startWalkthrough = () => {
        setShowWelcomeOrientation(false);
        setWalkthroughStep(1);
    };
    const advanceWalkthrough = () => setWalkthroughStep((s) => (s < 4 ? s + 1 : s));

    const orientationFeatures = [
        {
            title: t('welcomeOrientationDailyTitle'),
            description: t('welcomeOrientationDailyDesc'),
            icon: Zap,
            color: Colors.primary,
            backgroundColor: 'rgba(212,175,55,0.14)',
        },
        {
            title: t('welcomeOrientationOracleTitle'),
            description: t('welcomeOrientationOracleDesc'),
            icon: MessageCircle,
            color: Colors.secondary,
            backgroundColor: 'rgba(155,89,182,0.14)',
        },
        {
            title: t('welcomeOrientationLoveTitle'),
            description: t('welcomeOrientationLoveDesc'),
            icon: Heart,
            color: '#34d399',
            backgroundColor: 'rgba(52,211,153,0.14)',
        },
        {
            title: t('welcomeOrientationForecastTitle'),
            description: t('welcomeOrientationForecastDesc'),
            icon: Compass,
            color: '#8ab4ff',
            backgroundColor: 'rgba(138,180,255,0.14)',
        },
    ];

    const today = new Date();
    const locale = localeForLanguage[language as keyof typeof localeForLanguage] || 'en-US';
    const formattedDate = today.toLocaleDateString(locale, {
        weekday: 'long',
        month: 'long',
        day: 'numeric'
    });

    const birthdateForTrinity = userProfile?.birthdate ?? '';
    const trinityZodiac = React.useMemo(() => {
        if (!birthdateForTrinity) return { glyph: '✦', sign: '—' };
        return zodiacGlyphForBirthdate(birthdateForTrinity);
    }, [birthdateForTrinity]);
    const trinityTarotName = React.useMemo(() => {
        if (blueprintTarotName) return blueprintTarotName;
        if (!birthdateForTrinity) return '—';
        return getDailyTarotCard(birthdateForTrinity, name).name;
    }, [birthdateForTrinity, blueprintTarotName, name]);

    const trinityPersonalDailyNumber = blueprintPersonalNum ?? getDailyPersonalNumber(birthdateForTrinity);

    const trinityTarotMeaning = dailyGuide?.todaysAction ?? t('guidanceAndClarity');
    const trinityAstroMeaning = getAstroMeaning(trinityZodiac.sign, t);
    const trinityNumMeaning = getNumMeaning(trinityPersonalDailyNumber, t);
    const dayTheme = `${trinityAstroMeaning.split(' & ')[0]} & ${trinityNumMeaning.split(' & ')[0]}`;

    return (
        <>
        <GradientBackground>
            <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
                <ScrollView
                    ref={scrollViewRef}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    delaysContentTouches={false}
                >

                    {/* ── Billing Issue Alert Banner ── */}
                    {hasBillingIssue && !billingBannerDismissed && (
                        <TouchableOpacity
                            style={[styles.billingBanner, isRTL && styles.billingBannerRtl]}
                            activeOpacity={0.88}
                            onPress={presentCustomerCenter}
                            accessibilityRole="button"
                            accessibilityLabel={t('billingIssueBannerText')}
                        >
                            <AlertTriangle color="#f59e0b" size={20} style={styles.billingBannerIcon} />
                            <Text style={[styles.billingBannerText, isRTL && styles.billingBannerTextRtl]}>
                                {t('billingIssueBannerText')}
                            </Text>
                            <TouchableOpacity
                                onPress={() => setBillingBannerDismissed(true)}
                                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                                style={styles.billingBannerClose}
                                accessibilityRole="button"
                                accessibilityLabel={t('close')}
                            >
                                <X color="rgba(254, 243, 199, 0.75)" size={18} />
                            </TouchableOpacity>
                        </TouchableOpacity>
                    )}

                    {/* ── Header: Greeting + Cosmic Identity Badge ── */}
                    <View style={styles.header}>
                        {(() => {
                            const hr = new Date().getHours();
                            const greeting = hr < 12 ? t('homeGreetingMorning') : hr < 18 ? t('homeGreetingAfternoon') : t('homeGreetingTonight');
                            return (
                                <MysticalText style={styles.welcomeText}>{greeting}</MysticalText>
                            );
                        })()}
                        <MysticalText variant="h1" style={styles.nameText}>{name || t('seeker')}</MysticalText>
                        <CosmicIdentityBadge
                            zodiacSign={trinityZodiac.sign}
                            dailyNumber={trinityPersonalDailyNumber}
                            tarotCardName={trinityTarotName}
                            isTarotRevealed={isTarotRevealed}
                        />
                        <MysticalText style={styles.dateText}>{formattedDate}</MysticalText>
                    </View>

                    {/* ── 30-Day Personal Path Card (at the very top, above Cosmic Blueprint) ── */}
                    <PathHomeCard onPress={openPathStep} />

                    <View onLayout={onGuideCardLayout} collapsable={false}>
                    {/* Daily Trinity — Tarot, Astrology, Numerology snapshot */}
                    <DailyTrinityCards
                        tarotCardName={trinityTarotName}
                        zodiacGlyph={trinityZodiac.glyph}
                        zodiacSign={trinityZodiac.sign}
                        personalDailyNumber={trinityPersonalDailyNumber}
                        tarotLabel={t('homeTrinityTarot')}
                        astrologyLabel={t('homeTrinityAstrology')}
                        numerologyLabel={t('homeTrinityNumerology')}
                        headerLabel={t('homeTrinityHeader')}
                        personalDayLabel={t('homePersonalDay')}
                        tapToRevealLabel={t('homeTapToReveal')}
                        tarotMeaning={trinityTarotMeaning}
                        astrologyMeaning={trinityAstroMeaning}
                        numerologyMeaning={trinityNumMeaning}
                        onTarotPress={() => setShowTarotModal(true)}
                        isTarotRevealed={isTarotRevealed}
                    />

                    {/* ── Oracle Banner (replaces GlassCard cosmic message) ── */}
                    {(() => {
                        const activePath = usePathStore.getState();
                        const onboarding = useOnboardingStore.getState();
                        const userGender = userProfile?.identity || userProfile?.gender || onboarding.gender || '';

                        let focusDisplayName = (t('branchLabel_default') as string) || 'your focus';
                        if (activePath.isStarted && !activePath.isCompleted && activePath.branch) {
                            const branchKey = `branchLabel_${activePath.branch}` as keyof typeof t;
                            focusDisplayName = (t(branchKey) as string) || activePath.branch;
                        } else if (userProfile?.focus) {
                            const fKey = `focus${userProfile.focus.charAt(0).toUpperCase() + userProfile.focus.slice(1)}` as keyof typeof t;
                            focusDisplayName = (t(fKey) as string) || userProfile.focus;
                        }

                        let focusPrefixTemplate = (t('guidanceFocusPrefix') as string) || 'Focused on {{focus}}';
                        if (language === 'Hebrew' || language === 'Arabic') {
                            const g = (userGender || '').toLowerCase().trim();
                            if (g === 'male') {
                                focusPrefixTemplate = (t('guidanceFocusPrefix_masc') as string) || focusPrefixTemplate;
                            } else if (g === 'female') {
                                focusPrefixTemplate = (t('guidanceFocusPrefix_fem') as string) || focusPrefixTemplate;
                            } else if (g === 'non_binary' || g === 'prefer_not_to_say' || g === 'neutral') {
                                focusPrefixTemplate = (t('guidanceFocusPrefix_neutral') as string) || focusPrefixTemplate;
                            }
                        }
                        const focusAttributionPrefix = focusPrefixTemplate.replace('{{focus}}', focusDisplayName);

                        return (
                            <OracleBanner
                                message={dailyInsight.cosmicMessage}
                                loading={loadingInsight}
                                zodiacSign={trinityZodiac.sign}
                                dailyNumber={trinityPersonalDailyNumber}
                                tarotCardName={trinityTarotName}
                                shareLabel={t('shareDailyMessageCta')}
                                shareTitle={t('cosmicMessage')}
                                loadingLabel={t('consultingStars')}
                                teaserLabels={{
                                    career: t('dailyActionGuideCareer'),
                                    love: t('dailyActionGuideRelationships'),
                                    growth: t('dailyActionGuideSelfGrowth'),
                                }}
                                deepDiveLabel={t('readFullGuidance')}
                                attributionPrefix={focusAttributionPrefix}
                                career={dailyGuide?.deepDiveCareer}
                                love={dailyGuide?.deepDiveLove}
                                growth={dailyGuide?.deepDiveSelf}
                                onDeepDive={() => setShowForecastSheet(true)}
                            />
                        );
                    })()}

                    {/* ── Stat Pills Row (energy, hour, colour, year) ── */}
                    <View style={[styles.section, { marginTop: 4 }]}>
                        <StatPillsRow
                            energyScore={dailyInsight.energyScore}
                            luckyHour={dailyInsight.luckyHour}
                            luckyColor={dailyInsight.luckyColor}
                            personalYear={personalYear}
                            loading={loadingInsight}
                            onEnergyPress={() => setShowEnergyExplainModal(true)}
                            labels={{
                                energy: t('energy').toUpperCase(),
                                peakHour: t('peakHour').toUpperCase(),
                                colour: t('luckyColor').toUpperCase(),
                                personalYear: t('personalYearShort').toUpperCase(),
                            }}
                        />
                    </View>

                    {/* ── Oracle + Vault CTAs (two pills side-by-side) ── */}
                    <View style={styles.ctaPillRow}>
                        <TouchableOpacity
                            style={styles.ctaPill}
                            onPress={() => navigation.navigate('Oracle', { lifePath, language })}
                            activeOpacity={0.78}
                        >
                            <MessageCircle color={Colors.secondary} size={15} strokeWidth={2} />
                            <Text style={[styles.ctaPillText, { color: Colors.secondary }]}>{t('ctaOracleAction')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.ctaPill}
                            onPress={() => navigation.navigate('Vault')}
                            activeOpacity={0.78}
                        >
                            <Users color="#34d399" size={15} strokeWidth={2} />
                            <Text style={[styles.ctaPillText, { color: '#34d399' }]}>{t('ctaVaultAction')}</Text>
                        </TouchableOpacity>
                    </View>
                    </View>

                    {/* Cosmic Toolkit Section */}
                    <View style={styles.section}>
                        <View style={styles.toolkitHeader}>
                            <MysticalText variant="subtitle" style={[styles.sectionTitle, { marginBottom: 0 }]}>
                                {t('energyToolsSectionTitle')}
                            </MysticalText>
                            <TouchableOpacity onPress={() => setShowToolkitInfo(true)} hitSlop={10} style={styles.infoBtn}>
                                <Info color={Colors.textSecondary} size={16} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.toolkitScroll}>
                            <TouchableOpacity style={styles.toolkitCard} onPress={() => (navigation as any).navigate('DateEnergy')}>
                                <View style={styles.toolkitIconBox}>
                                    <Calendar color={Colors.primary} size={24} />
                                </View>
                                <MysticalText style={styles.toolkitCardTitle}>{t('toolkitCardDatesTitle')}</MysticalText>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.toolkitCard} onPress={() => (navigation as any).navigate('PhoneNumberEnergy')}>
                                <View style={styles.toolkitIconBox}>
                                    <Phone color={Colors.primary} size={24} />
                                </View>
                                <MysticalText style={styles.toolkitCardTitle}>{t('toolkitCardPhoneTitle')}</MysticalText>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.toolkitCard} onPress={() => (navigation as any).navigate('NameEnergy')}>
                                <View style={styles.toolkitIconBox}>
                                    <Type color={Colors.primary} size={24} />
                                </View>
                                <MysticalText style={styles.toolkitCardTitle}>{t('toolkitCardNamesTitle')}</MysticalText>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.toolkitCard} onPress={() => (navigation as any).navigate('HomeEnergy')}>
                                <View style={styles.toolkitIconBox}>
                                    <Home color={Colors.primary} size={24} />
                                </View>
                                <MysticalText style={styles.toolkitCardTitle}>{t('toolkitCardHomeTitle')}</MysticalText>
                            </TouchableOpacity>
                        </ScrollView>
                    </View>

                    {/* View full analysis – show for anyone with stored reading; Pro opens analysis, non-Pro opens paywall */}
                    {hasStoredReading && (
                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={onAnalysisCardPress}
                            style={styles.viewAnalysisWrap}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <GlassCard style={styles.viewAnalysisCard}>
                                <View style={styles.oracleIconBox}>
                                    <BookOpen color={Colors.primary} size={24} />
                                </View>
                                <View style={styles.oracleTextContent}>
                                    <MysticalText variant="subtitle" style={styles.oracleTitle}>{t('viewFullAnalysis')}</MysticalText>
                                    <MysticalText variant="caption" style={styles.oracleSub}>
                                        {isPro ? t('viewFullAnalysisSub') : t('unlockFullAnalysis')}
                                    </MysticalText>
                                </View>
                                <ChevronRight color={Colors.textSecondary} size={20} />
                            </GlassCard>
                        </TouchableOpacity>
                    )}

                    {/* ── Core Numbers compact row ── */}
                    {hasStoredReading && (
                        <TouchableOpacity
                            style={styles.coreNumRow}
                            onPress={onAnalysisCardPress}
                            activeOpacity={0.78}
                        >
                            <Text style={styles.coreNumLabel}>{t('coreNumbersShort').toUpperCase()}</Text>
                            <View style={styles.coreNumPills}>
                                <View style={styles.coreNumPill}>
                                    <Text style={styles.coreNumKey}>LP</Text>
                                    <Text style={styles.coreNumVal}>{lifePath}</Text>
                                </View>
                                <View style={styles.coreNumDivider} />
                                <View style={styles.coreNumPill}>
                                    <Text style={styles.coreNumKey}>D</Text>
                                    <Text style={styles.coreNumVal}>{destiny}</Text>
                                </View>
                                <View style={styles.coreNumDivider} />
                                <View style={styles.coreNumPill}>
                                    <Text style={styles.coreNumKey}>SU</Text>
                                    <Text style={styles.coreNumVal}>{soulUrge}</Text>
                                </View>
                            </View>
                            <ChevronRight color="rgba(212,175,55,0.4)" size={16} />
                        </TouchableOpacity>
                    )}



                </ScrollView>
            </SafeAreaView>
        </GradientBackground>

        {/* ── Daily Forecast Bottom Sheet ── */}
        <DailyForecastSheet
            visible={showForecastSheet}
            onClose={() => setShowForecastSheet(false)}
            guide={dailyGuide ? {
                career: dailyGuide.deepDiveCareer,
                relationships: dailyGuide.deepDiveLove,
                action: dailyGuide.todaysAction,
                selfGrowth: dailyGuide.deepDiveSelf,
                cosmicMessage: dailyGuide.cosmicMessage,
            } : null}
            loading={loadingGuide}
            labels={{
                title: t('dailyActionGuide'),
                career: t('dailyActionGuideCareer'),
                relationships: t('dailyActionGuideRelationships'),
                action: t('dailyActionGuideAction'),
                selfGrowth: t('dailyActionGuideSelfGrowth'),
                cosmicMessage: t('dailyForecastSynthesis'),
                close: t('close'),
                loading: t('consultingStars'),
                subtitle: t('dailyForecastSubtitle'),
                footerHint: t('dailyForecastFooterHint'),
            }}
        />

        {/* ── Daily Tarot Reveal Modal ── */}
        <TarotRevealModal
            visible={showTarotModal}
            onClose={() => setShowTarotModal(false)}
            tarotCardName={trinityTarotName}
            isRevealed={isTarotRevealed}
            onReveal={() => {
                setIsTarotRevealed(true);
                AsyncStorage.setItem(`tarot_revealed_${todayDateKey}`, 'true').catch(() => {});
            }}
            zodiacSign={trinityZodiac.sign}
            personalDailyNumber={trinityPersonalDailyNumber}
            keyword={t('guidanceAndClarity')}
            interpretation={dailyGuide?.todaysAction ?? t('dailyTarotFallbackInterpretation')}
            connectionText={t('tarotModalConnection')
                .replace('{{zodiacSign}}', trinityZodiac.sign)
                .replace('{{personalDay}}', String(trinityPersonalDailyNumber))}
            labels={{
                title: t('tarotModalTitle'),
                subtitle: t('tarotModalSubtitle'),
                astrology: t('cosmicPreviewAstrologyLabel'),
                numerology: t('cosmicPreviewNumerologyLabel'),
                tarot: t('cosmicPreviewTarotLabel'),
                dayPrefix: t('dayPrefix'),
                backButton: t('backToTodaysGuidance'),
            }}
        />

        {/* ── Daily Energy Score Explanation Modal ── */}
        <ScoreExplanationModal
            visible={showEnergyExplainModal}
            onClose={() => setShowEnergyExplainModal(false)}
            title={t('scoreExplainTitleEnergy') || 'Daily Energy Score'}
            score={energyBreakdown.score}
            tierLabel={energyBreakdown.tierLabel}
            formula={`${t('scoreExplainLifePath')} ${energyBreakdown.lifePath} × ${t('scoreExplainPersonalDay')} ${energyBreakdown.personalDailyNumber}`}
            items={[
                {
                    label: t('scoreExplainLifePath'),
                    value: energyBreakdown.lifePath,
                    note: t('scoreExplainFormula') || 'Core Frequency',
                },
                {
                    label: t('scoreExplainPersonalDay'),
                    value: energyBreakdown.personalDailyNumber,
                    note: t('scoreTierBalanced'),
                },
                {
                    label: t('scoreExplainUniversalDay'),
                    value: energyBreakdown.universalDay,
                },
            ]}
            explanation={energyBreakdown.explanation}
        />

        {/* ── Welcome Orientation Popup ── */}
        <Modal
            visible={showWelcomeOrientation}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={dismissWalkthrough}
        >
            <View style={[styles.wtBackdrop, styles.orientationBackdrop]}>
                <View style={styles.orientationCard}>
                    <MysticalText variant="h2" style={styles.orientationTitle}>
                        {t('welcomeOrientationTitle')}
                    </MysticalText>
                    <MysticalText style={styles.orientationSubtitle}>
                        {t('welcomeOrientationSubtitle')}
                    </MysticalText>

                    <View style={styles.orientationFeatureList}>
                        {orientationFeatures.map((feature) => {
                            const Icon = feature.icon;
                            return (
                                <View key={feature.title} style={styles.orientationFeatureRow}>
                                    <View style={[styles.orientationFeatureIcon, { backgroundColor: feature.backgroundColor }]}>
                                        <Icon color={feature.color} size={19} strokeWidth={2.2} />
                                    </View>
                                    <View style={styles.orientationFeatureText}>
                                        <MysticalText style={styles.orientationFeatureTitle}>{feature.title}</MysticalText>
                                        <MysticalText style={styles.orientationFeatureDescription}>{feature.description}</MysticalText>
                                    </View>
                                </View>
                            );
                        })}
                    </View>

                    <Pressable style={styles.orientationPrimaryBtn} onPress={startWalkthrough} hitSlop={8}>
                        <MysticalText style={styles.orientationPrimaryText}>{t('welcomeOrientationPrimary')}</MysticalText>
                    </Pressable>
                    <Pressable style={styles.orientationSecondaryBtn} onPress={dismissWalkthrough} hitSlop={8}>
                        <MysticalText style={styles.orientationSecondaryText}>{t('welcomeOrientationSecondary')}</MysticalText>
                    </Pressable>
                </View>
            </View>
        </Modal>

        {/* ── Welcome Orientation Guided Tour ── */}
        <Modal
            visible={walkthroughStep > 0}
            transparent
            animationType="fade"
            statusBarTranslucent
        >
            <View style={[styles.wtBackdrop, walkthroughStep === 1 && styles.wtBackdropLight]}>
                {/* Skip */}
                <Pressable
                    style={[styles.wtSkipBtn, { top: insets.top + 14 }]}
                    onPress={dismissWalkthrough}
                    hitSlop={14}
                >
                    <MysticalText style={styles.wtSkipText}>{t('walkthroughSkip')}</MysticalText>
                </Pressable>

                {/* Step 1 — Daily Action Guide (scroll + lighter veil so card reads clearly) */}
                {walkthroughStep === 1 && (
                    <View style={[styles.wtStep1TopWrap, { paddingTop: insets.top + 52 }]}>
                        <View style={styles.wtCard}>
                            <View style={styles.wtDots}>
                                <View style={[styles.wtDot, styles.wtDotActive]} />
                                <View style={styles.wtDot} />
                                <View style={styles.wtDot} />
                                <View style={styles.wtDot} />
                            </View>
                            <View style={[styles.wtIconCircle, { backgroundColor: 'rgba(155,89,182,0.18)' }]}>
                                <Zap color={Colors.secondary} size={26} />
                            </View>
                            <MysticalText variant="h2" style={styles.wtTitle}>{t('tourDailyTitle')}</MysticalText>
                            <MysticalText style={styles.wtBody}>
                                {t('tourDailyBody')}
                            </MysticalText>
                            <View style={styles.wtBtnRow}>
                                <Pressable style={styles.wtNextBtn} onPress={advanceWalkthrough} hitSlop={8}>
                                    <MysticalText style={styles.wtNextText}>{t('walkthroughNext')}</MysticalText>
                                </Pressable>
                            </View>
                        </View>
                        <View style={styles.wtArrowDown} />
                    </View>
                )}

                {/* Step 2 — Oracle tab */}
                {walkthroughStep === 2 && (
                    <>
                        <Animated.View
                            style={[
                                styles.wtOraclePulse,
                                {
                                    left: SCREEN_W * 0.3 - 28,
                                    bottom: insets.bottom + 4,
                                    transform: [{ scale: pulseAnim }],
                                },
                            ]}
                        />
                        <View style={[styles.wtStep2Wrapper, { bottom: insets.bottom + 84 }]}>
                            <View style={styles.wtCard}>
                                <View style={styles.wtDots}>
                                    <View style={styles.wtDot} />
                                    <View style={[styles.wtDot, styles.wtDotActive]} />
                                    <View style={styles.wtDot} />
                                    <View style={styles.wtDot} />
                                </View>
                                <View style={[styles.wtIconCircle, { backgroundColor: 'rgba(155,89,182,0.15)' }]}>
                                    <MessageCircle color="#9b59b6" size={26} />
                                </View>
                                <MysticalText variant="h2" style={styles.wtTitle}>{t('tourOracleTitle')}</MysticalText>
                                <MysticalText style={styles.wtBody}>
                                    {t('tourOracleBody')}
                                </MysticalText>
                                <View style={styles.wtBtnRow}>
                                    <Pressable style={styles.wtNextBtn} onPress={advanceWalkthrough} hitSlop={8}>
                                        <MysticalText style={styles.wtNextText}>{t('walkthroughNext')}</MysticalText>
                                    </Pressable>
                                </View>
                            </View>
                            <View style={styles.wtArrowDown} />
                        </View>
                    </>
                )}

                {/* Step 3 — Love tab */}
                {walkthroughStep === 3 && (
                    <>
                        <Animated.View
                            style={[
                                styles.wtVaultPulse,
                                {
                                    left: SCREEN_W * 0.5 - 28,
                                    bottom: insets.bottom + 4,
                                    transform: [{ scale: pulseAnim }],
                                },
                            ]}
                        />
                        <View style={[styles.wtStep2Wrapper, { bottom: insets.bottom + 84 }]}>
                            <View style={styles.wtCard}>
                                <View style={styles.wtDots}>
                                    <View style={styles.wtDot} />
                                    <View style={styles.wtDot} />
                                    <View style={[styles.wtDot, styles.wtDotActive]} />
                                    <View style={styles.wtDot} />
                                </View>
                                <View style={[styles.wtIconCircle, { backgroundColor: 'rgba(52,211,153,0.15)' }]}>
                                    <Heart color="#34d399" size={26} />
                                </View>
                                <MysticalText variant="h2" style={styles.wtTitle}>{t('tourLoveTitle')}</MysticalText>
                                <MysticalText style={styles.wtBody}>
                                    {t('tourLoveBody')}
                                </MysticalText>
                                <View style={styles.wtBtnRow}>
                                    <Pressable style={styles.wtNextBtn} onPress={advanceWalkthrough} hitSlop={8}>
                                        <MysticalText style={styles.wtNextText}>{t('walkthroughNext')}</MysticalText>
                                    </Pressable>
                                </View>
                            </View>
                            <View style={styles.wtArrowDown} />
                        </View>
                    </>
                )}

                {/* Step 4 — Forecast tab */}
                {walkthroughStep === 4 && (
                    <>
                        <Animated.View
                            style={[
                                styles.wtForecastPulse,
                                {
                                    left: SCREEN_W * 0.7 - 28,
                                    bottom: insets.bottom + 4,
                                    transform: [{ scale: pulseAnim }],
                                },
                            ]}
                        />
                        <View style={[styles.wtStep2Wrapper, { bottom: insets.bottom + 84 }]}>
                            <View style={styles.wtCard}>
                                <View style={styles.wtDots}>
                                    <View style={styles.wtDot} />
                                    <View style={styles.wtDot} />
                                    <View style={styles.wtDot} />
                                    <View style={[styles.wtDot, styles.wtDotActive]} />
                                </View>
                                <View style={[styles.wtIconCircle, { backgroundColor: 'rgba(138,180,255,0.15)' }]}>
                                    <Compass color="#8ab4ff" size={26} />
                                </View>
                                <MysticalText variant="h2" style={styles.wtTitle}>{t('tourForecastTitle')}</MysticalText>
                                <MysticalText style={styles.wtBody}>
                                    {t('tourForecastBody')}
                                </MysticalText>
                                <Pressable style={styles.wtDoneBtn} onPress={dismissWalkthrough} hitSlop={8}>
                                    <MysticalText style={styles.wtNextText}>{t('walkthroughDone')}</MysticalText>
                                </Pressable>
                            </View>
                            <View style={styles.wtArrowDown} />
                        </View>
                    </>
                )}
            </View>
        </Modal>

        {/* ── Toolkit Info Modal ── */}
        <Modal
            visible={showToolkitInfo}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={() => setShowToolkitInfo(false)}
        >
            <View style={[styles.wtBackdrop, { justifyContent: 'center', paddingHorizontal: 24 }]}>
                <View style={styles.wtCard}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <MysticalText variant="h2" style={styles.wtTitle}>
                            {t('energyToolsSectionTitle')}
                        </MysticalText>
                        <TouchableOpacity onPress={() => setShowToolkitInfo(false)} hitSlop={10}>
                            <X color={Colors.textSecondary} size={24} />
                        </TouchableOpacity>
                    </View>
                    <MysticalText style={styles.wtBody}>
                        {t('toolkitExplanation')}
                    </MysticalText>
                    <Pressable style={[styles.wtDoneBtn, { marginTop: 16 }]} onPress={() => setShowToolkitInfo(false)}>
                        <MysticalText style={styles.wtNextText}>{t('continue')}</MysticalText>
                    </Pressable>
                </View>
            </View>
        </Modal>
        </>
    );
};

const NumberCard = ({ value, label, sub, color }: any) => (
    <GlassCard style={styles.numberCard}>
        <MysticalText style={[styles.numberCardValue, { color, lineHeight: 40 }]}>{value}</MysticalText>
        <MysticalText variant="caption" style={styles.numberCardLabel}>{label}</MysticalText>
        <MysticalText style={styles.numberCardSub}>{sub}</MysticalText>
    </GlassCard>
);

const styles = StyleSheet.create({
    safe: { flex: 1 },
    scrollContent: { padding: 20 },
    header: {
        marginTop: 10,
        marginBottom: 25,
    },
    welcomeText: {
        fontSize: 16,
        opacity: 0.7,
    },
    nameText: {
        fontSize: 32,
        fontWeight: '700',
        color: Colors.primary,
        marginVertical: 4,
    },
    dateText: {
        fontSize: 14,
        color: Colors.textSecondary,
    },
    // trinity styles moved to DailyTrinityCards.tsx
    cosmicCard: {
        padding: 20,
        marginBottom: 30,
        borderLeftWidth: 4,
        borderLeftColor: Colors.primary,
    },
    cosmicHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    cosmicHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    shareIconBtn: {
        padding: 4,
    },
    cosmicTitle: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.primary,
        letterSpacing: 1,
        textTransform: 'uppercase',
    },
    cosmicContent: {
        fontSize: 16,
        lineHeight: 24,
        fontStyle: 'italic',
        opacity: 0.9,
    },
    cosmicSkeletonWrap: {
        gap: 10,
        paddingVertical: 6,
        minHeight: 72,
    },
    cosmicSkeletonLine: {
        height: 12,
        borderRadius: 6,
        backgroundColor: 'rgba(255,255,255,0.12)',
    },
    oracleLoadingWrap: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingVertical: 8,
    },
    oracleLoadingText: {
        fontSize: 15,
        color: Colors.textSecondary,
        textAlign: 'center',
        letterSpacing: 0.2,
    },
    // Daily Action Guide — redesigned
    guideCardOuter: {
        position: 'relative',
        marginBottom: 24,
        borderRadius: 20,
    },
    guideCard: {
        backgroundColor: 'rgba(155,89,182,0.05)',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(155,89,182,0.22)',
        overflow: 'hidden',
        paddingTop: 12,
    },
    guideCardHighlight: {
        borderColor: Colors.secondary,
        borderWidth: 2,
    },
    guideCardGlowRing: {
        borderRadius: 20,
        borderWidth: 3,
        borderColor: Colors.secondary,
    },
    guideActionBlock: {
        marginHorizontal: 12,
        marginTop: 10,
        marginBottom: 12,
        paddingHorizontal: 16,
        paddingVertical: 16,
        backgroundColor: 'rgba(212,175,55,0.12)',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.32)',
        borderLeftWidth: 4,
        borderLeftColor: Colors.primary,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.16,
        shadowRadius: 12,
        elevation: 4,
    },
    guideActionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 8,
    },
    guideActionLabel: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 1.6,
        textTransform: 'uppercase',
        color: Colors.primary,
    },
    guideActionText: {
        fontSize: 15,
        lineHeight: 24,
        fontWeight: '700',
        color: Colors.text,
    },
    guideFooterHint: {
        fontSize: 12,
        lineHeight: 17,
        color: Colors.textSecondary,
        textAlign: 'center',
        paddingHorizontal: 20,
        paddingTop: 4,
        paddingBottom: 16,
        opacity: 0.75,
    },
    // Teaser (free users)
    guideTeaserContent: {
        opacity: 0.45,
    },
    guideTeaserGradient: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 110,
    },
    guideTeaserCta: {
        position: 'absolute',
        bottom: 24,
        left: 0,
        right: 0,
        alignItems: 'center',
        gap: 8,
    },
    guideTeaserText: {
        color: Colors.primary,
        fontWeight: '700',
        fontSize: 15,
        textAlign: 'center',
    },
    viewAnalysisWrap: {
        marginBottom: 20,
    },
    viewAnalysisCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        gap: 15,
        borderLeftWidth: 4,
        borderLeftColor: Colors.primary,
    },
    section: { marginBottom: 25 },
    sectionTitle: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.textSecondary,
        letterSpacing: 2,
        marginBottom: 15,
        textTransform: 'uppercase',
    },
    toolkitScroll: {
        gap: 16,
        paddingRight: 20,
    },
    toolkitHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 15,
        paddingRight: 5,
    },
    infoBtn: {
        padding: 4,
    },
    toolkitCard: {
        width: 140,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        padding: 16,
        alignItems: 'center',
        gap: 12,
    },
    toolkitIconBox: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: 'rgba(212, 175, 55, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    toolkitCardTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.text,
        textAlign: 'center',
    },
    numbersGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    numberCard: {
        width: '31%',
        paddingVertical: 15,
        paddingHorizontal: 10,
        alignItems: 'center',
    },
    numberCardValue: {
        fontSize: 32,
        fontWeight: '700',
        marginBottom: 5,
    },
    numberCardLabel: {
        fontWeight: '700',
        textAlign: 'center',
        fontSize: 10,
        marginBottom: 2,
    },
    numberCardSub: {
        fontSize: 8,
        lineHeight: 11,
        color: Colors.textSecondary,
        textAlign: 'center',
    },
    dailyStatsCard: {
        padding: 20,
    },
    dailyStatsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
    },
    energyBlock: {
        alignItems: 'center',
    },
    energyRing: {
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 4,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 6,
        overflow: 'visible',
    },
    energyScoreText: {
        fontSize: 28,
        fontWeight: '700',
        lineHeight: 32,
    },
    energyLabel: {
        color: Colors.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    luckyBlock: {
        flex: 1,
        minWidth: 100,
        gap: 10,
    },
    luckyCard: {
        padding: 12,
        paddingVertical: 10,
        minHeight: 56,
    },
    luckyLabel: {
        color: Colors.textSecondary,
        marginBottom: 4,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    luckyValue: {
        fontWeight: '600',
        color: Colors.text,
    },
    // CTA banners
    ctaBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.07)',
        paddingVertical: 12,
        paddingHorizontal: 14,
        marginBottom: 16,
    },
    ctaBannerLast: {
        marginBottom: 8,
    },
    /** CTAs nested inside Daily Action Guide card */
    ctaInGuide: {
        marginHorizontal: 12,
        marginBottom: 10,
    },
    ctaInGuideLast: {
        marginBottom: 14,
    },
    ctaIconCircle: {
        width: 38,
        height: 38,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    ctaBody: {
        flex: 1,
        gap: 2,
    },
    ctaQuestion: {
        fontSize: 12,
        color: Colors.textSecondary,
        lineHeight: 16,
    },
    ctaAction: {
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 0.2,
    },
    oracleIconBox: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(212, 175, 55, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    oracleTextContent: {
        flex: 1,
    },
    oracleTitle: {
        fontSize: 16,
        fontWeight: '700',
    },
    oracleSub: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    // ── Walkthrough overlay ───────────────────────────────────────────────
    wtBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(5,0,20,0.88)',
    },
    wtBackdropLight: {
        backgroundColor: 'rgba(5,0,20,0.55)',
    },
    orientationBackdrop: {
        justifyContent: 'center',
        paddingHorizontal: 22,
    },
    orientationCard: {
        width: '100%',
        backgroundColor: '#0f0820',
        borderRadius: 22,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.28)',
        paddingHorizontal: 22,
        paddingTop: 24,
        paddingBottom: 18,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.5,
        shadowRadius: 24,
        elevation: 14,
    },
    orientationTitle: {
        fontSize: 22,
        lineHeight: 29,
        fontWeight: '800',
        color: Colors.primary,
        marginBottom: 8,
    },
    orientationSubtitle: {
        fontSize: 14,
        lineHeight: 22,
        color: 'rgba(255,255,255,0.74)',
        marginBottom: 18,
    },
    orientationFeatureList: {
        gap: 14,
        marginBottom: 22,
    },
    orientationFeatureRow: {
        flexDirection: 'row',
        gap: 12,
        alignItems: 'flex-start',
    },
    orientationFeatureIcon: {
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    orientationFeatureText: {
        flex: 1,
        paddingTop: 1,
    },
    orientationFeatureTitle: {
        fontSize: 15,
        lineHeight: 20,
        fontWeight: '800',
        color: Colors.text,
        marginBottom: 2,
    },
    orientationFeatureDescription: {
        fontSize: 13,
        lineHeight: 19,
        color: 'rgba(255,255,255,0.64)',
    },
    orientationPrimaryBtn: {
        backgroundColor: 'rgba(212,175,55,0.15)',
        borderRadius: 14,
        paddingVertical: 14,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.38)',
    },
    orientationPrimaryText: {
        fontSize: 15,
        lineHeight: 20,
        fontWeight: '800',
        color: Colors.primary,
    },
    orientationSecondaryBtn: {
        paddingVertical: 14,
        alignItems: 'center',
    },
    orientationSecondaryText: {
        fontSize: 14,
        lineHeight: 19,
        fontWeight: '600',
        color: 'rgba(255,255,255,0.56)',
    },
    wtSkipBtn: {
        position: 'absolute',
        right: 20,
        zIndex: 10,
    },
    wtSkipText: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.4)',
        fontWeight: '500',
    },
    wtStep1TopWrap: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 24,
        alignItems: 'center',
        zIndex: 2,
    },
    wtStep2Wrapper: {
        position: 'absolute',
        left: 24,
        right: 24,
        alignItems: 'center',
    },
    wtCard: {
        width: '100%',
        backgroundColor: '#0f0820',
        borderRadius: 22,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.3)',
        padding: 24,
        gap: 14,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
        elevation: 12,
    },
    wtDots: {
        flexDirection: 'row',
        gap: 6,
    },
    wtDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    wtDotActive: {
        width: 18,
        backgroundColor: '#d4af37',
    },
    wtIconCircle: {
        width: 58,
        height: 58,
        borderRadius: 29,
        alignItems: 'center',
        justifyContent: 'center',
    },
    wtTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: Colors.primary,
    },
    wtBody: {
        fontSize: 14,
        lineHeight: 22,
        color: 'rgba(255,255,255,0.72)',
    },
    wtBtnRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginTop: 2,
    },
    wtNextBtn: {
        backgroundColor: 'rgba(212,175,55,0.12)',
        borderRadius: 12,
        paddingVertical: 11,
        paddingHorizontal: 22,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.3)',
    },
    wtDoneBtn: {
        backgroundColor: 'rgba(212,175,55,0.12)',
        borderRadius: 12,
        paddingVertical: 11,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.3)',
        alignItems: 'center',
        marginTop: 2,
    },
    wtNextText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#d4af37',
    },
    wtArrowDown: {
        width: 0,
        height: 0,
        borderLeftWidth: 12,
        borderRightWidth: 12,
        borderTopWidth: 16,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderTopColor: '#0f0820',
        alignSelf: 'center',
        marginTop: -1,
    },
    wtOraclePulse: {
        position: 'absolute',
        width: 56,
        height: 56,
        borderRadius: 28,
        borderWidth: 2.5,
        borderColor: '#9b59b6',
        backgroundColor: 'rgba(155,89,182,0.15)',
    },
    wtVaultPulse: {
        position: 'absolute',
        width: 56,
        height: 56,
        borderRadius: 28,
        borderWidth: 2.5,
        borderColor: '#34d399',
        backgroundColor: 'rgba(52,211,153,0.12)',
    },
    wtForecastPulse: {
        position: 'absolute',
        width: 56,
        height: 56,
        borderRadius: 28,
        borderWidth: 2.5,
        borderColor: '#8ab4ff',
        backgroundColor: 'rgba(138,180,255,0.12)',
    },

    // ── Two-pill CTA row ──
    ctaPillRow: {
        flexDirection: 'row',
        gap: 10,
        marginHorizontal: 16,
        marginBottom: 16,
        marginTop: 4,
    },
    ctaPill: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
        paddingVertical: 11,
        paddingHorizontal: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        backgroundColor: 'rgba(255,255,255,0.05)',
    },
    ctaPillText: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.2,
    },

    // ── Core Numbers compact row ──
    coreNumRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginHorizontal: 16,
        marginBottom: 20,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.18)',
        backgroundColor: 'rgba(212,175,55,0.04)',
    },
    coreNumLabel: {
        fontSize: 8,
        fontWeight: '900',
        letterSpacing: 1.8,
        color: 'rgba(212,175,55,0.45)',
    },
    coreNumPills: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    coreNumPill: {
        alignItems: 'center',
        gap: 2,
    },
    coreNumKey: {
        fontSize: 8,
        fontWeight: '700',
        color: 'rgba(255,255,255,0.3)',
        letterSpacing: 0.5,
    },
    coreNumVal: {
        fontSize: 15,
        fontWeight: '800',
        color: 'rgba(240,235,255,0.88)',
    },
    coreNumDivider: {
        width: 1,
        height: 22,
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    billingBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(245, 158, 11, 0.12)',
        borderColor: 'rgba(245, 158, 11, 0.45)',
        borderWidth: 1,
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 14,
        marginBottom: 16,
        gap: 10,
    },
    billingBannerRtl: {
        flexDirection: 'row-reverse',
    },
    billingBannerIcon: {
        flexShrink: 0,
    },
    billingBannerText: {
        flex: 1,
        color: '#fef3c7',
        fontSize: 13,
        lineHeight: 18,
        fontWeight: '600',
    },
    billingBannerTextRtl: {
        textAlign: 'right',
        writingDirection: 'rtl',
    },
    billingBannerClose: {
        padding: 2,
        flexShrink: 0,
    },
});
