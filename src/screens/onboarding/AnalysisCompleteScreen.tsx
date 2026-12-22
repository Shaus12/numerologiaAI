import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    StyleSheet,
    View,
    ScrollView,
    TouchableOpacity,
    BackHandler,
    Share as RNShare,
    Animated,
    Dimensions,
    Platform,
    Text,
    UIManager,
    LayoutAnimation,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { GradientBackground } from '../../components/shared/GradientBackground';
import { MysticalText } from '../../components/ui/MysticalText';
import { Button } from '../../components/ui/Button';
import { Colors } from '../../constants/Colors';
import { Sparkles, Share2, ChevronDown, ChevronLeft, Unlock } from 'lucide-react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useRevenueCat } from '../../context/RevenueCatContext';
import { useSettings } from '../../context/SettingsContext';
import { usePostHog } from 'posthog-react-native';
import { useUser } from '../../context/UserContext';
import { heroTarotMajorArcana, zodiacGlyphForBirthdate } from '../../utils/cosmicHeroBadges';
import { TarotMajorArcanaMiniArt } from '../../components/analysis/TarotMajorArcanaMiniArt';
import { TarotCardBackArt } from '../../components/analysis/TarotCardBackArt';
import { usePathStore } from '../../../store/pathStore';
import { getPathStep } from '../../data/pathSkeletons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    scheduleStep1SkippedEveningNotification,
    isNotificationPermissionDetermined,
} from '../../utils/notifications';

const NOTIFICATION_FIRST_HOME_PROMPT_KEY = 'notification_first_home_prompt_v1';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

const TEASER_PARAS = 2;
const TEASER_HEIGHT = 200;
const CONFETTI_COUNT = 18;
const { width: SCREEN_W } = Dimensions.get('window');
/** Tarot mini-card size; fits third trinity column. */
const TAROT_FLIP_W = 76;
const TAROT_FLIP_H = 90;
const TAROT_ART = 52;

type Props = NativeStackScreenProps<RootStackParamList, 'AnalysisComplete'>;
type AccordionId = 'stars' | 'vibration' | 'cards';

type CosmicSections = { astrology: string; numerology: string; tarot: string };

function splitCosmicReading(
    fullReading: string,
    routeParams: RootStackParamList['AnalysisComplete'],
): CosmicSections {
    const pack =
        routeParams.cosmicTeasers ??
        (routeParams.astrologyTeaser?.trim() &&
        routeParams.numerologyTeaser?.trim() &&
        routeParams.tarotTeaser?.trim()
            ? {
                  astrologyTeaser: routeParams.astrologyTeaser,
                  numerologyTeaser: routeParams.numerologyTeaser,
                  tarotTeaser: routeParams.tarotTeaser,
              }
            : null);
    if (
        pack?.astrologyTeaser?.trim() &&
        pack?.numerologyTeaser?.trim() &&
        pack?.tarotTeaser?.trim()
    ) {
        return {
            astrology: pack.astrologyTeaser.trim(),
            numerology: pack.numerologyTeaser.trim(),
            tarot: pack.tarotTeaser.trim(),
        };
    }
    const paras = fullReading
        .split(/\n\n+/)
        .map((p) => p.trim())
        .filter(Boolean);
    return {
        astrology: paras[0] ?? '',
        numerology: paras[1] ?? '',
        tarot: (paras.slice(2).join('\n\n').trim() || paras[2]) ?? '',
    };
}

function lifePathToNumber(lp: number | string): number {
    const n = typeof lp === 'number' ? lp : parseInt(String(lp).replace(/\D/g, ''), 10);
    return Number.isFinite(n) && n > 0 ? n : 1;
}

