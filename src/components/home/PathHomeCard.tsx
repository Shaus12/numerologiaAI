import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Compass, CheckCircle2, Lock, ChevronRight, Sparkles, Activity, Wrench } from 'lucide-react-native';

import { useNavigation } from '@react-navigation/native';
import { useRevenueCat } from '../../context/RevenueCatContext';
import { usePathStore } from '../../../store/pathStore';
import { getPathStep, getStageForDay, PATH_STAGES } from '../../data/pathSkeletons';
import { useSettings } from '../../context/SettingsContext';
import { useUser } from '../../context/UserContext';
import {
    getOrFetchPersonalizedPathStep,
    type PersonalizedPathStep,
} from '../../utils/pathPersonalizationStorage';
import { PathProgressGraph } from './PathProgressGraph';
import { PathDebugModal } from '../dev/PathDebugModal';
import { Colors } from '../../constants/Colors';

const { width: SCREEN_W } = Dimensions.get('window');

interface PathHomeCardProps {
    onPress: () => void;
}

export const PathHomeCard: React.FC<PathHomeCardProps> = ({ onPress }) => {
    const { t, isRTL, language } = useSettings();
    const { userProfile, numerologyResults } = useUser();
    const { isPro } = useRevenueCat();
    const navigation = useNavigation<any>();

    const isStarted = usePathStore((s) => s.isStarted);
    const branch = usePathStore((s) => s.branch);
    const currentDay = usePathStore((s) => s.currentDay);
    const completedDays = usePathStore((s) => s.completedDays);
    const isNextStepLockedUntilTomorrow = usePathStore((s) => s.isNextStepLockedUntilTomorrow);

    const [personalized, setPersonalized] = useState<PersonalizedPathStep | null>(null);
    const [showGraphModal, setShowGraphModal] = useState<boolean>(false);
    const [showDevModal, setShowDevModal] = useState<boolean>(false);

    const handleOpenPaywall = () => {
        const parent = navigation.getParent();
        if (parent) {
            parent.navigate('Paywall');
        } else {
            navigation.navigate('Paywall');
        }
    };

    useEffect(() => {
        let isMounted = true;
        // Don't call AI for non-Pro users or if not started
        if (!isStarted || !branch || !isPro) return;

        const currentStep = getPathStep(branch, currentDay);
        const fixedTitle = currentStep ? (t(currentStep.titleKey) || currentStep.title) : `Day ${currentDay}`;
        const fixedIntent = currentStep ? (t(currentStep.intentKey) || currentStep.intent) : '';

        getOrFetchPersonalizedPathStep({
            day: currentDay,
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
    }, [isStarted, branch, currentDay, language, isPro, userProfile?.birthdate, numerologyResults?.lifePath]);

    if (!isStarted || !branch) {
        return null;
    }

    const step = getPathStep(branch, currentDay);
    const stageId = getStageForDay(currentDay);
    const stageInfo = PATH_STAGES[stageId];
    const stageName = t(stageInfo.nameKey) || stageInfo.defaultName;

    const isTodayDone = isNextStepLockedUntilTomorrow();
    const lastCompletedStep = completedDays.length > 0 ? Math.max(...completedDays) : 1;
    // Progress calculation based on completed steps out of 30
    const progressPercent = Math.min(100, Math.max(3, (completedDays.length / 30) * 100));

    const stepTitle = step ? t(step.titleKey) || step.title : '';
    const baseIntent = step ? t(step.intentKey) || step.intent : '';
    const stepIntent = personalized?.step || baseIntent;

    const handleCardPress = () => {
        if (!isPro) {
            handleOpenPaywall();
            return;
        }
        if (isTodayDone) {
            const parent = navigation.getParent();
            if (parent) {
                parent.navigate('PathStep', { day: lastCompletedStep });
            } else {
                navigation.navigate('PathStep', { day: lastCompletedStep });
            }
            return;
        }
        onPress();
    };

    return (
        <>
            <TouchableOpacity
                style={styles.container}
                activeOpacity={0.88}
                onPress={handleCardPress}
                accessibilityRole="button"
                accessibilityLabel={
                    !isPro
                        ? (t('pathLockedStepWaitingTemplate') || 'Step {{step}} of {{total}} is waiting')
                              .replace('{{step}}', String(currentDay))
                              .replace('{{total}}', '30')
                        : isTodayDone
                        ? (t('pathStepOfThirtyCompletedTemplate') || 'Step {{step}} of {{total}} completed')
                              .replace('{{step}}', String(lastCompletedStep))
                              .replace('{{total}}', '30')
                        : `${stepTitle}, ${(t('pathStepOfThirtyTemplate') || t('pathDayOfThirtyTemplate') || 'Step {{day}} of {{total}}')
                              .replace('{{day}}', String(currentDay))
                              .replace('{{total}}', '30')}`
                }
            >
                <LinearGradient
                    colors={['rgba(28, 22, 54, 0.95)', 'rgba(18, 14, 38, 0.98)']}
                    style={styles.gradient}
                >
                    {/* Header row: Day indicator + Progress Icon Button (wraps if needed) */}
                    <View style={[styles.headerRow, isRTL && styles.rowRtl]}>
                        <View style={[!isPro ? styles.dayBadgeLocked : styles.dayBadge, isRTL && styles.rowRtl]}>
                            {!isPro ? (
                                <Lock size={13} color="#fef08a" style={styles.badgeIcon} />
                            ) : isTodayDone ? (
                                <CheckCircle2 size={14} color="#d4af37" style={styles.badgeIcon} />
                            ) : (
                                <Compass size={14} color="#d4af37" style={styles.badgeIcon} />
                            )}
                            <Text style={!isPro ? styles.dayBadgeLockedText : styles.dayBadgeText}>
                                {!isPro
                                    ? (t('pathStepOfThirtyTemplate') || t('pathDayOfThirtyTemplate') || `STEP {{day}} OF {{total}}`)
                                          .replace('{{day}}', String(currentDay))
                                          .replace('{{total}}', '30')
                                    : isTodayDone
                                    ? (t('pathStepOfThirtyCompletedTemplate') || `STEP {{step}} OF {{total}} COMPLETED`)
                                          .replace('{{step}}', String(lastCompletedStep))
                                          .replace('{{total}}', '30')
                                    : (t('pathStepOfThirtyTemplate') || t('pathDayOfThirtyTemplate') || `STEP {{day}} OF {{total}}`)
                                          .replace('{{day}}', String(currentDay))
                                          .replace('{{total}}', '30')}
                            </Text>
                        </View>

                        {/* Header action buttons */}
                        <View style={[styles.headerButtonsRow, isRTL && styles.rowRtl]}>
                            {/* Progress Graph Icon Button */}
                            <TouchableOpacity
                                style={[styles.progressIconButton, isRTL && styles.rowRtl]}
                                onPress={(e) => {
                                    e.stopPropagation();
                                    setShowGraphModal(true);
                                }}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                accessibilityRole="button"
                                accessibilityLabel={t('pathProgressGraphTitle') || 'Your progress'}
                            >
                                <Activity size={14} color="#fef08a" />
                            </TouchableOpacity>

                            {/* Dev-only Debug Panel Trigger: completely excluded in production / TestFlight builds */}
                            {__DEV__ ? (
                                <TouchableOpacity
                                    style={[styles.devIconButton, isRTL && styles.rowRtl]}
                                    onPress={(e) => {
                                        e.stopPropagation();
                                        setShowDevModal(true);
                                    }}
                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                    accessibilityRole="button"
                                    accessibilityLabel="Dev Debug Panel"
                                >
                                    <Wrench size={13} color="#f59e0b" />
                                </TouchableOpacity>
                            ) : null}
                        </View>
                    </View>

                    {/* Main Body */}
                    {!isPro ? (
                        <View style={styles.contentLocked}>
                            <Text style={[styles.lockedTitle, isRTL && styles.textRtl]}>
                                {(t('pathLockedStepWaitingTemplate') || 'Step {{step}} of {{total}} is waiting')
                                    .replace('{{step}}', String(currentDay))
                                    .replace('{{total}}', '30')}
                            </Text>
                            <Text style={[styles.lockedSub, isRTL && styles.textRtl]}>
                                {completedDays.length >= 3
                                    ? (t('pathLockedProgressWithInsight') || "You've completed {{count}} steps and unlocked your first insight")
                                          .replace('{{count}}', String(completedDays.length))
                                    : (t('pathLockedProgressCount') || "You've completed {{count}} steps on your path")
                                          .replace('{{count}}', String(completedDays.length))}
                            </Text>
                            <TouchableOpacity
                                style={styles.lockedCtaBtn}
                                onPress={handleOpenPaywall}
                                activeOpacity={0.85}
                            >
                                <LinearGradient
                                    colors={['#f59e0b', '#d4af37', '#927218']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.lockedCtaGradient}
                                >
                                    <Sparkles size={14} color="#1a1435" style={{ marginRight: 6 }} />
                                    <Text style={styles.lockedCtaText}>
                                        {t('pathContinueMyPath') || 'Continue my path'}
                                    </Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    ) : isTodayDone ? (
                        <View style={styles.contentDone}>
                            <View style={[styles.doneTitleRow, isRTL && styles.rowRtl]}>
                                <View style={styles.lockIconWrap}>
                                    <Lock size={15} color="#d4af37" />
                                </View>
                                <Text style={[styles.unlocksTomorrowText, isRTL && styles.textRtl]}>
                                    {t('pathNextStepUnlocksTomorrow')}
                                </Text>
                            </View>
                            <Text style={[styles.doneSubText, isRTL && styles.textRtl]} numberOfLines={2}>
                                {(t('pathStepCompletedSubtitle') || `Step {{step}} completed • Tap to view your answer`)
                                    .replace('{{step}}', String(lastCompletedStep))
                                    .replace('{{day}}', String(lastCompletedStep))}
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.contentActive}>
                            <Text style={[styles.actionPreHeader, isRTL && styles.textRtl]}>
                                {t('dailyActionGuideAction')}
                            </Text>
                            <Text style={[styles.stepTitle, isRTL && styles.textRtl]} numberOfLines={2}>
                                {stepTitle}
                            </Text>
                            <Text style={[styles.stepIntent, isRTL && styles.textRtl]} numberOfLines={2}>
                                {stepIntent}
                            </Text>
                        </View>
                    )}

                    {/* Progress Bar & Footer */}
                    <View style={styles.footerSection}>
                        <View style={styles.progressTrack}>
                            <LinearGradient
                                colors={['#f59e0b', '#d4af37', '#fef08a']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={[styles.progressBar, { width: `${progressPercent}%` }]}
                            />
                        </View>

                        <View style={[styles.footerRow, isRTL && styles.rowRtl]}>
                            <Text style={styles.progressLabel}>
                                {completedDays.length} / 30 {t('completed') || 'completed'}
                            </Text>
                            <View style={[styles.tapCta, isRTL && styles.rowRtl]}>
                                <Text style={styles.tapCtaText}>
                                    {!isPro
                                        ? (t('pathContinueMyPath') || 'Continue')
                                        : isTodayDone
                                        ? (t('viewStep') || 'View')
                                        : (t('startStep') || 'Begin Step')}
                                </Text>
                                <ChevronRight
                                    size={14}
                                    color="#d4af37"
                                    style={isRTL ? { transform: [{ rotate: '180deg' }] } : undefined}
                                />
                            </View>
                        </View>
                    </View>
                </LinearGradient>
            </TouchableOpacity>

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
                />
            ) : null}
        </>
    );
};

