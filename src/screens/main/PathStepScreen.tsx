import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    Alert,
    Modal,
    Linking,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import {
    ArrowLeft,
    CheckCircle2,
    Lock,
    Sparkles,
    Compass,
    Calendar,
    Activity,
    Award,
    Heart,
    Globe,
    ExternalLink,
    Wrench,
} from 'lucide-react-native';

import { RootStackParamList } from '../../navigation/types';
import { GradientBackground } from '../../components/shared/GradientBackground';
import { MysticalText } from '../../components/ui/MysticalText';
import { usePathStore, getMilestoneReviewKey, type PathCheckIn } from '../../../store/pathStore';
import {
    getPathStep,
    getStageForDay,
    PATH_STAGES,
    CHECK_IN_QUESTIONS,
} from '../../data/pathSkeletons';
import { useSettings } from '../../context/SettingsContext';
import { useUser } from '../../context/UserContext';
import {
    getOrFetchPersonalizedPathStep,
    getOrFetchWeekReviewSummary,
    getOrFetchDay3Insight,
    getOrFetchDay30Comparison,
    type PersonalizedPathStep,
    type WeekReviewSummaryResult,
    type Day3MilestoneInsightResult,
    type Day30ComparisonResult,
} from '../../utils/pathPersonalizationStorage';
import { getTodayLocalDateKey } from '../../utils/dailyBlueprintStorage';
import { PathProgressGraph } from '../../components/home/PathProgressGraph';
import { isNotificationPermissionDetermined } from '../../utils/notifications';
import { checkCrisisSupport } from '../../services/ai';
import { PathDebugModal } from '../../components/dev/PathDebugModal';
import { useRevenueCat } from '../../context/RevenueCatContext';

type Props = NativeStackScreenProps<RootStackParamList, 'PathStep'>;