function SuccessConfettiBurst() {
    const progress = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.timing(progress, {
            toValue: 1,
            duration: 2200,
            useNativeDriver: true,
        }).start();
    }, [progress]);

    const bits = useMemo(
        () =>
            Array.from({ length: CONFETTI_COUNT }, (_, i) => ({
                key: i,
                left: (SCREEN_W * (0.08 + (i * 37) % 92)) / 100,
                delay: i * 40,
                hue: i % 3 === 0 ? '#e8c547' : i % 3 === 1 ? '#c9a227' : '#f4e4a8',
            })),
        [],
    );

    return (
        <View style={styles.confettiLayer} pointerEvents="none">
            {bits.map(({ key, left, hue }) => {
                const translateY = progress.interpolate({
                    inputRange: [0, 0.15, 1],
                    outputRange: [-24, 40, 220 + (key % 5) * 28],
                });
                const opacity = progress.interpolate({
                    inputRange: [0, 0.2, 0.75, 1],
                    outputRange: [0, 1, 0.85, 0],
                });
                const rotate = progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', `${(key % 2 === 0 ? 1 : -1) * 540}deg`],
                });
                return (
                    <Animated.View
                        key={key}
                        style={[
                            styles.confettiBit,
                            { left, backgroundColor: hue },
                            { opacity, transform: [{ translateY }, { rotate }] },
                        ]}
                    />
                );
            })}
        </View>
    );
}

function TrinityCell({
    label,
    main,
    sub,
    accent,
}: {
    label: string;
    main: string;
    sub?: string;
    accent?: boolean;
}) {
    return (
        <LinearGradient
            colors={
                accent
                    ? ['rgba(212,175,55,0.18)', 'rgba(20,14,40,0.92)']
                    : ['rgba(255,255,255,0.08)', 'rgba(12,8,22,0.95)']
            }
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.trinityCell}
        >
            <MysticalText style={styles.trinityLabel}>{label}</MysticalText>
            <Text style={styles.trinityMain} numberOfLines={sub ? 2 : 3} adjustsFontSizeToFit minimumFontScale={0.65}>
                {main}
            </Text>
            {sub ? (
                <MysticalText style={styles.trinitySub} numberOfLines={2}>
                    {sub}
                </MysticalText>
            ) : null}
        </LinearGradient>
    );
}

function TrinityTarotColumn({ label, cardName }: { label: string; cardName: string }) {
    const flip = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const id = setTimeout(() => {
            Animated.timing(flip, {
                toValue: 1,
                duration: 780,
                useNativeDriver: true,
            }).start();
        }, 400);
        return () => clearTimeout(id);
    }, [flip]);

    const spin = flip.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '180deg'],
    });

    return (
        <LinearGradient
            colors={['rgba(255,255,255,0.08)', 'rgba(12,8,22,0.95)']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[styles.trinityCell, styles.trinityCellTarot]}
        >
            <MysticalText style={styles.trinityLabel}>{label}</MysticalText>
            <View style={styles.tarotShadowWrap}>
                <Animated.View
                    style={[
                        styles.tarotFlipStage,
                        {
                            transform: [{ perspective: 1200 }, { rotateY: spin }],
                        },
                    ]}
                >
                    <View style={[styles.tarotFace, styles.tarotFaceBack]}>
                        <LinearGradient
                            colors={['#1a0f2a', '#0d0818', '#080412']}
                            start={{ x: 0.2, y: 0 }}
                            end={{ x: 0.8, y: 1 }}
                            style={StyleSheet.absoluteFill}
                        />
                        <TarotCardBackArt width={TAROT_FLIP_W - 2} height={TAROT_FLIP_H - 2} />
                    </View>
                    <View style={[styles.tarotFace, styles.tarotFaceFront]}>
                        <LinearGradient
                            colors={['rgba(35,28,58,0.98)', 'rgba(16,10,28,0.99)']}
                            style={StyleSheet.absoluteFill}
                        />
                        <View style={styles.tarotFaceArtWrap}>
                            <TarotMajorArcanaMiniArt cardName={cardName} size={TAROT_ART} />
                        </View>
                    </View>
                </Animated.View>
            </View>
            <MysticalText style={styles.tarotCardName} numberOfLines={3}>
                {cardName}
            </MysticalText>
        </LinearGradient>
    );
}

function AccordionCard({
    title,
    body,
    expanded,
    onPress,
    fallback,
}: {
    title: string;
    body: string;
    expanded: boolean;
    onPress: () => void;
    fallback: string;
}) {
    const text = body.trim() || fallback;
    return (
        <TouchableOpacity
            style={[styles.accCard, expanded && styles.accCardExpanded]}
            onPress={onPress}
            activeOpacity={0.88}
        >
            <View style={styles.accRow}>
                <MysticalText style={styles.accTitle}>{title}</MysticalText>
                <Animated.View style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}>
                    <ChevronDown color={Colors.primary} size={22} strokeWidth={2.2} />
                </Animated.View>
            </View>
            {expanded ? <MysticalText style={styles.accBody}>{text}</MysticalText> : null}
        </TouchableOpacity>
    );
}

