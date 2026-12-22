import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Animated,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
    Sparkles,
    Compass,
    CheckCircle2,
    X,
    Award,
    TrendingUp,
    Calendar,
    ArrowRight,
    Lock,
    AlertCircle,
    RefreshCw,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { GradientBackground } from '../../components/shared/GradientBackground';
import { MysticalText } from '../../components/ui/MysticalText';
import { useSettings } from '../../context/SettingsContext';
import { useUser } from '../../context/UserContext';
import { useRevenueCat } from '../../context/RevenueCatContext';
import { usePathStore, getMilestoneReviewKey, type PathCheckIn } from '../../../store/pathStore';
import { getStageForDay, PATH_STAGES, type PathBranch } from '../../data/pathSkeletons';
import {
    getOrFetchDay3Insight,
    getOrFetchWeekReviewSummary,
    getOrFetchDay30Comparison,
    type Day3MilestoneInsightResult,
    type WeekReviewSummaryResult,
    type Day30ComparisonResult,
} from '../../utils/pathPersonalizationStorage';
import { cleanDashes } from '../../utils/cleanDashes';

type Props = NativeStackScreenProps<RootStackParamList, 'Milestone'>;

/**
 * Splits text into short, readable paragraphs (under ~20 words each)
 * so every insight feels spacious, direct, and effortless to read.
 */
function splitIntoParagraphs(text: string): string[] {
    if (!text) return [];
    const cleaned = cleanDashes(text);
    // Split by newlines or sentence boundaries
    const rawSentences = cleaned
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);

    if (rawSentences.length <= 1) {
        return [cleaned];
    }

    // Group into chunks of 1 to 2 sentences
    const paragraphs: string[] = [];
    let currentChunk: string[] = [];
    let currentWordCount = 0;

    for (const sentence of rawSentences) {
        const words = sentence.split(/\s+/).length;
        if (currentChunk.length > 0 && currentWordCount + words > 25) {
            paragraphs.push(currentChunk.join(' '));
            currentChunk = [sentence];
            currentWordCount = words;
        } else {
            currentChunk.push(sentence);
            currentWordCount += words;
            if (currentChunk.length >= 2) {
                paragraphs.push(currentChunk.join(' '));
                currentChunk = [];
                currentWordCount = 0;
            }
        }
    }

    if (currentChunk.length > 0) {
        paragraphs.push(currentChunk.join(' '));
    }

    return paragraphs;
}

