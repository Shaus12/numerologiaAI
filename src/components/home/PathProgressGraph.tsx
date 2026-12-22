import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Activity, TrendingUp, Sparkles, X, Calendar, ChevronRight } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';

import { usePathStore, type PathCheckIn } from '../../../store/pathStore';
import { CHECK_IN_QUESTIONS, PATH_STAGES } from '../../data/pathSkeletons';
import { useSettings } from '../../context/SettingsContext';

const { width: SCREEN_W } = Dimensions.get('window');

interface PathProgressGraphProps {
    onClose?: () => void;
    isModal?: boolean;
}

export const PathProgressGraph: React.FC<PathProgressGraphProps> = ({ onClose, isModal = false }) => {
    const navigation = useNavigation<any>();
    const { t, isRTL } = useSettings();
    const branch = usePathStore((s) => s.branch);
    const currentDay = usePathStore((s) => s.currentDay);
    const completedDays = usePathStore((s) => s.completedDays);
    const checkIns = usePathStore((s) => s.checkIns);

    const [selectedDay, setSelectedDay] = useState<number | null>(
        completedDays.length > 0 ? completedDays[completedDays.length - 1] : currentDay
    );

    if (!branch) return null;

    // Check-in question / metric name
    const qInfo = CHECK_IN_QUESTIONS[branch];
    const metricTitle = (qInfo && t(qInfo.key)) || qInfo?.defaultQuestion || 'Daily check-in';

    // Calculate analytics
    const completedCheckIns = Object.values(checkIns) as PathCheckIn[];
    const validScores = completedCheckIns.filter((ci) => typeof ci?.score === 'number' && ci.score > 0);
    const avgScore =
        validScores.length > 0
            ? (validScores.reduce((acc, ci) => acc + ci.score, 0) / validScores.length).toFixed(1)
            : '-';

    // Selected day details
    const activeCheckIn = selectedDay != null ? (checkIns[selectedDay] as PathCheckIn | undefined) : undefined;

    return (
        <View style={[styles.container, isModal && styles.modalContainer]}>
            <LinearGradient
                colors={['rgba(24, 18, 48, 0.98)', 'rgba(14, 10, 32, 0.99)']}
                style={[styles.gradient, isModal && styles.modalGradient]}
            >
                <ScrollView
                    bounces={false}
                    showsVerticalScrollIndicator={false}
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollBody}
                >
                    {/* Header */}
                    <View style={[styles.headerRow, isRTL && styles.rowRtl]}>
                        <View style={[styles.headerTitleWrap, isRTL && styles.rowRtl]}>
                            <View style={styles.iconCircle}>
                                <Activity size={16} color="#d4af37" />
                            </View>
                            <View>
                                <Text style={[styles.title, isRTL && styles.textRtl]}>
                                    {t('pathProgressGraphTitle') || 'Your progress'}
                                </Text>
                                <Text style={[styles.subtitle, isRTL && styles.textRtl]} numberOfLines={1}>
                                    {metricTitle}
                                </Text>
                            </View>
                        </View>

                        {onClose ? (
                            <TouchableOpacity
                                style={styles.closeBtn}
                                onPress={onClose}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                accessibilityRole="button"
                                accessibilityLabel={t('close') || 'Close'}
                            >
                                <X size={18} color="rgba(255, 255, 255, 0.7)" />
                            </TouchableOpacity>
                        ) : null}
                    </View>

                    {/* Key Metrics Summary Cards */}
                    <View style={[styles.statsRow, isRTL && styles.rowRtl]}>
                        <View style={styles.statCard}>
                            <Text style={styles.statLabel}>{t('pathProgressGraphAvg') || 'Avg Score'}</Text>
                            <Text style={styles.statValue}>{avgScore} <Text style={styles.statMax}>/ 5</Text></Text>
                        </View>

                        <View style={styles.statCard}>
                            <Text style={styles.statLabel}>{t('completed') || 'Completed'}</Text>
                            <Text style={styles.statValue}>{completedDays.length} <Text style={styles.statMax}>/ 30</Text></Text>
                        </View>

                        <View style={styles.statCard}>
                            <Text style={styles.statLabel}>{t('currentStage') || 'Current Stage'}</Text>
                            <Text style={styles.statValueSmall}>
                                {currentDay <= 7
                                    ? 'Clarity'
                                    : currentDay <= 14
                                    ? 'Release'
                                    : currentDay <= 21
                                    ? 'Action'
                                    : 'Integration'}
                            </Text>
                        </View>
                    </View>

                    {/* 30-Day Score Bar Chart */}
                    <View style={styles.chartContainer}>
                        {/* Y-axis markers */}
                        <View style={styles.yAxisLabels}>
                            <Text style={styles.yAxisText}>5</Text>
                            <Text style={styles.yAxisText}>3</Text>
                            <Text style={styles.yAxisText}>1</Text>
                        </View>

                        {/* Bars scroll view for full 30 days */}
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.barsScrollContent}
                        >
                            {Array.from({ length: 30 }, (_, i) => i + 1).map((dayNum) => {
                                const isPastOrToday = dayNum <= currentDay;
                                const isCurrent = dayNum === currentDay;
                                const isDone = completedDays.includes(dayNum);
                                const dayCheckIn = checkIns[dayNum] as PathCheckIn | undefined;
                                const dayScore = dayCheckIn?.score ?? 0;
                                const isSelected = selectedDay === dayNum;

                                // Height calculation: max 100px for score 5, min 14px for score 1, 6px placeholder for empty
                                const barHeight = dayScore > 0 ? (dayScore / 5) * 90 + 10 : 8;

                                return (
                                    <TouchableOpacity
                                        key={dayNum}
                                        style={[styles.barColumn, isSelected && styles.barColumnSelected]}
                                        onPress={() => setSelectedDay(dayNum)}
                                        activeOpacity={0.75}
                                    >
                                        {/* Bar visual */}
                                        <View style={styles.barSlot}>
                                            {dayScore > 0 ? (
                                                <LinearGradient
                                                    colors={
                                                        isSelected
                                                            ? ['#fef08a', '#f59e0b', '#d4af37']
                                                            : ['#f59e0b', '#d4af37', '#927218']
                                                    }
                                                    style={[
                                                        styles.filledBar,
                                                        { height: barHeight },
                                                        isSelected && styles.filledBarActive,
                                                    ]}
                                                />
                                            ) : (
                                                <View
                                                    style={[
                                                        styles.emptyBar,
                                                        isPastOrToday && styles.emptyBarPast,
                                                        isCurrent && styles.emptyBarCurrent,
                                                    ]}
                                                />
                                            )}
                                        </View>

                                        {/* Day Number Label */}
                                        <Text
                                            style={[
                                                styles.dayLabel,
                                                isCurrent && styles.dayLabelCurrent,
                                                isSelected && styles.dayLabelSelected,
                                            ]}
                                        >
                                            {dayNum}
                                        </Text>

                                        {/* Stage Indicator Dot */}
                                        <View
                                            style={[
                                                styles.stageDot,
                                                dayNum === 7 && styles.stageDotBreak,
                                                dayNum === 14 && styles.stageDotBreak,
                                                dayNum === 21 && styles.stageDotBreak,
                                            ]}
                                        />
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    </View>

                    {/* Selected Day Detail Card */}
                    {selectedDay != null ? (
                        <View style={styles.detailCard}>
                            <View style={[styles.detailHeaderRow, isRTL && styles.rowRtl]}>
                                <View style={styles.detailDayBadge}>
                                    <Calendar size={13} color="#fef08a" style={{ marginRight: 5 }} />
                                    <Text style={styles.detailDayText}>{(t('step') || 'Step')} {selectedDay}</Text>
                                </View>

                                {activeCheckIn?.score != null ? (
                                    <View style={styles.detailScoreBadge}>
                                        <Text style={styles.detailScoreText}>
                                            Score: {activeCheckIn.score} / 5
                                        </Text>
                                    </View>
                                ) : (
                                    <Text style={styles.detailStatusText}>
                                        {selectedDay < currentDay
                                            ? 'No check-in recorded'
                                            : selectedDay === currentDay
                                            ? 'Today’s active step'
                                            : 'Upcoming step'}
                                    </Text>
                                )}
                            </View>

                            {/* Step Answer */}
                            {activeCheckIn?.stepAnswer ? (
                                <View style={styles.detailAnswerBox}>
                                    <Text style={[styles.detailAnswerLabel, isRTL && styles.textRtl]}>
                                        {t('pathStepAnswerLabel') || 'Your answer'}:
                                    </Text>
                                    <Text style={[styles.detailAnswerText, isRTL && styles.textRtl]}>
                                        “{activeCheckIn.stepAnswer}”
                                    </Text>
                                </View>
                            ) : null}

                            {/* Optional Note / Reflection */}
                            {activeCheckIn?.text ? (
                                <Text style={[styles.detailReflectionText, isRTL && styles.textRtl]}>
                                    {activeCheckIn?.stepAnswer ? `${t('pathCheckInNoteLabel') || 'Note'}: ` : ''}“{activeCheckIn.text}”
                                </Text>
                            ) : null}

                            {/* Milestone Insight Link if selected day is a completed milestone */}
                            {[3, 7, 14, 21, 30].includes(selectedDay) && completedDays.includes(selectedDay) ? (
                                <TouchableOpacity
                                    style={styles.detailMilestoneBtn}
                                    onPress={() => {
                                        onClose?.();
                                        navigation.navigate('Milestone', { day: selectedDay });
                                    }}
                                    activeOpacity={0.8}
                                >
                                    <Sparkles size={12} color="#1c1636" style={{ marginRight: 5 }} />
                                    <Text style={styles.detailMilestoneBtnText}>
                                        {selectedDay === 3
                                            ? t('pathDay3MilestoneTitle') || 'View First Insight'
                                            : selectedDay === 30
                                            ? t('pathDay30ComparisonTitle') || 'View 30-Day Synthesis'
                                            : t('pathReviewDayTitle') || 'View Week Review'}
                                    </Text>
                                    <ChevronRight size={13} color="#1c1636" style={{ marginLeft: 3 }} />
                                </TouchableOpacity>
                            ) : null}
                        </View>
                    ) : null}
                </ScrollView>
            </LinearGradient>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        borderRadius: 22,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.35)',
        marginVertical: 8,
    },
    modalContainer: {
        marginHorizontal: 0,
        marginVertical: 0,
        maxHeight: '100%',
        width: '100%',
    },
    gradient: {
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 16,
    },
    modalGradient: {
        maxHeight: '100%',
    },
    scrollView: {
        flexShrink: 1,
    },
    scrollBody: {
        paddingBottom: 16,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
    },
    headerTitleWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    rowRtl: {
        flexDirection: 'row-reverse',
    },
    textRtl: {
        textAlign: 'right',
    },
    iconCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(212, 175, 55, 0.16)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    title: {
        fontSize: 15,
        fontWeight: '700',
        color: '#ffffff',
        letterSpacing: 0.3,
    },
    subtitle: {
        fontSize: 12,
        color: 'rgba(254, 243, 199, 0.75)',
        marginTop: 1,
    },
    closeBtn: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    statCard: {
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 12,
        paddingVertical: 10,
        paddingHorizontal: 8,
        alignItems: 'center',
        marginHorizontal: 3,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.07)',
    },
    statLabel: {
        fontSize: 10,
        fontWeight: '600',
        color: 'rgba(255, 255, 255, 0.55)',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 4,
    },
    statValue: {
        fontSize: 16,
        fontWeight: '700',
        color: '#fef08a',
    },
    statValueSmall: {
        fontSize: 13,
        fontWeight: '700',
        color: '#d4af37',
    },
    statMax: {
        fontSize: 11,
        color: 'rgba(255, 255, 255, 0.45)',
        fontWeight: '400',
    },
    chartContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        height: 154,
        backgroundColor: 'rgba(0, 0, 0, 0.28)',
        borderRadius: 16,
        paddingTop: 12,
        paddingBottom: 10,
        paddingHorizontal: 6,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.07)',
        marginBottom: 14,
    },
    yAxisLabels: {
        justifyContent: 'space-between',
        height: 100,
        paddingRight: 6,
        borderRightWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        marginBottom: 23,
    },
    yAxisText: {
        fontSize: 9.5,
        fontWeight: '600',
        color: 'rgba(255, 255, 255, 0.4)',
    },
    barsScrollContent: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: 6,
    },
    barColumn: {
        width: 22,
        alignItems: 'center',
        marginHorizontal: 3,
        paddingVertical: 2,
    },
    barColumnSelected: {
        backgroundColor: 'rgba(212, 175, 55, 0.14)',
        borderRadius: 10,
    },
    barSlot: {
        height: 100,
        justifyContent: 'flex-end',
        alignItems: 'center',
        width: 14,
    },
    filledBar: {
        width: 10,
        borderRadius: 5,
        shadowColor: '#d4af37',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.5,
        shadowRadius: 4,
        elevation: 3,
    },
    filledBarActive: {
        width: 13,
        borderRadius: 6.5,
        shadowOpacity: 0.85,
        shadowRadius: 6,
    },
    emptyBar: {
        width: 6,
        height: 8,
        borderRadius: 3,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
    },
    emptyBarPast: {
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
    },
    emptyBarCurrent: {
        backgroundColor: 'rgba(212, 175, 55, 0.4)',
        borderWidth: 1,
        borderColor: '#fef08a',
        height: 12,
    },
    dayLabel: {
        fontSize: 9.5,
        fontWeight: '600',
        color: 'rgba(255, 255, 255, 0.45)',
        marginTop: 5,
        lineHeight: 14,
    },
    dayLabelCurrent: {
        color: '#fef08a',
        fontWeight: '700',
    },
    dayLabelSelected: {
        color: '#d4af37',
        fontWeight: '700',
    },
    stageDot: {
        width: 3,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: 'transparent',
        marginTop: 3,
    },
    stageDotBreak: {
        backgroundColor: '#d4af37',
    },
    detailCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 16,
        padding: 14,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.25)',
        marginTop: 2,
        marginBottom: 6,
    },
    detailHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    detailDayBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(212, 175, 55, 0.18)',
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
    },
    detailDayText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#fef08a',
        lineHeight: 16,
    },
    detailScoreBadge: {
        backgroundColor: 'rgba(245, 158, 11, 0.22)',
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(245, 158, 11, 0.35)',
    },
    detailScoreText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#fef08a',
        lineHeight: 16,
    },
    detailStatusText: {
        fontSize: 11.5,
        color: 'rgba(255, 255, 255, 0.45)',
        fontStyle: 'italic',
    },
    detailAnswerBox: {
        marginTop: 10,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.08)',
    },
    detailAnswerLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: '#fef08a',
        marginBottom: 3,
    },
    detailAnswerText: {
        fontSize: 13,
        lineHeight: 18,
        color: '#ffffff',
        fontStyle: 'italic',
    },
    detailReflectionText: {
        fontSize: 12.5,
        lineHeight: 18,
        color: 'rgba(254, 243, 199, 0.9)',
        fontStyle: 'italic',
        marginTop: 8,
    },
    detailMilestoneBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#d4af37',
        borderRadius: 12,
        paddingVertical: 7,
        paddingHorizontal: 12,
        marginTop: 10,
    },
    detailMilestoneBtnText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#1a1435',
        letterSpacing: 0.2,
    },
});