export const AnalysisCompleteScreen: React.FC<Props> = ({ route, navigation }) => {
    const { t, isRTL, language } = useSettings();
    const posthog = usePostHog();
    const { isPro } = useRevenueCat();
    const insets = useSafeAreaInsets();
    const { userProfile } = useUser();
    const results = route.params || {};

    const [expandedId, setExpandedId] = useState<AccordionId | null>('stars');

    const fullReading = results.reading || t('analysisCompleteFallbackReading');
    const sections = useMemo(() => splitCosmicReading(fullReading, results), [fullReading, results]);
    const coreVibrationBody = useMemo(() => {
        const lines = [
            `${t('destiny')}: ${results.destiny ?? '—'}`,
            `${t('soulUrge')}: ${results.soulUrge ?? '—'}`,
            `${t('personality')}: ${results.personality ?? '—'}`,
            `${t('personalYear')}: ${results.personalYear ?? '—'}`,
        ].join('\n');
        const n = sections.numerology.trim();
        return n ? `${lines}\n\n${n}` : lines;
    }, [t, results.destiny, results.soulUrge, results.personality, results.personalYear, sections.numerology]);
    const paragraphs = fullReading.split('\n\n').map((p: string) => p.trim()).filter(Boolean);
    const teaserParas = paragraphs.slice(0, TEASER_PARAS);

    const birthdate = results.birthdate || userProfile?.birthdate || new Date().toISOString();
    const { sign: sunSign, glyph } = useMemo(() => zodiacGlyphForBirthdate(birthdate), [birthdate]);
    const tarotCard = useMemo(
        () => heroTarotMajorArcana(birthdate, lifePathToNumber(results.lifePath ?? 1)),
        [birthdate, results.lifePath],
    );
    const lpDisplay = String(results.lifePath ?? '—');

    const fadeAnim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.timing(fadeAnim, { toValue: 1, duration: 520, useNativeDriver: true }).start();
    }, [fadeAnim]);

    const tabParams = useMemo(
        () => (route.params ?? {}) as RootStackParamList['MainTabs'],
        [route.params],
    );

    const storeBranch = usePathStore((s) => s.branch);
    const branch = storeBranch || 'growth';
    const step1 = useMemo(() => getPathStep(branch, 1), [branch]);

    const handleStartStep1 = useCallback(() => {
        if (posthog) posthog.capture('onboarding_completed');
        navigation.navigate('PathStep', {
            day: 1,
            fromOnboarding: true,
            mainParams: tabParams,
        });
    }, [navigation, posthog, tabParams]);

    const handleDoItLater = useCallback(async () => {
        if (posthog) posthog.capture('onboarding_step1_skipped');
        try {
            await AsyncStorage.setItem('step1_skipped_for_later', 'true');
            await scheduleStep1SkippedEveningNotification(language);
        } catch (_) {}

        try {
            const determined = await isNotificationPermissionDetermined();
            if (!determined) {
                navigation.navigate('NotificationPermission', {
                    ...tabParams,
                    variant: 'evening',
                } as any);
                return;
            }
        } catch (_) {}

        await AsyncStorage.setItem(NOTIFICATION_FIRST_HOME_PROMPT_KEY, '1').catch(() => {});
        navigation.reset({
            index: 0,
            routes: [{ name: 'MainTabs', params: tabParams }],
        });
    }, [navigation, posthog, tabParams, language]);

    const goToHome = useCallback(async () => {
        if (posthog) posthog.capture('onboarding_completed');
        try {
            await AsyncStorage.setItem('step1_skipped_for_later', 'true');
            await scheduleStep1SkippedEveningNotification(language);
        } catch (_) {}

        try {
            const determined = await isNotificationPermissionDetermined();
            if (!determined) {
                navigation.navigate('NotificationPermission', {
                    ...tabParams,
                    variant: 'evening',
                } as any);
                return;
            }
        } catch (_) {}

        await AsyncStorage.setItem(NOTIFICATION_FIRST_HOME_PROMPT_KEY, '1').catch(() => {});
        navigation.reset({
            index: 0,
            routes: [{ name: 'MainTabs', params: tabParams }],
        });
    }, [navigation, posthog, tabParams, language]);

    useEffect(() => {
        const onHardwareBack = () => {
            if (isPro) {
                goToHome();
                return true;
            }
            return true;
        };
        const sub = BackHandler.addEventListener('hardwareBackPress', onHardwareBack);
        return () => sub.remove();
    }, [isPro, goToHome]);

    const handleShare = async () => {
        try {
            const snippet = sections.astrology || paragraphs[0] || '';
            const message = snippet
                ? `${snippet}\n\n— My Life Path: ${results.lifePath}. From Echoes: Numerology Map. Discover yours!`
                : `I just discovered my Life Path is ${results.lifePath}! Unlock your own detailed report with Echoes: Numerology Map.`;
            await RNShare.share({ message, title: t('shareResult') });
        } catch (error) {
            console.error('Share error:', error);
        }
    };

    const toggleAccordion = (id: AccordionId) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedId((cur) => (cur === id ? null : id));
    };

    const scrollBottomPad = isPro ? 160 + Math.max(insets.bottom, 16) : 48;

    return (
        <GradientBackground>
            <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
                <ScrollView
                    contentContainerStyle={[styles.scrollContent, { paddingBottom: scrollBottomPad }]}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    <Animated.View style={{ opacity: fadeAnim }}>
                        <View style={styles.heroBlock}>
                            <TouchableOpacity
                                style={[styles.heroBackBtn, isRTL ? styles.heroBackBtnRtl : styles.heroBackBtnLtr]}
                                onPress={() => {
                                    if (isPro) {
                                        goToHome();
                                    } else if (navigation.canGoBack()) {
                                        navigation.goBack();
                                    } else {
                                        goToHome();
                                    }
                                }}
                                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                            >
                                <ChevronLeft
                                    color={Colors.primary}
                                    size={28}
                                    style={isRTL ? { transform: [{ rotate: '180deg' }] } : undefined}
                                />
                            </TouchableOpacity>
                            <SuccessConfettiBurst />
                            <MysticalText variant="h1" style={styles.unlockedTitle}>
                                {t('analysisUnlockedTitle')}
                            </MysticalText>
                        </View>

                        <MysticalText style={styles.trinitySubheader}>{t('analysisExploreTrinity')}</MysticalText>
                        <View style={styles.trinityRow}>
                            <TrinityCell
                                label={t('analysisUnboxZodiacLabel')}
                                main={glyph}
                                sub={sunSign}
                            />
                            <View style={styles.trinityGap} />
                            <TrinityCell
                                label={t('analysisUnboxLifePathLabel')}
                                main={lpDisplay}
                                accent
                            />
                            <View style={styles.trinityGap} />
                            <TrinityTarotColumn label={t('analysisUnboxTarotLabel')} cardName={tarotCard} />
                        </View>

                        {isPro ? (
                            <View style={styles.deepSection}>
                                <View style={styles.deepHeader}>
                                    <Sparkles color={Colors.primary} size={20} />
                                    <MysticalText style={styles.deepHeaderText}>{t('analysisComplete')}</MysticalText>
                                </View>
                                <AccordionCard
                                    title={t('analysisSectionWrittenStars')}
                                    body={sections.astrology}
                                    expanded={expandedId === 'stars'}
                                    onPress={() => toggleAccordion('stars')}
                                    fallback={t('analysisReadingFallbackShort')}
                                />
                                <AccordionCard
                                    title={t('analysisSectionCoreVibration')}
                                    body={coreVibrationBody}
                                    expanded={expandedId === 'vibration'}
                                    onPress={() => toggleAccordion('vibration')}
                                    fallback={t('analysisReadingFallbackShort')}
                                />
                                <AccordionCard
                                    title={t('analysisSectionGuidedCards')}
                                    body={sections.tarot}
                                    expanded={expandedId === 'cards'}
                                    onPress={() => toggleAccordion('cards')}
                                    fallback={t('analysisReadingFallbackShort')}
                                />
                            </View>
                        ) : (
                            <View style={styles.readingSection}>
                                <View style={styles.readingHeader}>
                                    <Sparkles color={Colors.primary} size={18} />
                                    <MysticalText style={styles.readingTitle}>{t('analysisExploreTrinity')}</MysticalText>
                                </View>
                                <View style={styles.readingDivider} />
                                <View style={styles.teaserContainer}>
                                    {teaserParas.map((para: string, i: number) => (
                                        <View
                                            key={i}
                                            style={[styles.paragraph, i < teaserParas.length - 1 && styles.paragraphBorder]}
                                        >
                                            <View style={styles.paragraphDot} />
                                            <MysticalText style={styles.paragraphText}>{para}</MysticalText>
                                        </View>
                                    ))}
                                    <LinearGradient
                                        colors={[
                                            'rgba(10,6,18,0)',
                                            'rgba(10,6,18,0)',
                                            'rgba(10,6,18,0.75)',
                                            Colors.background,
                                            Colors.background,
                                        ]}
                                        locations={[0, 0.18, 0.36, 0.58, 1]}
                                        style={styles.teaserGradient}
                                        pointerEvents="none"
                                    />
                                    <TouchableOpacity
                                        style={styles.teaserUnlockBtn}
                                        onPress={() => navigation.navigate('Paywall', { variant: 'onboarding' })}
                                        activeOpacity={0.85}
                                    >
                                        <LinearGradient
                                            colors={['#b794f6', '#9b59b6', '#7d3c98']}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 1 }}
                                            style={styles.teaserUnlockGradient}
                                        >
                                            <Unlock size={19} color="#fff" />
                                            <MysticalText style={styles.teaserUnlockText}>
                                                {t('analysisUnlockFullAnalysis')}
                                            </MysticalText>
                                        </LinearGradient>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                        {isPro && (
                            <>
                                <View style={styles.step1Card}>
                                    <LinearGradient
                                        colors={['rgba(212,175,55,0.16)', 'rgba(25,18,48,0.95)']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={styles.step1CardGradient}
                                    >
                                        <View style={[styles.step1HeaderRow, isRTL && styles.step1HeaderRowRtl]}>
                                            <View style={styles.step1Pill}>
                                                <Sparkles size={12} color={Colors.primary} />
                                                <Text style={styles.step1PillText}>
                                                    {t('step1StageLabel') || 'Stage 1: Clarity · Day 1'}
                                                </Text>
                                            </View>
                                        </View>
                                        <MysticalText variant="h2" style={[styles.step1Title, isRTL && styles.rtlText]}>
                                            {step1 ? (t(step1.titleKey) || step1.title) : 'First Step'}
                                        </MysticalText>
                                        {step1?.intent ? (
                                            <MysticalText style={[styles.step1Intent, isRTL && styles.rtlText]}>
                                                {t(step1.intentKey) || step1.intent}
                                            </MysticalText>
                                        ) : null}
                                    </LinearGradient>
                                </View>

                                <TouchableOpacity style={styles.shareRow} onPress={handleShare}>
                                    <Share2 color={Colors.primary} size={18} />
                                    <MysticalText style={styles.shareText}>{t('shareResult')}</MysticalText>
                                </TouchableOpacity>

                                <LinearGradient
                                    colors={['rgba(212,175,55,0.12)', 'rgba(30,20,60,0.95)']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={styles.retentionBox}
                                >
                                    <View style={isRTL ? styles.retentionAccentRtl : styles.retentionAccent} />
                                    <MysticalText style={styles.retentionText}>{t('analysisRetentionHook')}</MysticalText>
                                </LinearGradient>
                            </>
                        )}
                    </Animated.View>
                </ScrollView>

                {isPro && (
                    <View
                        style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 16) }]}
                    >
                        <Button title={t('startStep1') || 'Start Step 1'} onPress={handleStartStep1} variant="primary" />
                        <MysticalText style={styles.step1DurationText}>
                            {t('step1TakesTwoMinutes')}
                        </MysticalText>
                        <TouchableOpacity
                            style={styles.doItLaterBtn}
                            onPress={handleDoItLater}
                            hitSlop={{ top: 12, bottom: 12, left: 16, right: 16 }}
                            activeOpacity={0.7}
                        >
                            <MysticalText style={styles.doItLaterText}>
                                {t('doItLater')}
                            </MysticalText>
                        </TouchableOpacity>
                    </View>
                )}
            </SafeAreaView>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    safe: { flex: 1 },
    scrollContent: {
        paddingHorizontal: 22,
        paddingTop: 28,
        paddingBottom: 240,
    },
    heroBlock: {
        alignItems: 'center',
        marginBottom: 20,
        paddingTop: 8,
        minHeight: 64,
        justifyContent: 'center',
        position: 'relative',
        paddingHorizontal: 48,
    },
    heroBackBtn: {
        position: 'absolute',
        top: 8,
        zIndex: 10,
        padding: 8,
    },
    heroBackBtnLtr: {
        left: 0,
    },
    heroBackBtnRtl: {
        right: 0,
    },
    confettiLayer: {
        ...StyleSheet.absoluteFillObject,
        top: -8,
        height: 200,
        zIndex: 2,
    },
    confettiBit: {
        position: 'absolute',
        top: 0,
        width: 7,
        height: 11,
        borderRadius: 2,
        opacity: 0.9,
    },
    unlockedTitle: {
        textAlign: 'center',
        lineHeight: 32,
        fontSize: 24,
        fontWeight: '900',
        color: Colors.text,
        zIndex: 3,
    },
    step1Card: {
        marginTop: 20,
        marginBottom: 14,
        borderRadius: 18,
        overflow: 'hidden',
        borderWidth: 1.5,
        borderColor: 'rgba(212, 175, 55, 0.45)',
        backgroundColor: 'rgba(18, 12, 34, 0.85)',
    },
    step1CardGradient: {
        padding: 18,
    },
    step1HeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    step1HeaderRowRtl: {
        flexDirection: 'row-reverse',
    },
    step1Pill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        backgroundColor: 'rgba(212, 175, 55, 0.22)',
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.45)',
    },
    step1PillText: {
        fontSize: 11,
        fontWeight: '800',
        color: Colors.primary,
        letterSpacing: 0.6,
        textTransform: 'uppercase',
    },
    step1Title: {
        fontSize: 18,
        fontWeight: '800',
        color: '#faf8ff',
        lineHeight: 24,
        marginBottom: 6,
    },
    step1Intent: {
        fontSize: 14,
        lineHeight: 21,
        color: 'rgba(220, 218, 235, 0.82)',
    },
    rtlText: {
        textAlign: 'right',
    },
    trinitySubheader: {
        textAlign: 'center',
        fontSize: 14,
        fontWeight: '600',
        color: 'rgba(220, 218, 235, 0.82)',
        marginBottom: 16,
        lineHeight: 21,
        paddingHorizontal: 14,
    },
    trinityRow: {
        flexDirection: 'row',
        marginBottom: 24,
        overflow: 'visible',
    },
    trinityGap: { width: 10 },
    trinityCell: {
        flex: 1,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.22)',
        paddingVertical: 14,
        paddingHorizontal: 8,
        minHeight: 144,
        alignItems: 'center',
        justifyContent: 'center',
    },
    trinityCellTarot: {
        justifyContent: 'flex-start',
        paddingTop: 12,
    },
    trinityLabel: {
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 1.2,
        textTransform: 'uppercase',
        color: Colors.textSecondary,
        marginBottom: 6,
        textAlign: 'center',
    },
    trinityMain: {
        fontSize: 28,
        fontWeight: '900',
        color: Colors.primary,
        textAlign: 'center',
        lineHeight: 32,
    },
    trinitySub: {
        marginTop: 6,
        fontSize: 11,
        fontWeight: '600',
        color: 'rgba(230,225,245,0.82)',
        textAlign: 'center',
        lineHeight: 14,
    },
    tarotShadowWrap: {
        width: TAROT_FLIP_W,
        height: TAROT_FLIP_H,
        alignSelf: 'center',
        marginTop: 4,
        marginBottom: 2,
        borderRadius: 14,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.5,
                shadowRadius: 14,
            },
            android: { elevation: 12 },
        }),
    },
    tarotFlipStage: {
        width: TAROT_FLIP_W,
        height: TAROT_FLIP_H,
    },
    tarotFace: {
        position: 'absolute',
        left: 0,
        top: 0,
        width: TAROT_FLIP_W,
        height: TAROT_FLIP_H,
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 1.5,
        borderColor: 'rgba(212, 175, 55, 0.4)',
        backfaceVisibility: 'hidden',
    },
    tarotFaceBack: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    tarotFaceFront: {
        transform: [{ rotateY: '180deg' }],
        alignItems: 'center',
        justifyContent: 'center',
    },
    tarotFaceArtWrap: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 6,
    },
    tarotCardName: {
        marginTop: 8,
        fontSize: 12,
        fontWeight: '600',
        color: 'rgba(248, 246, 255, 0.92)',
        textAlign: 'center',
        lineHeight: 16,
        paddingHorizontal: 4,
    },
    deepSection: {
        marginTop: 6,
        marginBottom: 20,
        gap: 12,
    },
    deepHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 4,
    },
    deepHeaderText: {
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 1.2,
        textTransform: 'uppercase',
        color: Colors.primary,
    },
    accCard: {
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 18,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.16)',
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    accCardExpanded: {
        borderColor: 'rgba(212,175,55,0.38)',
        backgroundColor: 'rgba(212,175,55,0.06)',
    },
    accRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    accTitle: {
        flex: 1,
        fontSize: 16,
        fontWeight: '800',
        color: Colors.text,
        lineHeight: 22,
    },
    accBody: {
        marginTop: 12,
        fontSize: 15,
        lineHeight: 24,
        color: 'rgba(255,255,255,0.9)',
    },
    readingSection: {
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.15)',
        padding: 20,
        marginBottom: 28,
        overflow: 'hidden',
    },
    readingHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 14,
    },
    readingTitle: {
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 1.5,
        textTransform: 'uppercase',
        color: Colors.primary,
        opacity: 0.85,
    },
    readingDivider: {
        height: 1,
        backgroundColor: 'rgba(212,175,55,0.2)',
        marginBottom: 18,
    },
    paragraph: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingBottom: 18,
        gap: 12,
    },
    paragraphBorder: {
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.05)',
        marginBottom: 18,
    },
    paragraphDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: Colors.primary,
        opacity: 0.6,
        marginTop: 8,
        flexShrink: 0,
    },
    paragraphText: {
        flex: 1,
        lineHeight: 26,
        fontSize: 15,
        color: 'rgba(255,255,255,0.88)',
    },
    teaserContainer: {
        height: TEASER_HEIGHT,
        overflow: 'hidden',
        position: 'relative',
    },
    teaserGradient: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    teaserUnlockBtn: {
        position: 'absolute',
        bottom: 12,
        left: 0,
        right: 0,
        marginHorizontal: 4,
        borderRadius: 18,
        overflow: 'hidden',
        shadowColor: '#9b59b6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.5,
        shadowRadius: 14,
        elevation: 12,
    },
    teaserUnlockGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingVertical: 15,
        paddingHorizontal: 24,
    },
    teaserUnlockText: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '800',
        letterSpacing: 0.3,
    },
    shareRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 12,
    },
    shareText: {
        color: Colors.primary,
        fontWeight: '600',
    },
    retentionBox: {
        borderRadius: 18,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.35)',
        paddingVertical: 18,
        paddingHorizontal: 16,
        marginBottom: 8,
        overflow: 'hidden',
        position: 'relative',
    },
    retentionAccent: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: 4,
        backgroundColor: Colors.primary,
        opacity: 0.85,
    },
    retentionAccentRtl: {
        position: 'absolute',
        right: 0,
        top: 0,
        bottom: 0,
        width: 4,
        backgroundColor: Colors.primary,
        opacity: 0.85,
    },
    retentionText: {
        marginStart: 10,
        fontSize: 14,
        lineHeight: 22,
        fontWeight: '600',
        color: 'rgba(248,245,255,0.95)',
    },
    stickyFooter: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 22,
        paddingTop: 16,
        backgroundColor: '#0a0612',
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(212, 175, 55, 0.2)',
    },
    step1DurationText: {
        fontSize: 12,
        fontWeight: '500',
        color: 'rgba(255, 255, 255, 0.55)',
        textAlign: 'center',
        marginTop: 8,
    },
    doItLaterBtn: {
        marginTop: 10,
        alignItems: 'center',
        paddingVertical: 6,
    },
    doItLaterText: {
        fontSize: 14,
        fontWeight: '500',
        color: 'rgba(180, 185, 205, 0.85)',
        textAlign: 'center',
        textDecorationLine: 'underline',
    },
});