const styles = StyleSheet.create({
    container: {
        marginHorizontal: 16,
        marginTop: 6,
        marginBottom: 16,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.35)',
        shadowColor: '#d4af37',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.16,
        shadowRadius: 10,
        elevation: 6,
        overflow: 'hidden',
    },
    gradient: {
        paddingHorizontal: 18,
        paddingTop: 16,
        paddingBottom: 14,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 12,
    },
    headerButtonsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    progressIconButton: {
        width: 28,
        height: 28,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(212, 175, 55, 0.16)',
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
    },
    devIconButton: {
        width: 28,
        height: 28,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(245, 158, 11, 0.18)',
        borderWidth: 1,
        borderColor: 'rgba(245, 158, 11, 0.45)',
    },
    rowRtl: {
        flexDirection: 'row-reverse',
    },
    textRtl: {
        textAlign: 'right',
    },
    dayBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(212, 175, 55, 0.12)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.28)',
    },
    badgeIcon: {
        marginRight: 6,
    },
    dayBadgeText: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1,
        color: '#fef08a',
        textTransform: 'uppercase',
    },
    dayBadgeLocked: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(212, 175, 55, 0.16)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.4)',
    },
    dayBadgeLockedText: {
        fontSize: 11,
        fontWeight: '800',
        color: '#fef08a',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
    },
    contentLocked: {
        marginBottom: 14,
    },
    lockedTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#ffffff',
        letterSpacing: 0.2,
        marginBottom: 4,
    },
    lockedSub: {
        fontSize: 13,
        lineHeight: 18,
        color: 'rgba(254, 240, 138, 0.85)',
        marginBottom: 12,
    },
    lockedCtaBtn: {
        borderRadius: 14,
        overflow: 'hidden',
        marginTop: 2,
    },
    lockedCtaGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        paddingHorizontal: 16,
    },
    lockedCtaText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1a1435',
        letterSpacing: 0.3,
    },
    stageBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
    },
    stageIcon: {
        marginRight: 4,
    },
    stageBadgeText: {
        fontSize: 11,
        fontWeight: '600',
        color: 'rgba(254, 243, 199, 0.9)',
        letterSpacing: 0.5,
    },
    contentActive: {
        marginBottom: 14,
    },
    actionPreHeader: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1.2,
        color: '#f59e0b',
        textTransform: 'uppercase',
        marginBottom: 4,
    },
    stepTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#ffffff',
        lineHeight: 24,
        marginBottom: 6,
        letterSpacing: 0.2,
    },
    stepIntent: {
        fontSize: 13.5,
        color: 'rgba(254, 243, 199, 0.82)',
        lineHeight: 19,
    },
    contentDone: {
        marginBottom: 14,
        paddingVertical: 4,
    },
    doneTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    lockIconWrap: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: 'rgba(212, 175, 55, 0.16)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
    },
    unlocksTomorrowText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#fef08a',
        letterSpacing: 0.2,
    },
    doneSubText: {
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.65)',
        lineHeight: 18,
        marginLeft: 34,
    },
    footerSection: {
        marginTop: 2,
    },
    progressTrack: {
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255, 255, 255, 0.12)',
        overflow: 'hidden',
        marginBottom: 8,
    },
    progressBar: {
        height: '100%',
        borderRadius: 2,
    },
    footerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    progressLabel: {
        fontSize: 11,
        fontWeight: '500',
        color: 'rgba(255, 255, 255, 0.55)',
    },
    tapCta: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    tapCtaText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#d4af37',
        marginRight: 2,
    },
    headerRightGroup: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    trajectoryPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(212, 175, 55, 0.16)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
        marginRight: 6,
    },
    trajectoryIcon: {
        marginRight: 4,
    },
    trajectoryPillText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#fef08a',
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
});