export const MilestoneScreen: React.FC<Props> = ({ navigation, route }) => {
    const { t, isRTL, language } = useSettings();
    const { userProfile, numerologyResults } = useUser();
    const { isPro } = useRevenueCat();
    const branch = usePathStore((s) => s.branch);
    const completedDays = usePathStore((s) => s.completedDays);
    const checkIns = usePathStore((s) => s.checkIns);
    const startDate = usePathStore((s) => s.startDate);
    const milestoneReviews = usePathStore((s) => s.milestoneReviews);

    const activeDay = route.params?.day ?? 3;
    const stageKey = getStageForDay(activeDay);
    const stage = PATH_STAGES[stageKey];

    // Entrance reveal animation
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const translateYAnim = useRef(new Animated.Value(22)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 650,
                useNativeDriver: true,
            }),
            Animated.timing(translateYAnim, {
                toValue: 0,
                duration: 650,
                useNativeDriver: true,
            }),
        ]).start();
    }, [fadeAnim, translateYAnim]);

    // Cached or fetched milestone data
    const [day3Insight, setDay3Insight] = useState<Day3MilestoneInsightResult | null>(null);
    const [weekReview, setWeekReview] = useState<WeekReviewSummaryResult | null>(null);
    const [day30Comparison, setDay30Comparison] = useState<Day30ComparisonResult | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [hasError, setHasError] = useState<boolean>(false);

    const milestoneKey = getMilestoneReviewKey(startDate, activeDay, branch || '');
    const cachedReview = milestoneReviews?.[milestoneKey];
    const isAlreadyUnlocked = Boolean(
        activeDay === 3
            ? (cachedReview as Day3MilestoneInsightResult)?.insight
            : activeDay === 7 || activeDay === 14 || activeDay === 21
            ? (cachedReview as WeekReviewSummaryResult)?.summary
            : (cachedReview as Day30ComparisonResult)?.synthesis
    );

    const fetchMilestone = useCallback(async () => {
        if (!branch || (!isPro && !isAlreadyUnlocked)) {
            setLoading(false);
            return;
        }

        setLoading(true);
        setHasError(false);

        try {
            if (activeDay === 3) {
                const cached = (cachedReview as Day3MilestoneInsightResult) || null;
                if (cached?.insight) {
                    setDay3Insight(cached);
                    setLoading(false);
                    return;
                }
                const res = await getOrFetchDay3Insight({
                    branch,
                    language,
                    userProfile,
                    birthdate: userProfile?.birthdate,
                    lifePath: numerologyResults?.lifePath ? Number(numerologyResults.lifePath) : undefined,
                });
                if (res?.insight) {
                    setDay3Insight(res);
                } else {
                    setHasError(true);
                }
            } else if (activeDay === 7 || activeDay === 14 || activeDay === 21) {
                const cached = (cachedReview as WeekReviewSummaryResult) || null;
                if (cached?.summary) {
                    setWeekReview(cached);
                    setLoading(false);
                    return;
                }
                const res = await getOrFetchWeekReviewSummary({
                    day: activeDay,
                    branch,
                    language,
                    userProfile,
                });
                if (res?.summary) {
                    setWeekReview(res);
                } else {
                    setHasError(true);
                }
            } else if (activeDay === 30) {
                const cached = (cachedReview as Day30ComparisonResult) || null;
                if (cached?.synthesis) {
                    setDay30Comparison(cached);
                    setLoading(false);
                    return;
                }
                const d1Answer = checkIns[1]?.stepAnswer?.trim() || checkIns[1]?.text?.trim() || '';
                const d30Answer = checkIns[30]?.stepAnswer?.trim() || checkIns[30]?.text?.trim() || '';
                const res = await getOrFetchDay30Comparison({
                    branch,
                    language,
                    day1Answer: d1Answer,
                    day30Answer: d30Answer,
                    userProfile,
                });
                if (res?.synthesis) {
                    setDay30Comparison(res);
                } else {
                    setHasError(true);
                }
            } else {
                setLoading(false);
            }
        } catch (err) {
            console.warn('[MilestoneScreen] Milestone fetch error:', err);
            setHasError(true);
        } finally {
            setLoading(false);
        }
    }, [activeDay, branch, language, cachedReview, isPro, isAlreadyUnlocked, userProfile, numerologyResults?.lifePath, checkIns]);

    useEffect(() => {
        void fetchMilestone();
    }, [fetchMilestone]);

    const handleBackToHome = () => {
        navigation.navigate('MainTabs', {
            screen: 'Home',
        } as any);
    };

    // Calculate stage stats for 7/14/21
    const stageStart = activeDay === 7 ? 1 : activeDay === 14 ? 8 : activeDay === 21 ? 15 : 22;
    const stageSteps = Array.from({ length: activeDay - stageStart + 1 }, (_, i) => stageStart + i);
    const stageCompleted = stageSteps.filter((d) => completedDays.includes(d)).length;
    const stageScores = stageSteps
        .map((d) => checkIns[d]?.score)
        .filter((sc): sc is number => typeof sc === 'number' && sc > 0);
    const avgScore =
        stageScores.length > 0
            ? (stageScores.reduce((acc, v) => acc + v, 0) / stageScores.length).toFixed(1)
            : '5.0';
    const scoreTrend =
        stageScores.length >= 2
            ? `${stageScores[0]} → ${stageScores[stageScores.length - 1]}`
            : stageScores.length === 1
            ? `${stageScores[0]} → ${stageScores[0]}`
            : '—';

    // Insight paragraph extraction - no curated default text fallback
    const rawInsightText =
        activeDay === 3
            ? day3Insight?.insight || ''
            : activeDay === 7 || activeDay === 14 || activeDay === 21
            ? weekReview?.summary || ''
            : day30Comparison?.synthesis || '';

    const insightParagraphs = rawInsightText ? splitIntoParagraphs(rawInsightText) : [];

    return (
        <GradientBackground>
            <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
                {/* Top Navigation Bar with generous safe spacing */}
                <View style={[styles.topBar, isRTL && styles.rowRtl]}>
                    <TouchableOpacity
                        style={styles.closeBtn}
                        onPress={handleBackToHome}
                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        accessibilityRole="button"
                        accessibilityLabel={t('close') || 'Close'}
                    >
                        <X size={20} color="#ffffff" />
                    </TouchableOpacity>

                    <View style={styles.topHeaderTitleWrap}>
                        <Text style={styles.topHeaderSub}>
                            {(t('pathMilestoneTag') || 'MILESTONE').toUpperCase()} • STEP {activeDay}
                        </Text>
                    </View>

                    <View style={styles.topBarSpacer} />
                </View>

                {/* Animated Reveal Moment */}
                <Animated.View
                    style={[
                        styles.animatedContainer,
                        {
                            opacity: fadeAnim,
                            transform: [{ translateY: translateYAnim }],
                        },
                    ]}
                >
                    <ScrollView
                        style={styles.scroll}
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                    >
                        {!isPro && !isAlreadyUnlocked ? (
                            /* Locked Milestone State for non-Pro users */
                            <View style={styles.badgeSection}>
                                <View style={styles.lockedIconCircle}>
                                    <Lock size={28} color="#fef08a" />
                                </View>

                                <LinearGradient
                                    colors={['#f59e0b', '#d4af37', '#fef08a']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.milestoneBadge}
                                >
                                    <Sparkles size={16} color="#1c1636" style={{ marginRight: 7 }} />
                                    <Text style={styles.milestoneBadgeText}>
                                        {t('pathLockedMilestoneWaiting') || 'This milestone is waiting for you'}
                                    </Text>
                                </LinearGradient>

                                <MysticalText variant="h2" style={[styles.lockedMilestoneTitle, isRTL && styles.textRtl]}>
                                    {(t('pathLockedStepWaitingTemplate') || 'Step {{step}} of {{total}} is waiting')
                                        .replace('{{step}}', String(activeDay))
                                        .replace('{{total}}', '30')}
                                </MysticalText>

                                <Text style={[styles.milestoneSub, isRTL && styles.textRtl]}>
                                    {completedDays.length >= 3
                                        ? (t('pathLockedProgressWithInsight') || "You've completed {{count}} steps and unlocked your first insight")
                                              .replace('{{count}}', String(completedDays.length))
                                        : (t('pathLockedProgressCount') || "You've completed {{count}} steps on your path")
                                              .replace('{{count}}', String(completedDays.length))}
                                </Text>

                                <LinearGradient
                                    colors={['rgba(38, 28, 74, 0.95)', 'rgba(20, 15, 45, 0.98)']}
                                    style={styles.lockedInsightCard}
                                >
                                    <Text style={[styles.lockedPitchText, isRTL && styles.textRtl]}>
                                        {t('pathLockedScreenSub') || 'Unlock daily personalized guidance, deeper self-awareness, and finish what you started.'}
                                    </Text>

                                    <TouchableOpacity
                                        style={styles.lockedPrimaryCta}
                                        onPress={() => navigation.navigate('Paywall', {})}
                                        activeOpacity={0.85}
                                    >
                                        <LinearGradient
                                            colors={['#f59e0b', '#d4af37', '#927218']}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 0 }}
                                            style={styles.lockedCtaGradient}
                                        >
                                            <Sparkles size={16} color="#1a1435" style={{ marginRight: 8 }} />
                                            <Text style={styles.lockedPrimaryCtaText}>
                                                {t('pathContinueMyPath') || 'Continue my path'}
                                            </Text>
                                        </LinearGradient>
                                    </TouchableOpacity>
                                </LinearGradient>
                            </View>
                        ) : (
                            <>
                                {/* Milestone Headline Badge: Ample vertical space prevents cutting off under header */}
                                <View style={styles.badgeSection}>
                                    <LinearGradient
                                        colors={['#f59e0b', '#d4af37', '#fef08a']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                        style={styles.milestoneBadge}
                                    >
                                <Sparkles size={16} color="#1c1636" style={{ marginRight: 7 }} />
                                <Text style={styles.milestoneBadgeText}>
                                    {activeDay === 3
                                        ? t('pathDay3MilestoneTitle') || 'Your first insight'
                                        : activeDay === 7
                                        ? `${t('path_stage_clarity_name') || 'Clarity'} • ${t('pathReviewDayTitle') || 'Week 1 Review'}`
                                        : activeDay === 14
                                        ? `${t('path_stage_release_name') || 'Release'} • ${t('pathReviewDayTitle') || 'Week 2 Review'}`
                                        : activeDay === 21
                                        ? `${t('path_stage_action_name') || 'Action'} • ${t('pathReviewDayTitle') || 'Week 3 Review'}`
                                        : t('pathDay30ComparisonTitle') || 'Where you started, where you are'}
                                </Text>
                            </LinearGradient>

                            <Text style={[styles.milestoneSub, isRTL && styles.textRtl]}>
                                {activeDay === 3
                                    ? t('pathDay3MilestoneSub') || 'Drawn from your first 3 steps'
                                    : activeDay === 7 || activeDay === 14 || activeDay === 21
                                    ? weekReview?.hasUserCheckIns
                                        ? t('pathReviewDaySub') || 'Synthesized from your actual reflections this week'
                                        : t('pathReviewStageOnlySub') || 'Stage synthesis and upcoming focus'
                                    : 'A permanent shift across 30 days of honest action'}
                            </Text>
                        </View>

                        {/* Main Content: The Insight, split into short, plain paragraphs */}
                        <LinearGradient
                            colors={['rgba(38, 28, 74, 0.95)', 'rgba(20, 15, 45, 0.98)']}
                            style={styles.insightCard}
                        >
                            {loading ? (
                                <View style={styles.loadingBox}>
                                    <ActivityIndicator size="small" color="#fef08a" />
                                    <Text style={styles.loadingText}>
                                        {t('loading') || 'Revealing your insight...'}
                                    </Text>
                                </View>
                            ) : hasError ? (
                                <View style={styles.errorBox}>
                                    <AlertCircle size={32} color="#f87171" style={{ marginBottom: 12 }} />
                                    <Text style={[styles.errorTitle, isRTL && styles.textRtl]}>
                                        {t('somethingWentWrong') || 'Unable to generate reflection'}
                                    </Text>
                                    <Text style={[styles.errorDesc, isRTL && styles.textRtl]}>
                                        {t('milestoneLoadError') || 'An error occurred while generating your milestone insight. Please check your connection and try again.'}
                                    </Text>
                                    <TouchableOpacity
                                        style={styles.retryBtn}
                                        onPress={fetchMilestone}
                                        activeOpacity={0.8}
                                    >
                                        <LinearGradient
                                            colors={['#f59e0b', '#d4af37', '#927218']}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 0 }}
                                            style={styles.retryBtnInner}
                                        >
                                            <RefreshCw size={14} color="#1a1435" style={{ marginRight: 7 }} />
                                            <Text style={styles.retryBtnText}>
                                                {t('retry') || 'Try Again'}
                                            </Text>
                                        </LinearGradient>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                insightParagraphs.map((para, idx) => (
                                    <Text
                                        key={idx}
                                        style={[
                                            styles.insightParagraph,
                                            isRTL && styles.textRtl,
                                            idx === insightParagraphs.length - 1 && styles.insightParagraphLast,
                                        ]}
                                    >
                                        {para}
                                    </Text>
                                ))
                            )}
                        </LinearGradient>

                        {/* STEP 3 SPECIFIC: The Stage Previews */}
                        {activeDay === 3 && !hasError ? (
                            <View style={styles.sectionAhead}>
                                <View style={[styles.sectionHeaderRow, isRTL && styles.rowRtl]}>
                                    <Compass size={16} color="#d4af37" style={{ marginRight: 7 }} />
                                    <Text style={styles.sectionAheadTitle}>
                                        {t('pathDay3StagesAheadTitle') || 'The Path Ahead'}
                                    </Text>
                                </View>
                                <Text style={[styles.sectionAheadSub, isRTL && styles.textRtl]}>
                                    {t('pathDay3StagesAheadSub') || 'What unlocks across stages 2, 3, and 4'}
                                </Text>

                                {/* Stage 2 Card */}
                                <View style={styles.previewCard}>
                                    <View style={[styles.previewHeaderRow, isRTL && styles.rowRtl]}>
                                        <View style={styles.stageNumberBadge}>
                                            <Text style={styles.stageNumberText}>STAGE 2</Text>
                                        </View>
                                        <Text style={styles.previewStageName}>
                                            {t('path_stage_release_name')} (Steps 8 to 14)
                                        </Text>
                                    </View>
                                    <Text style={[styles.previewPurpose, isRTL && styles.textRtl]}>
                                        {t('path_stage_release_purpose')}
                                    </Text>
                                    <Text style={[styles.previewTeaser, isRTL && styles.textRtl]}>
                                        {cleanDashes(
                                            day3Insight?.stage2Preview ||
                                                'Identify and shed the outdated narratives holding you in place.'
                                        )}
                                    </Text>
                                </View>

                                {/* Stage 3 Card */}
                                <View style={styles.previewCard}>
                                    <View style={[styles.previewHeaderRow, isRTL && styles.rowRtl]}>
                                        <View style={styles.stageNumberBadge}>
                                            <Text style={styles.stageNumberText}>STAGE 3</Text>
                                        </View>
                                        <Text style={styles.previewStageName}>
                                            {t('path_stage_action_name')} (Steps 15 to 21)
                                        </Text>
                                    </View>
                                    <Text style={[styles.previewPurpose, isRTL && styles.textRtl]}>
                                        {t('path_stage_action_purpose')}
                                    </Text>
                                    <Text style={[styles.previewTeaser, isRTL && styles.textRtl]}>
                                        {cleanDashes(
                                            day3Insight?.stage3Preview ||
                                                'Execute focused, high-leverage steps that alter your day-to-day reality.'
                                        )}
                                    </Text>
                                </View>

                                {/* Stage 4 Card */}
                                <View style={styles.previewCard}>
                                    <View style={[styles.previewHeaderRow, isRTL && styles.rowRtl]}>
                                        <View style={styles.stageNumberBadge}>
                                            <Text style={styles.stageNumberText}>STAGE 4</Text>
                                        </View>
                                        <Text style={styles.previewStageName}>
                                            {t('path_stage_integration_name')} (Steps 22 to 30)
                                        </Text>
                                    </View>
                                    <Text style={[styles.previewPurpose, isRTL && styles.textRtl]}>
                                        {t('path_stage_integration_purpose')}
                                    </Text>
                                    <Text style={[styles.previewTeaser, isRTL && styles.textRtl]}>
                                        {cleanDashes(
                                            day3Insight?.stage4Preview ||
                                                'Build durable habits so your new baseline remains intact beyond Step 30.'
                                        )}
                                    </Text>
                                </View>
                            </View>
                        ) : null}

                        {/* STEPS 7, 14, 21 SPECIFIC: The Week Summary & Metrics */}
                        {(activeDay === 7 || activeDay === 14 || activeDay === 21) && !hasError ? (
                            <View style={styles.weekSummarySection}>
                                <View style={[styles.sectionHeaderRow, isRTL && styles.rowRtl]}>
                                    <Award size={16} color="#d4af37" style={{ marginRight: 7 }} />
                                    <Text style={styles.sectionAheadTitle}>
                                        {(stage ? t(stage.nameKey) : '') || stage?.defaultName || 'Stage Progress'}
                                    </Text>
                                </View>

                                <View style={styles.weekStatsRow}>
                                    <View style={styles.weekStatCard}>
                                        <Text style={styles.weekStatLabel}>COMPLETED</Text>
                                        <Text style={styles.weekStatValue}>
                                            {stageCompleted} <Text style={styles.weekStatMax}>/ {stageSteps.length}</Text>
                                        </Text>
                                    </View>

                                    <View style={styles.weekStatCard}>
                                        <Text style={styles.weekStatLabel}>AVG SCORE</Text>
                                        <Text style={styles.weekStatValue}>
                                            {avgScore} <Text style={styles.weekStatMax}>/ 5</Text>
                                        </Text>
                                    </View>

                                    <View style={styles.weekStatCard}>
                                        <Text style={styles.weekStatLabel}>
                                            {(t('pathStatTrend') || 'TREND').toUpperCase()}
                                        </Text>
                                        <Text style={styles.weekStatValueGold}>{scoreTrend}</Text>
                                    </View>
                                </View>
                            </View>
                        ) : null}

                        {/* STEP 30 SPECIFIC: Start / Now Comparison */}
                        {activeDay === 30 && !hasError ? (
                            <View style={styles.day30Section}>
                                <View style={[styles.sectionHeaderRow, isRTL && styles.rowRtl]}>
                                    <CheckCircle2 size={16} color="#d4af37" style={{ marginRight: 7 }} />
                                    <Text style={styles.sectionAheadTitle}>
                                        {t('pathDay30ComparisonTitle') || 'Where you started, where you are'}
                                    </Text>
                                </View>

                                <View style={styles.comparisonCardsRow}>
                                    {/* Day 1 Column */}
                                    <View style={styles.comparisonCard}>
                                        <Text style={styles.comparisonCardLabel}>
                                            {t('pathDay30Day1Label') || 'Step 1: Starting Baseline'}
                                        </Text>
                                        <Text style={styles.comparisonCardText}>
                                            “{checkIns[1]?.stepAnswer?.trim() || checkIns[1]?.text?.trim() || 'Seeking clarity on baseline friction.'}”
                                        </Text>
                                    </View>

                                    {/* Day 30 Column */}
                                    <View style={styles.comparisonCard}>
                                        <Text style={styles.comparisonCardLabel}>
                                            {t('pathDay30Day30Label') || 'Step 30: Grounded Baseline'}
                                        </Text>
                                        <Text style={styles.comparisonCardText}>
                                            “{checkIns[30]?.stepAnswer?.trim() || checkIns[30]?.text?.trim() || 'A grounded, permanent shift in awareness.'}”
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        ) : null}
                            </>
                        )}
                    </ScrollView>
                </Animated.View>

                {/* Fixed Bottom CTA Container */}
                <View style={styles.bottomBar}>
                    <TouchableOpacity
                        style={styles.ctaButton}
                        onPress={!isPro && !isAlreadyUnlocked ? () => navigation.navigate('Paywall', {}) : handleBackToHome}
                        activeOpacity={0.85}
                    >
                        <LinearGradient
                            colors={['#f59e0b', '#d4af37', '#927218']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.ctaGradient}
                        >
                            <Text style={styles.ctaButtonText}>
                                {!isPro && !isAlreadyUnlocked
                                    ? t('pathContinueMyPath') || 'Continue my path'
                                    : t('pathBackToHome') || t('oraclePaywallBack') || 'Back to home'}
                            </Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <Text style={styles.unlockSubText}>
                        {!isPro && !isAlreadyUnlocked
                            ? t('pathLockedScreenSub') || 'Unlock daily personalized guidance and continue your journey'
                            : hasError
                            ? ''
                            : activeDay === 30
                            ? t('pathCompletedCongrats') || 'Your 30-day journey is complete'
                            : t('pathNextStepUnlocksTomorrow') || 'Your next step unlocks tomorrow'}
                    </Text>
                </View>
            </SafeAreaView>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    safe: {
        flex: 1,
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    rowRtl: {
        flexDirection: 'row-reverse',
    },
    textRtl: {
        textAlign: 'right',
    },
    closeBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    topHeaderTitleWrap: {
        alignItems: 'center',
    },
    topHeaderSub: {
        fontSize: 11.5,
        fontWeight: '700',
        letterSpacing: 1.2,
        color: '#d4af37',
    },
    topBarSpacer: {
        width: 36,
    },
    animatedContainer: {
        flex: 1,
    },
    scroll: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: 8,
        paddingBottom: 140,
    },
    badgeSection: {
        alignItems: 'center',
        marginTop: 12,
        marginBottom: 16,
    },
    lockedIconCircle: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(212, 175, 55, 0.15)',
        borderWidth: 1.5,
        borderColor: 'rgba(212, 175, 55, 0.45)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 14,
    },
    lockedMilestoneTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: '#ffffff',
        textAlign: 'center',
        marginTop: 10,
        marginBottom: 6,
    },
    lockedInsightCard: {
        width: '100%',
        borderRadius: 20,
        padding: 20,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
        marginTop: 14,
        alignItems: 'center',
    },
    lockedPitchText: {
        fontSize: 14,
        lineHeight: 20,
        color: 'rgba(255, 255, 255, 0.85)',
        textAlign: 'center',
        marginBottom: 20,
    },
    lockedPrimaryCta: {
        width: '100%',
        borderRadius: 24,
        overflow: 'hidden',
        shadowColor: '#d4af37',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.4,
        shadowRadius: 6,
        elevation: 5,
    },
    lockedCtaGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        paddingHorizontal: 20,
    },
    lockedPrimaryCtaText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1a1435',
        letterSpacing: 0.3,
    },
    milestoneBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        marginBottom: 8,
        shadowColor: '#d4af37',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 5,
        elevation: 4,
    },
    milestoneBadgeText: {
        fontSize: 14,
        fontWeight: '800',
        color: '#1a1435',
        letterSpacing: 0.4,
    },
    milestoneSub: {
        fontSize: 13,
        color: 'rgba(254, 243, 199, 0.75)',
        textAlign: 'center',
        marginTop: 2,
    },
    insightCard: {
        borderRadius: 20,
        padding: 20,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
        marginBottom: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
        elevation: 5,
    },
    loadingBox: {
        paddingVertical: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        fontSize: 13,
        color: '#fef08a',
        marginTop: 10,
    },
    errorBox: {
        paddingVertical: 16,
        paddingHorizontal: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    errorTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#f87171',
        marginBottom: 6,
        textAlign: 'center',
    },
    errorDesc: {
        fontSize: 13.5,
        lineHeight: 20,
        color: 'rgba(255, 255, 255, 0.75)',
        textAlign: 'center',
        marginBottom: 16,
    },
    retryBtn: {
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: '#d4af37',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 3,
    },
    retryBtnInner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        paddingHorizontal: 22,
    },
    retryBtnText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1a1435',
        letterSpacing: 0.3,
    },
    insightParagraph: {
        fontSize: 15,
        lineHeight: 23,
        color: '#ffffff',
        marginBottom: 12,
        letterSpacing: 0.2,
    },
    insightParagraphLast: {
        marginBottom: 0,
    },
    sectionAhead: {
        marginBottom: 20,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    sectionAheadTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#fef08a',
        letterSpacing: 0.3,
    },
    sectionAheadSub: {
        fontSize: 12.5,
        color: 'rgba(255, 255, 255, 0.55)',
        marginBottom: 12,
    },
    previewCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        marginBottom: 10,
    },
    previewHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    stageNumberBadge: {
        backgroundColor: 'rgba(212, 175, 55, 0.2)',
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 6,
        marginRight: 8,
    },
    stageNumberText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#fef08a',
    },
    previewStageName: {
        fontSize: 13,
        fontWeight: '700',
        color: '#ffffff',
    },
    previewPurpose: {
        fontSize: 12,
        color: 'rgba(254, 243, 199, 0.7)',
        marginBottom: 4,
    },
    previewTeaser: {
        fontSize: 13,
        lineHeight: 19,
        color: 'rgba(255, 255, 255, 0.88)',
    },
    weekSummarySection: {
        marginBottom: 20,
    },
    weekStatsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 8,
    },
    weekStatCard: {
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 8,
        alignItems: 'center',
        marginHorizontal: 3,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },
    weekStatLabel: {
        fontSize: 9.5,
        fontWeight: '600',
        color: 'rgba(255, 255, 255, 0.5)',
        letterSpacing: 0.5,
        marginBottom: 4,
    },
    weekStatValue: {
        fontSize: 16,
        fontWeight: '700',
        color: '#fef08a',
    },
    weekStatValueGold: {
        fontSize: 12,
        fontWeight: '700',
        color: '#d4af37',
        marginTop: 3,
    },
    weekStatMax: {
        fontSize: 11,
        color: 'rgba(255, 255, 255, 0.4)',
        fontWeight: '400',
    },
    day30Section: {
        marginBottom: 20,
    },
    comparisonCardsRow: {
        marginTop: 8,
    },
    comparisonCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.2)',
        marginBottom: 10,
    },
    comparisonCardLabel: {
        fontSize: 11,
        fontWeight: '700',
        color: '#d4af37',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 4,
    },
    comparisonCardText: {
        fontSize: 13,
        lineHeight: 19,
        color: '#ffffff',
        fontStyle: 'italic',
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 20,
        backgroundColor: 'rgba(14, 10, 32, 0.95)',
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.08)',
        alignItems: 'center',
    },
    ctaButton: {
        width: '100%',
        borderRadius: 24,
        overflow: 'hidden',
        shadowColor: '#d4af37',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.45,
        shadowRadius: 6,
        elevation: 5,
    },
    ctaGradient: {
        paddingVertical: 15,
        alignItems: 'center',
        justifyContent: 'center',
    },
    ctaButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1a1435',
        letterSpacing: 0.4,
    },
    unlockSubText: {
        fontSize: 12,
        color: 'rgba(254, 243, 199, 0.7)',
        marginTop: 8,
        textAlign: 'center',
    },
});