export const PathStepScreen: React.FC<Props> = ({ navigation, route }) => {
    const { t, isRTL, language } = useSettings();
    const { userProfile, numerologyResults } = useUser();
    const { isPro } = useRevenueCat();
    const branch = usePathStore((s) => s.branch);
    const storeCurrentDay = usePathStore((s) => s.currentDay);
    const completedDays = usePathStore((s) => s.completedDays);
    const checkIns = usePathStore((s) => s.checkIns);
    const completeDay = usePathStore((s) => s.completeDay);
    const saveStepAnswer = usePathStore((s) => s.saveStepAnswer);
    const isNextStepLockedUntilTomorrow = usePathStore((s) => s.isNextStepLockedUntilTomorrow);
    const startDate = usePathStore((s) => s.startDate);
    const milestoneReviews = usePathStore((s) => s.milestoneReviews);
    const lastCompletedDateKey = usePathStore((s) => s.lastCompletedDateKey);

    const isTodayDone = isNextStepLockedUntilTomorrow();
    const lastCompletedStep = completedDays.length > 0 ? Math.max(...completedDays) : 1;
    const requestedDay = route.params?.day ?? storeCurrentDay;
    // If the next step is locked until tomorrow, uncompleted steps cannot be opened:
    const activeDay = (isTodayDone && !completedDays.includes(requestedDay))
        ? lastCompletedStep
        : requestedDay;
    const isCompleted = completedDays.includes(activeDay);
    const existingCheckIn = checkIns[activeDay] as PathCheckIn | undefined;

    const todayDateKey = getTodayLocalDateKey();
    const isTodayCompletedStep = isCompleted && lastCompletedDateKey === todayDateKey && activeDay === lastCompletedStep;
    const isReadOnly = isCompleted && !isTodayCompletedStep;

    // Check-in & step answer state
    const [score, setScore] = useState<number>(existingCheckIn?.score ?? 5);
    const [text, setText] = useState<string>(existingCheckIn?.text ?? '');
    const [stepAnswer, setStepAnswer] = useState<string>(existingCheckIn?.stepAnswer ?? '');
    const [showCheckIn, setShowCheckIn] = useState<boolean>(isCompleted);
    const [submittedJustNow, setSubmittedJustNow] = useState<boolean>(false);
    const [savedJustNow, setSavedJustNow] = useState<boolean>(false);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [showSupportCard, setShowSupportCard] = useState<boolean>(false);

    // Keep state in sync if existingCheckIn changes
    useEffect(() => {
        if (existingCheckIn) {
            if (existingCheckIn.stepAnswer !== undefined) setStepAnswer(existingCheckIn.stepAnswer);
            if (existingCheckIn.text !== undefined) setText(existingCheckIn.text);
            if (existingCheckIn.score !== undefined) setScore(existingCheckIn.score);
            if (isCompleted) setShowCheckIn(true);
        }
    }, [existingCheckIn, isCompleted]);

    // Personalized step state
    const [personalized, setPersonalized] = useState<PersonalizedPathStep | null>(null);

    // Milestone & review states
    const [weekReview, setWeekReview] = useState<WeekReviewSummaryResult | null>(null);
    const [day3Insight, setDay3Insight] = useState<Day3MilestoneInsightResult | null>(null);
    const [day30Comparison, setDay30Comparison] = useState<Day30ComparisonResult | null>(null);
    const [showGraphModal, setShowGraphModal] = useState<boolean>(false);
    const [showDevModal, setShowDevModal] = useState<boolean>(false);

    // Read permanently cached milestone entries from pathStore
    const weekReviewKey = getMilestoneReviewKey(startDate, activeDay, branch || '');
    const activeWeekReview = (milestoneReviews?.[weekReviewKey] as WeekReviewSummaryResult | undefined) || weekReview;

    const day3Key = getMilestoneReviewKey(startDate, 3, branch || '');
    const activeDay3Insight = (milestoneReviews?.[day3Key] as Day3MilestoneInsightResult | undefined) || day3Insight;

    const day30Key = getMilestoneReviewKey(startDate, 30, branch || '');
    const activeDay30Comparison = (milestoneReviews?.[day30Key] as Day30ComparisonResult | undefined) || day30Comparison;

    // 1. Personalized Step Effect
    React.useEffect(() => {
        let isMounted = true;
        // Don't call AI for non-Pro users
        if (!branch || !isPro) return;

        const currentStep = getPathStep(branch, activeDay);
        const fixedTitle = currentStep ? (t(currentStep.titleKey) || currentStep.title) : `Step ${activeDay}`;
        const fixedIntent = currentStep ? (t(currentStep.intentKey) || currentStep.intent) : '';

        getOrFetchPersonalizedPathStep({
            day: activeDay,
            branch,
            fixedStep: {
                title: fixedTitle,
                intent: fixedIntent,
            },
            language,
            userProfile,
            birthdate: userProfile?.birthdate,
            lifePath: numerologyResults?.lifePath ? Number(numerologyResults.lifePath) : undefined,
        })
            .then((res) => {
                if (isMounted && res) {
                    setPersonalized(res);
                }
            })
            .catch(() => {});

        return () => {
            isMounted = false;
        };
    }, [activeDay, branch, language, userProfile?.birthdate, numerologyResults?.lifePath]);

    // 2. Week Review Summary Effect (Days 7, 14, 21)
    React.useEffect(() => {
        let isMounted = true;
        if (!branch || !isPro || (activeDay !== 7 && activeDay !== 14 && activeDay !== 21)) return;

        getOrFetchWeekReviewSummary({
            day: activeDay,
            branch,
            language,
            userProfile,
        })
            .then((res) => {
                if (isMounted && res) {
                    setWeekReview(res);
                }
            })
            .catch(() => {});

        return () => {
            isMounted = false;
        };
    }, [activeDay, branch, language]);

    // 3. Day 3 Decision Day Effect (after completion)
    React.useEffect(() => {
        let isMounted = true;
        if (!branch || !isPro || activeDay !== 3 || (!isCompleted && !submittedJustNow)) return;

        getOrFetchDay3Insight({
            branch,
            language,
            userProfile,
            birthdate: userProfile?.birthdate,
            lifePath: numerologyResults?.lifePath ? Number(numerologyResults.lifePath) : undefined,
        })
            .then((res) => {
                if (isMounted && res) {
                    setDay3Insight(res);
                }
            })
            .catch(() => {});

        return () => {
            isMounted = false;
        };
    }, [activeDay, isCompleted, submittedJustNow, branch, language, userProfile?.birthdate, numerologyResults?.lifePath]);

    // 4. Day 30 Close the Cycle Comparison Effect (after completion)
    React.useEffect(() => {
        let isMounted = true;
        if (!branch || !isPro || activeDay !== 30 || (!isCompleted && !submittedJustNow)) return;

        const d1Answer = checkIns[1]?.stepAnswer?.trim() || checkIns[1]?.text?.trim() || '';
        const d30Answer = checkIns[30]?.stepAnswer?.trim() || checkIns[30]?.text?.trim() || stepAnswer.trim() || text.trim() || '';

        getOrFetchDay30Comparison({
            branch,
            language,
            day1Answer: d1Answer,
            day30Answer: d30Answer,
            userProfile,
        })
            .then((res) => {
                if (isMounted && res) {
                    setDay30Comparison(res);
                }
            })
            .catch(() => {});

        return () => {
            isMounted = false;
        };
    }, [activeDay, isCompleted, submittedJustNow, branch, language, stepAnswer, text, checkIns[1]?.stepAnswer, checkIns[1]?.text, checkIns[30]?.stepAnswer, checkIns[30]?.text]);

    if (!branch) {
        return (
            <GradientBackground>
                <SafeAreaView style={styles.safe}>
                    <View style={styles.emptyContainer}>
                        <MysticalText style={styles.emptyText}>
                            {t('pathNotStarted') || 'Your personal path is not started yet.'}
                        </MysticalText>
                        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                            <Text style={styles.backButtonText}>{t('goBack') || 'Go Back'}</Text>
                        </TouchableOpacity>
                    </View>
                </SafeAreaView>
            </GradientBackground>
        );
    }

    const step = getPathStep(branch, activeDay);
    const stageId = getStageForDay(activeDay);
    const stageInfo = PATH_STAGES[stageId];
    const stageName = t(stageInfo.nameKey) || stageInfo.defaultName;
    const stagePurpose = t(stageInfo.purposeKey) || stageInfo.defaultPurpose;

    const stepTitle = step ? t(step.titleKey) || step.title : `Step ${activeDay}`;
    const baseIntent = step ? t(step.intentKey) || step.intent : '';
    const stepIntent = personalized?.step || baseIntent;

    // Check-in question
    const checkInQInfo = CHECK_IN_QUESTIONS[branch];
    const checkInQuestion = (checkInQInfo && t(checkInQInfo.key)) || checkInQInfo?.defaultQuestion || 'How was your day?';

    const handleDonePress = () => {
        if (stepAnswer.trim()) {
            saveStepAnswer(activeDay, stepAnswer.trim());
        }
        setShowCheckIn(true);
    };

    const proceedDay1Navigation = async () => {
        try {
            const alreadyDetermined = await isNotificationPermissionDetermined();
            setTimeout(() => {
                if (alreadyDetermined) {
                    navigation.reset({
                        index: 0,
                        routes: [{ name: 'MainTabs', params: route.params?.mainParams as any }],
                    });
                } else {
                    navigation.replace('NotificationPermission', {
                        variant: 'path',
                        ...(route.params?.mainParams || {}),
                    });
                }
            }, 500);
        } catch (err) {
            console.warn('PathStepScreen: error handling post-step-1 flow', err);
            navigation.reset({
                index: 0,
                routes: [{ name: 'MainTabs', params: route.params?.mainParams as any }],
            });
        }
    };

    const handleDismissSupportCard = () => {
        setShowSupportCard(false);
        if (activeDay === 1) {
            proceedDay1Navigation();
            return;
        }
        if ([3, 7, 14, 21, 30].includes(activeDay)) {
            navigation.replace('Milestone', { day: activeDay });
            return;
        }
    };

    const handleSaveChanges = () => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        const trimmedStepAnswer = stepAnswer.trim();
        const trimmedNote = text.trim();
        completeDay(activeDay, {
            score,
            text: trimmedNote,
            stepAnswer: trimmedStepAnswer,
        });
        setIsSubmitting(false);
        setSavedJustNow(true);
        setTimeout(() => setSavedJustNow(false), 2500);
    };

    // Revisiting a past completed milestone step from the path opens MilestoneScreen directly (unless it's today's step)
    useEffect(() => {
        if (isCompleted && !isTodayCompletedStep && [3, 7, 14, 21, 30].includes(activeDay) && !submittedJustNow) {
            navigation.replace('Milestone', { day: activeDay });
        }
    }, [isCompleted, isTodayCompletedStep, activeDay, submittedJustNow, navigation]);

    const handleSubmitCheckIn = async () => {
        if (isSubmitting) return;
        setIsSubmitting(true);

        const trimmedStepAnswer = stepAnswer.trim();
        const trimmedNote = text.trim();
        const textToCheck = [trimmedStepAnswer, trimmedNote].filter(Boolean).join('\n');

        // Immediate support screening via AI proxy (failsafe: false if error or timeout)
        let distress = false;
        if (textToCheck) {
            try {
                distress = await checkCrisisSupport(textToCheck);
            } catch {
                distress = false;
            }
        }

        const res = completeDay(activeDay, {
            score,
            text: trimmedNote,
            stepAnswer: trimmedStepAnswer,
        });

        setIsSubmitting(false);

        if (!res.success) {
            if (res.reason === 'locked_until_tomorrow') {
                Alert.alert(
                    t('pathDailyLimitTitle') || 'One step per day',
                    t('pathNextStepUnlocksTomorrow')
                );
            }
            return;
        }

        setSubmittedJustNow(true);

        if (distress) {
            setShowSupportCard(true);
            return;
        }

        if (activeDay === 1) {
            proceedDay1Navigation();
            return;
        }

        // Dedicated MilestoneScreen for steps 3, 7, 14, 21, 30
        if ([3, 7, 14, 21, 30].includes(activeDay)) {
            navigation.replace('Milestone', { day: activeDay });
            return;
        }
    };

    const isStepDone = isCompleted || submittedJustNow;

    return (
        <GradientBackground>
            <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
                <KeyboardAvoidingView
                    style={styles.keyboardAvoid}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    {/* Top Navigation Bar */}
                    <View style={[styles.topBar, isRTL && styles.rowRtl]}>
                        <TouchableOpacity
                            style={styles.backIconBtn}
                            onPress={() => navigation.goBack()}
                            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                            accessibilityRole="button"
                            accessibilityLabel={t('back') || 'Back'}
                        >
                            <ArrowLeft
                                size={22}
                                color="#fef08a"
                                style={isRTL ? { transform: [{ rotate: '180deg' }] } : undefined}
                            />
                        </TouchableOpacity>

                        <View style={styles.headerTitleWrap}>
                            <Text style={styles.dayTopLabel}>
                                {isCompleted
                                    ? (t('pathStepOfThirtyCompletedTemplate') || 'STEP {{step}} OF {{total}} COMPLETED')
                                          .replace('{{step}}', String(activeDay))
                                          .replace('{{total}}', '30')
                                    : (t('pathStepOfThirtyTemplate') || t('pathDayOfThirtyTemplate') || 'STEP {{day}} OF {{total}}')
                                          .replace('{{day}}', String(activeDay))
                                          .replace('{{total}}', '30')}
                            </Text>
                        </View>

                        {/* Balance spacer for centered header title */}
                        <View style={styles.topBarSpacer} />
                    </View>

                    {/* Progress Pill & DEV Debug Button moved below header row */}
                    <View style={[styles.progressSubHeaderRow, isRTL && styles.rowRtl]}>
                        <TouchableOpacity
                            style={[styles.trajectoryTopPill, isRTL && styles.rowRtl]}
                            onPress={() => setShowGraphModal(true)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            accessibilityRole="button"
                            accessibilityLabel={t('pathProgressGraphTitle') || 'Your progress'}
                        >
                            <Activity size={12} color="#fef08a" style={{ marginRight: 4 }} />
                            <Text style={styles.trajectoryTopPillText}>
                                {t('pathProgressGraphPill') || 'Progress'}
                            </Text>
                        </TouchableOpacity>

                        {/* Dev-only Debug Panel Trigger: completely excluded in production / TestFlight builds */}
                        {__DEV__ ? (
                            <TouchableOpacity
                                style={[styles.devTopPill, isRTL && styles.rowRtl]}
                                onPress={() => setShowDevModal(true)}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                accessibilityRole="button"
                                accessibilityLabel="Dev Debug Panel"
                            >
                                <Wrench size={11} color="#f59e0b" style={{ marginRight: 4 }} />
                                <Text style={styles.devTopPillText}>DEV DEBUG</Text>
                            </TouchableOpacity>
                        ) : null}
                    </View>

                    <ScrollView
                        style={styles.scroll}
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        {!isPro && !isCompleted ? (
                            /* Locked Path State for non-Pro users */
                            <LinearGradient
                                colors={['rgba(38, 28, 74, 0.95)', 'rgba(20, 15, 45, 0.98)']}
                                style={styles.lockedStepCard}
                            >
                                <View style={styles.lockedIconCircle}>
                                    <Lock size={26} color="#fef08a" />
                                </View>

                                <MysticalText variant="h2" style={[styles.lockedStepTitle, isRTL && styles.textRtl]}>
                                    {(t('pathLockedStepWaitingTemplate') || 'Step {{step}} of {{total}} is waiting')
                                        .replace('{{step}}', String(activeDay))
                                        .replace('{{total}}', '30')}
                                </MysticalText>

                                <Text style={[styles.lockedStepSub, isRTL && styles.textRtl]}>
                                    {completedDays.length >= 3
                                        ? (t('pathLockedProgressWithInsight') || "You've completed {{count}} steps and unlocked your first insight")
                                              .replace('{{count}}', String(completedDays.length))
                                        : (t('pathLockedProgressCount') || "You've completed {{count}} steps on your path")
                                              .replace('{{count}}', String(completedDays.length))}
                                </Text>

                                {/* Preview box showing what this step is about */}
                                <View style={styles.lockedPreviewBox}>
                                    <Text style={styles.lockedPreviewTag}>
                                        {stageName.toUpperCase()} • STEP {activeDay}
                                    </Text>
                                    <Text style={[styles.lockedPreviewTitle, isRTL && styles.textRtl]}>
                                        {stepTitle}
                                    </Text>
                                    <Text style={[styles.lockedPreviewIntent, isRTL && styles.textRtl]}>
                                        {baseIntent}
                                    </Text>
                                </View>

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
                        ) : (
                            <>
                                {/* Stage Context Banner */}
                                <LinearGradient
                                    colors={['rgba(212, 175, 55, 0.14)', 'rgba(212, 175, 55, 0.04)']}
                                    style={styles.stageBanner}
                                >
                                    <View style={[styles.stageBannerHeader, isRTL && styles.rowRtl]}>
                                        <Sparkles size={14} color="#d4af37" style={styles.stageBannerIcon} />
                                        <Text style={styles.stageBannerTitle}>
                                            {stageName} • {stagePurpose}
                                        </Text>
                                    </View>
                                </LinearGradient>

                        {/* Step Card */}
                        <LinearGradient
                            colors={['rgba(30, 24, 60, 0.95)', 'rgba(18, 14, 40, 0.98)']}
                            style={styles.stepCard}
                        >
                            <Text style={[styles.stepCardDayTag, isRTL && styles.textRtl]}>
                                {t('dailyActionGuideAction')}
                            </Text>
                            <MysticalText variant="h2" style={[styles.stepCardTitle, isRTL && styles.textRtl]}>
                                {stepTitle}
                            </MysticalText>
                            <Text style={[styles.stepCardIntent, isRTL && styles.textRtl]}>
                                {stepIntent}
                            </Text>

                            {/* Why Today Section (Personalized via Gemini, hidden on fallback) */}
                            {personalized?.whyToday ? (
                                <View style={styles.whyTodayBox}>
                                    <View style={[styles.whyTodayHeader, isRTL && styles.rowRtl]}>
                                        <Calendar size={13} color="#d4af37" style={styles.whyTodayIcon} />
                                        <Text style={styles.whyTodayLabel}>
                                            {t('pathWhyTodayLabel') || 'WHY TODAY'}
                                        </Text>
                                    </View>
                                    <Text style={[styles.whyTodayText, isRTL && styles.textRtl]}>
                                        {personalized.whyToday}
                                    </Text>
                                </View>
                            ) : null}

                            {/* Step Answer Section */}
                            <View style={styles.stepAnswerSection}>
                                <Text style={[styles.stepAnswerLabel, isRTL && styles.textRtl]}>
                                    {t('pathStepAnswerLabel') || 'Your answer'}
                                </Text>
                                <TextInput
                                    style={[
                                        styles.stepAnswerInput,
                                        isRTL && styles.textInputRtl,
                                        isReadOnly && styles.stepAnswerInputDisabled,
                                    ]}
                                    placeholder={
                                        t('pathStepAnswerPlaceholder') || 'Write your answer here...'
                                    }
                                    placeholderTextColor="rgba(255, 255, 255, 0.35)"
                                    multiline
                                    numberOfLines={3}
                                    value={stepAnswer}
                                    onChangeText={setStepAnswer}
                                    editable={!isReadOnly}
                                    maxLength={400}
                                />
                            </View>

                            {/* Action CTA or Completion Banner */}
                            {!showCheckIn && !isCompleted ? (
                                <TouchableOpacity
                                    style={styles.doneButton}
                                    activeOpacity={0.88}
                                    onPress={handleDonePress}
                                    accessibilityRole="button"
                                    accessibilityLabel={t('done') || 'Done'}
                                >
                                    <LinearGradient
                                        colors={['#f59e0b', '#d4af37']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                        style={styles.doneButtonGradient}
                                    >
                                        <CheckCircle2 size={18} color="#1c1636" style={styles.doneBtnIcon} />
                                        <Text style={styles.doneButtonText}>
                                            {t('done') || 'Done'}
                                        </Text>
                                    </LinearGradient>
                                </TouchableOpacity>
                            ) : null}
                        </LinearGradient>

                        {/* Check-In Section */}
                        {showCheckIn ? (
                            <LinearGradient
                                colors={['rgba(25, 20, 52, 0.92)', 'rgba(15, 12, 34, 0.98)']}
                                style={styles.checkInCard}
                            >
                                <View style={[styles.checkInHeaderRow, isRTL && styles.rowRtl]}>
                                    <Compass size={16} color="#d4af37" style={styles.checkInIcon} />
                                    <Text style={styles.checkInHeaderTitle}>
                                        {t('pathDailyCheckInTitle') || 'Daily check-in'}
                                    </Text>
                                </View>

                                <Text style={[styles.checkInQuestionText, isRTL && styles.textRtl]}>
                                    {checkInQuestion}
                                </Text>

                                {/* 1 to 5 Score Selector */}
                                <View style={[styles.scoreRow, isRTL && styles.rowRtl]}>
                                    {[1, 2, 3, 4, 5].map((val) => {
                                        const isSelected = score === val;
                                        return (
                                            <TouchableOpacity
                                                key={val}
                                                style={[
                                                    styles.scoreButton,
                                                    isSelected && styles.scoreButtonSelected,
                                                    isReadOnly && styles.scoreButtonDisabled,
                                                ]}
                                                onPress={() => !isReadOnly && setScore(val)}
                                                disabled={isReadOnly}
                                                activeOpacity={0.8}
                                            >
                                                <Text
                                                    style={[
                                                        styles.scoreNumber,
                                                        isSelected && styles.scoreNumberSelected,
                                                    ]}
                                                >
                                                    {val}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                                <View style={[styles.scoreLabelsRow, isRTL && styles.rowRtl]}>
                                    <Text style={styles.scoreScaleSub}>
                                        1 = {t('pathScoreLow') || 'Little'}
                                    </Text>
                                    <Text style={styles.scoreScaleSub}>
                                        5 = {t('pathScoreHigh') || 'Deeply'}
                                    </Text>
                                </View>

                                {/* Optional Note */}
                                <View style={styles.noteInputSection}>
                                    <Text style={[styles.noteInputPrompt, isRTL && styles.textRtl]}>
                                        {t('pathCheckInNoteLabel') || 'Optional note'}
                                    </Text>
                                    <TextInput
                                        style={[
                                            styles.noteTextInput,
                                            isRTL && styles.textInputRtl,
                                            isReadOnly && styles.noteTextInputDisabled,
                                        ]}
                                        placeholder={
                                            t('pathCheckInNotePlaceholder') ||
                                            'Add a quick note...'
                                        }
                                        placeholderTextColor="rgba(255, 255, 255, 0.35)"
                                        value={text}
                                        onChangeText={setText}
                                        editable={!isReadOnly}
                                        maxLength={140}
                                        returnKeyType="done"
                                    />
                                </View>

                                {/* Submit Button or Save Changes Button or Completed Notice / Support Card */}
                                {!isCompleted ? (
                                    <TouchableOpacity
                                        style={styles.submitButton}
                                        activeOpacity={0.88}
                                        onPress={handleSubmitCheckIn}
                                        disabled={isSubmitting}
                                    >
                                        <LinearGradient
                                            colors={['#d4af37', '#b89628']}
                                            style={styles.submitGradient}
                                        >
                                            {isSubmitting ? (
                                                <ActivityIndicator size="small" color="#1c1636" />
                                            ) : (
                                                <Text style={styles.submitButtonText}>
                                                    {t('pathSaveCheckIn') || 'Complete Step'}
                                                </Text>
                                            )}
                                        </LinearGradient>
                                    </TouchableOpacity>
                                ) : showSupportCard ? (
                                    <LinearGradient
                                        colors={['rgba(42, 22, 38, 0.95)', 'rgba(28, 14, 28, 0.98)']}
                                        style={styles.supportCard}
                                    >
                                        <View style={[styles.supportHeaderRow, isRTL && styles.rowRtl]}>
                                            <Heart size={18} color="#fca5a5" style={styles.supportIcon} />
                                            <Text style={styles.supportTitle}>
                                                {t('supportCardTitle') || 'Support is available'}
                                            </Text>
                                        </View>

                                        <Text style={[styles.supportMessage, isRTL && styles.textRtl]}>
                                            {t('supportCardMessage') ||
                                                "What you wrote sounds heavy. You don't have to carry it by yourself. Talking to someone you trust or a professional can really help."}
                                        </Text>

                                        <TouchableOpacity
                                            style={styles.supportResourceBtn}
                                            activeOpacity={0.85}
                                            onPress={() => Linking.openURL('https://findahelpline.com')}
                                            accessibilityRole="link"
                                            accessibilityLabel={t('supportCardResourceBtn') || 'Find local support (findahelpline.com)'}
                                        >
                                            <LinearGradient
                                                colors={['rgba(244, 63, 94, 0.28)', 'rgba(212, 175, 55, 0.22)']}
                                                style={[styles.supportResourceGradient, isRTL && styles.rowRtl]}
                                            >
                                                <Globe size={15} color="#fecdd3" style={styles.supportBtnIcon} />
                                                <Text style={styles.supportResourceBtnText}>
                                                    {t('supportCardResourceBtn') || 'Find local support (findahelpline.com)'}
                                                </Text>
                                                <ExternalLink size={13} color="#fecdd3" style={styles.supportExternalIcon} />
                                            </LinearGradient>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={styles.supportContinueBtn}
                                            activeOpacity={0.8}
                                            onPress={handleDismissSupportCard}
                                            accessibilityRole="button"
                                            accessibilityLabel={t('supportCardContinueBtn') || t('continue') || 'Continue'}
                                        >
                                            <Text style={styles.supportContinueBtnText}>
                                                {t('supportCardContinueBtn') || t('continue') || 'Continue'}
                                            </Text>
                                        </TouchableOpacity>
                                    </LinearGradient>
                                ) : isTodayCompletedStep ? (
                                    <View style={styles.todayCompletedSection}>
                                        <TouchableOpacity
                                            style={styles.submitButton}
                                            activeOpacity={0.88}
                                            onPress={handleSaveChanges}
                                            disabled={isSubmitting}
                                        >
                                            <LinearGradient
                                                colors={savedJustNow ? ['#10b981', '#059669'] : ['#d4af37', '#b89628']}
                                                style={styles.submitGradient}
                                            >
                                                {isSubmitting ? (
                                                    <ActivityIndicator size="small" color="#1c1636" />
                                                ) : (
                                                    <View style={styles.savedRow}>
                                                        {savedJustNow ? (
                                                            <CheckCircle2 size={16} color="#ffffff" style={{ marginRight: 6 }} />
                                                        ) : null}
                                                        <Text style={[styles.submitButtonText, savedJustNow && { color: '#ffffff' }]}>
                                                            {savedJustNow
                                                                ? (t('pathChangesSaved') || 'Changes saved')
                                                                : (t('pathSaveChanges') || 'Save changes')}
                                                        </Text>
                                                    </View>
                                                )}
                                            </LinearGradient>
                                        </TouchableOpacity>

                                        <View style={[styles.lockedTomorrowBanner, { marginTop: 14 }]}>
                                            <View style={[styles.lockedRow, isRTL && styles.rowRtl]}>
                                                <Lock size={16} color="#fef08a" style={styles.lockedIcon} />
                                                <Text style={[styles.lockedText, isRTL && styles.textRtl]}>
                                                    {t('pathNextStepUnlocksTomorrow')}
                                                </Text>
                                            </View>
                                            <Text style={[styles.lockedSub, isRTL && styles.textRtl]}>
                                                {t('pathRestoredNotice') ||
                                                    'Your reflection is saved. Return tomorrow to continue your path.'}
                                            </Text>
                                        </View>
                                    </View>
                                ) : (
                                    <View style={styles.lockedTomorrowBanner}>
                                        <View style={[styles.lockedRow, isRTL && styles.rowRtl]}>
                                            <CheckCircle2 size={16} color="#d4af37" style={styles.lockedIcon} />
                                            <Text style={[styles.lockedText, isRTL && styles.textRtl]}>
                                                {t('completed') || 'Completed'}
                                            </Text>
                                        </View>
                                        <Text style={[styles.lockedSub, isRTL && styles.textRtl]}>
                                            {t('pathRestoredNotice') ||
                                                'Your reflection is saved.'}
                                        </Text>
                                    </View>
                                )}
                            </LinearGradient>
                        ) : null}

                        {/* Milestone Screen Launcher if viewing a completed milestone day */}
                        {isCompleted && [3, 7, 14, 21, 30].includes(activeDay) ? (
                            <TouchableOpacity
                                style={styles.viewMilestoneCta}
                                onPress={() => navigation.navigate('Milestone', { day: activeDay })}
                                activeOpacity={0.85}
                            >
                                <LinearGradient
                                    colors={['#f59e0b', '#d4af37', '#927218']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.viewMilestoneGradient}
                                >
                                    <Sparkles size={16} color="#1c1636" style={{ marginRight: 8 }} />
                                    <Text style={styles.viewMilestoneCtaText}>
                                        {activeDay === 3
                                            ? t('pathDay3MilestoneTitle') || 'Your first insight'
                                            : activeDay === 30
                                            ? t('pathDay30ComparisonTitle') || 'View 30-Day Synthesis'
                                            : t('pathReviewDayTitle') || 'View Milestone Insight'}
                                    </Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        ) : null}
                            </>
                        )}

                        {/* Extra bottom padding */}
                        <View style={{ height: 40 }} />
                    </ScrollView>

                    {/* Trajectory Modal */}
                    <Modal
                        visible={showGraphModal}
                        transparent
                        animationType="fade"
                        onRequestClose={() => setShowGraphModal(false)}
                    >
                        <SafeAreaView style={styles.modalBackdrop}>
                            <TouchableOpacity
                                style={styles.modalDismissArea}
                                activeOpacity={1}
                                onPress={() => setShowGraphModal(false)}
                            />
                            <View style={styles.modalContent}>
                                <PathProgressGraph onClose={() => setShowGraphModal(false)} isModal />
                            </View>
                        </SafeAreaView>
                    </Modal>

                    {/* Dev-only Path Simulator Modal: completely excluded in production / TestFlight builds */}
                    {__DEV__ ? (
                        <PathDebugModal
                            visible={showDevModal}
                            onClose={() => setShowDevModal(false)}
                            onStepChanged={(newDay) => {
                                navigation.setParams({ day: newDay });
                            }}
                        />
                    ) : null}
                </KeyboardAvoidingView>
            </SafeAreaView>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    safe: {
        flex: 1,
    },
    keyboardAvoid: {
        flex: 1,
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    rowRtl: {
        flexDirection: 'row-reverse',
    },
    textRtl: {
        textAlign: 'right',
    },
    backIconBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitleWrap: {
        alignItems: 'center',
    },
    dayTopLabel: {
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 1.2,
        color: '#fef08a',
        textTransform: 'uppercase',
    },
    topBarSpacer: {
        width: 38,
    },
    progressSubHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingBottom: 6,
    },
    devTopPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(245, 158, 11, 0.18)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(245, 158, 11, 0.45)',
    },
    devTopPillText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#fef08a',
        letterSpacing: 0.5,
    },
    scroll: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 8,
    },
    stageBanner: {
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 10,
        marginBottom: 14,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.22)',
    },
    stageBannerHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    stageBannerIcon: {
        marginRight: 6,
    },
    stageBannerTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: 'rgba(254, 243, 199, 0.9)',
        flexShrink: 1,
    },
    lockedStepCard: {
        borderRadius: 22,
        padding: 22,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.35)',
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 30,
        shadowColor: '#d4af37',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.18,
        shadowRadius: 14,
        elevation: 6,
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
        marginBottom: 16,
    },
    lockedStepTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: '#ffffff',
        textAlign: 'center',
        marginBottom: 8,
    },
    lockedStepSub: {
        fontSize: 14,
        lineHeight: 20,
        color: '#fef08a',
        textAlign: 'center',
        marginBottom: 20,
    },
    lockedPreviewBox: {
        width: '100%',
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        marginBottom: 16,
    },
    lockedPreviewTag: {
        fontSize: 11,
        fontWeight: '800',
        color: '#d4af37',
        letterSpacing: 0.8,
        marginBottom: 6,
    },
    lockedPreviewTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#ffffff',
        marginBottom: 4,
    },
    lockedPreviewIntent: {
        fontSize: 13,
        lineHeight: 18,
        color: 'rgba(255, 255, 255, 0.7)',
    },
    lockedPitchText: {
        fontSize: 13,
        lineHeight: 19,
        color: 'rgba(255, 255, 255, 0.8)',
        textAlign: 'center',
        marginBottom: 20,
        paddingHorizontal: 8,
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
    stepCard: {
        borderRadius: 22,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.35)',
        padding: 20,
        marginBottom: 16,
        shadowColor: '#d4af37',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.16,
        shadowRadius: 14,
        elevation: 6,
    },
    stepCardDayTag: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1.5,
        color: '#f59e0b',
        textTransform: 'uppercase',
        marginBottom: 6,
    },
    stepCardTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: '#ffffff',
        lineHeight: 28,
        marginBottom: 10,
    },
    stepCardIntent: {
        fontSize: 15,
        color: 'rgba(254, 243, 199, 0.88)',
        lineHeight: 22,
        marginBottom: 18,
    },
    whyTodayBox: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.09)',
        marginBottom: 20,
    },
    whyTodayHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    whyTodayIcon: {
        marginRight: 6,
    },
    whyTodayLabel: {
        fontSize: 10.5,
        fontWeight: '700',
        letterSpacing: 1,
        color: '#d4af37',
        textTransform: 'uppercase',
    },
    whyTodayText: {
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.72)',
        lineHeight: 18,
        fontStyle: 'italic',
    },
    doneButton: {
        borderRadius: 14,
        overflow: 'hidden',
        marginTop: 4,
    },
    doneButtonGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        paddingHorizontal: 20,
    },
    doneBtnIcon: {
        marginRight: 8,
    },
    doneButtonText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1c1636',
        letterSpacing: 0.5,
    },
    checkInCard: {
        borderRadius: 22,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.28)',
        padding: 20,
        marginBottom: 20,
    },
    checkInHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    checkInIcon: {
        marginRight: 8,
    },
    checkInHeaderTitle: {
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 1,
        color: '#d4af37',
        textTransform: 'uppercase',
    },
    checkInQuestionText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#ffffff',
        lineHeight: 22,
        marginBottom: 16,
    },
    scoreRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    scoreButton: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderWidth: 1.5,
        borderColor: 'rgba(255, 255, 255, 0.18)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    scoreButtonSelected: {
        backgroundColor: '#d4af37',
        borderColor: '#fef08a',
        transform: [{ scale: 1.08 }],
        shadowColor: '#d4af37',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 6,
        elevation: 4,
    },
    scoreNumber: {
        fontSize: 17,
        fontWeight: '700',
        color: 'rgba(255, 255, 255, 0.8)',
    },
    scoreNumberSelected: {
        color: '#1c1636',
    },
    scoreLabelsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 18,
        paddingHorizontal: 4,
    },
    scoreScaleSub: {
        fontSize: 11,
        color: 'rgba(255, 255, 255, 0.45)',
    },
    stepAnswerSection: {
        marginTop: 18,
        marginBottom: 16,
    },
    stepAnswerLabel: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.8,
        color: '#fef08a',
        marginBottom: 8,
        textTransform: 'uppercase',
    },
    stepAnswerInput: {
        backgroundColor: 'rgba(0, 0, 0, 0.35)',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 14,
        color: '#ffffff',
        minHeight: 88,
        textAlignVertical: 'top',
        lineHeight: 20,
    },
    stepAnswerInputDisabled: {
        opacity: 0.75,
        borderColor: 'rgba(212, 175, 55, 0.18)',
    },
    noteInputSection: {
        marginBottom: 18,
    },
    noteInputPrompt: {
        fontSize: 12,
        fontWeight: '600',
        color: 'rgba(254, 243, 199, 0.75)',
        marginBottom: 6,
        letterSpacing: 0.3,
    },
    noteTextInput: {
        backgroundColor: 'rgba(0, 0, 0, 0.25)',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.14)',
        paddingHorizontal: 14,
        paddingVertical: 10,
        fontSize: 14,
        color: '#ffffff',
    },
    noteTextInputDisabled: {
        opacity: 0.7,
    },
    textInputRtl: {
        textAlign: 'right',
    },
    submitButton: {
        borderRadius: 14,
        overflow: 'hidden',
    },
    submitGradient: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
    },
    submitButtonText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1c1636',
        letterSpacing: 0.5,
    },
    lockedTomorrowBanner: {
        backgroundColor: 'rgba(212, 175, 55, 0.12)',
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
    },
    supportCard: {
        borderRadius: 16,
        padding: 18,
        borderWidth: 1,
        borderColor: 'rgba(244, 63, 94, 0.35)',
    },
    supportHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    supportIcon: {
        marginRight: 8,
    },
    supportTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#fecdd3',
        letterSpacing: 0.3,
    },
    supportMessage: {
        fontSize: 13,
        lineHeight: 20,
        color: 'rgba(255, 255, 255, 0.9)',
        marginBottom: 16,
    },
    supportResourceBtn: {
        borderRadius: 12,
        overflow: 'hidden',
        marginBottom: 10,
    },
    supportResourceGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 14,
    },
    supportBtnIcon: {
        marginRight: 6,
    },
    supportExternalIcon: {
        marginLeft: 6,
    },
    supportResourceBtnText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#fecdd3',
    },
    supportContinueBtn: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
    },
    supportContinueBtnText: {
        fontSize: 13,
        fontWeight: '600',
        color: 'rgba(254, 240, 138, 0.75)',
    },
    lockedRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    lockedIcon: {
        marginRight: 6,
    },
    lockedText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#fef08a',
    },
    lockedSub: {
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.65)',
        lineHeight: 16,
    },
    emptyContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    emptyText: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.7)',
        textAlign: 'center',
        marginBottom: 20,
    },
    backButton: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: 'rgba(212, 175, 55, 0.2)',
    },
    backButtonText: {
        color: '#d4af37',
        fontWeight: '600',
    },
    trajectoryTopPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(212, 175, 55, 0.16)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
    },
    trajectoryTopPillText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#fef08a',
    },
    reviewCard: {
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
        padding: 18,
        marginBottom: 16,
    },
    reviewHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    reviewIcon: {
        marginRight: 6,
    },
    reviewHeaderTitle: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.5,
        color: '#fef08a',
    },
    reviewSub: {
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.55)',
        marginBottom: 10,
    },
    reviewText: {
        fontSize: 14,
        color: 'rgba(254, 243, 199, 0.92)',
        lineHeight: 20,
    },
    day3Container: {
        marginTop: 6,
        marginBottom: 20,
    },
    day3MilestoneBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 14,
        marginBottom: 10,
    },
    day3MilestoneBadgeText: {
        fontSize: 11.5,
        fontWeight: '800',
        letterSpacing: 0.5,
        color: '#1c1636',
    },
    day3InsightCard: {
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.4)',
        padding: 18,
        marginBottom: 16,
        shadowColor: '#d4af37',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
        elevation: 5,
    },
    day3InsightSub: {
        fontSize: 11.5,
        fontWeight: '600',
        color: 'rgba(254, 243, 199, 0.7)',
        marginBottom: 8,
        letterSpacing: 0.3,
    },
    day3InsightText: {
        fontSize: 15,
        color: '#ffffff',
        lineHeight: 22,
        fontWeight: '500',
    },
    stagesAheadSection: {
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        borderRadius: 18,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        padding: 16,
    },
    stagesAheadHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    stagesAheadTitle: {
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 0.5,
        color: '#d4af37',
    },
    stagesAheadSub: {
        fontSize: 11.5,
        color: 'rgba(255, 255, 255, 0.55)',
        marginBottom: 12,
    },
    stagePreviewCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        borderRadius: 12,
        padding: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.06)',
    },
    stagePreviewHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    stageNumberBadge: {
        backgroundColor: 'rgba(212, 175, 55, 0.16)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 8,
        marginRight: 6,
    },
    stageNumberText: {
        fontSize: 9.5,
        fontWeight: '700',
        color: '#fef08a',
    },
    stagePreviewName: {
        fontSize: 13,
        fontWeight: '700',
        color: '#ffffff',
    },
    stagePreviewPurpose: {
        fontSize: 11,
        color: '#f59e0b',
        marginBottom: 4,
    },
    stagePreviewTeaser: {
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.75)',
        lineHeight: 16,
    },
    day30Card: {
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.35)',
        padding: 18,
        marginTop: 6,
        marginBottom: 20,
    },
    day30HeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    day30HeaderTitle: {
        fontSize: 12.5,
        fontWeight: '800',
        letterSpacing: 0.5,
        color: '#fef08a',
    },
    day30ComparisonRow: {
        flexDirection: 'column',
        marginBottom: 12,
    },
    day30Box: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 12,
        padding: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },
    day30BoxLabel: {
        fontSize: 10.5,
        fontWeight: '700',
        letterSpacing: 0.5,
        color: '#d4af37',
        textTransform: 'uppercase',
        marginBottom: 4,
    },
    day30BoxText: {
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.85)',
        fontStyle: 'italic',
        lineHeight: 18,
    },
    day30SynthesisBox: {
        backgroundColor: 'rgba(212, 175, 55, 0.12)',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.28)',
    },
    day30SynthesisLabel: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.5,
        color: '#fef08a',
        marginBottom: 4,
    },
    day30SynthesisText: {
        fontSize: 13.5,
        color: '#ffffff',
        lineHeight: 19,
    },
    viewMilestoneCta: {
        marginTop: 14,
        marginBottom: 10,
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: '#d4af37',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.4,
        shadowRadius: 5,
        elevation: 4,
    },
    viewMilestoneGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        paddingHorizontal: 20,
    },
    viewMilestoneCtaText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1a1435',
        letterSpacing: 0.3,
    },
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 24,
    },
    modalDismissArea: {
        ...StyleSheet.absoluteFillObject,
    },
    modalContent: {
        width: '100%',
        maxWidth: 480,
        maxHeight: '90%',
        zIndex: 10,
    },
    scoreButtonDisabled: {
        opacity: 0.6,
    },
    savedRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    todayCompletedSection: {
        marginTop: 6,
    },
});

