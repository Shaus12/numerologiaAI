import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    ScrollView,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
    X,
    FastForward,
    Sun,
    RotateCcw,
    Sparkles,
    CheckCircle2,
    Lock,
    Unlock,
    Compass,
    Layers,
} from 'lucide-react-native';

import { usePathStore, type PathBranch } from '../../../store/pathStore';
import {
    devJumpToStep,
    devSimulateTomorrow,
    devFillRealisticHistory,
    devFillAllThirtyDays,
    devResetPath,
    devSwitchBranch,
    devClearMilestones,
} from '../../utils/pathDevHelpers';

interface PathDebugModalProps {
    visible: boolean;
    onClose: () => void;
    onStepChanged?: (newDay: number) => void;
}

const BRANCHES: { id: PathBranch; label: string }[] = [
    { id: 'career', label: 'Career' },
    { id: 'growth', label: 'Growth' },
    { id: 'love_single', label: 'Love (Single)' },
    { id: 'love_rel', label: 'Love (Rel)' },
    { id: 'wellness', label: 'Wellness' },
];

const PRESETS = [
    { day: 1, label: 'Day 1 (Start)' },
    { day: 3, label: 'Day 3 (Milestone)' },
    { day: 7, label: 'Day 7 (Week 1)' },
    { day: 14, label: 'Day 14 (Week 2)' },
    { day: 21, label: 'Day 21 (Week 3)' },
    { day: 30, label: 'Day 30 (Cycle Close)' },
];

export const PathDebugModal: React.FC<PathDebugModalProps> = ({
    visible,
    onClose,
    onStepChanged,
}) => {
    // Hidden in production builds
    if (!__DEV__) return null;

    const branch = usePathStore((s) => s.branch) || 'growth';
    const currentDay = usePathStore((s) => s.currentDay);
    const completedDays = usePathStore((s) => s.completedDays);
    const isLocked = usePathStore((s) => s.isNextStepLockedUntilTomorrow());
    const isCompleted = usePathStore((s) => s.isCompleted);

    const [feedback, setFeedback] = useState<string | null>(null);

    const showFeedback = (msg: string) => {
        setFeedback(msg);
        setTimeout(() => setFeedback(null), 2500);
    };

    const handleJump = (day: number) => {
        devJumpToStep(day);
        onStepChanged?.(day);
        showFeedback(`Jumped to Step ${day}`);
    };

    const handleSimulateTomorrow = () => {
        devSimulateTomorrow();
        showFeedback(`Simulated tomorrow: Step ${currentDay} is now unlocked!`);
    };

    const handleFillHistory = (targetDay: number) => {
        devFillRealisticHistory(targetDay, branch);
        onStepChanged?.(targetDay);
        showFeedback(`Filled realistic history for Days 1–${targetDay - 1}. Step ${targetDay} unlocked!`);
    };

    const handleFillAll = () => {
        devFillAllThirtyDays(branch);
        onStepChanged?.(30);
        showFeedback(`Populated all 30 days. Path completed!`);
    };

    const handleReset = () => {
        Alert.alert(
            'Reset Path',
            'Reset path to Day 1 with empty history?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Reset',
                    style: 'destructive',
                    onPress: () => {
                        devResetPath(branch);
                        onStepChanged?.(1);
                        showFeedback(`Path reset to Day 1 (${branch})`);
                    },
                },
            ]
        );
    };

    const handleSwitchBranch = (newBranch: PathBranch) => {
        devSwitchBranch(newBranch);
        showFeedback(`Switched branch to ${newBranch}`);
    };

    const handleClearMilestones = () => {
        devClearMilestones();
        showFeedback('Cleared cached milestones! Insights will regenerate.');
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent
            onRequestClose={onClose}
        >
            <SafeAreaView style={styles.backdrop} edges={['top', 'bottom']}>
                <View style={styles.modalCard}>
                    {/* Header */}
                    <View style={styles.headerRow}>
                        <View style={styles.titleWrap}>
                            <View style={styles.devBadge}>
                                <Text style={styles.devBadgeText}>DEV ONLY</Text>
                            </View>
                            <Text style={styles.headerTitle}>Path Simulator</Text>
                        </View>
                        <TouchableOpacity
                            style={styles.closeBtn}
                            onPress={onClose}
                            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        >
                            <X size={20} color="#fef08a" />
                        </TouchableOpacity>
                    </View>

                    {/* Feedback Toast */}
                    {feedback ? (
                        <View style={styles.feedbackToast}>
                            <Sparkles size={14} color="#1c1636" style={{ marginRight: 6 }} />
                            <Text style={styles.feedbackText}>{feedback}</Text>
                        </View>
                    ) : null}

                    <ScrollView
                        style={styles.scroll}
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                    >
                        {/* Status Summary Card */}
                        <LinearGradient
                            colors={['rgba(212, 175, 55, 0.16)', 'rgba(212, 175, 55, 0.04)']}
                            style={styles.statusCard}
                        >
                            <View style={styles.statusRow}>
                                <Text style={styles.statusLabel}>Current Step:</Text>
                                <Text style={styles.statusValue}>
                                    Step {currentDay} of 30 {isCompleted ? '(Completed)' : ''}
                                </Text>
                            </View>
                            <View style={styles.statusRow}>
                                <Text style={styles.statusLabel}>Completed Steps:</Text>
                                <Text style={styles.statusValue}>
                                    {completedDays.length} / 30
                                </Text>
                            </View>
                            <View style={styles.statusRow}>
                                <Text style={styles.statusLabel}>Today's Lock:</Text>
                                <View style={styles.lockBadge}>
                                    {isLocked ? (
                                        <>
                                            <Lock size={12} color="#fca5a5" style={{ marginRight: 4 }} />
                                            <Text style={styles.lockTextLocked}>Locked until tomorrow</Text>
                                        </>
                                    ) : (
                                        <>
                                            <Unlock size={12} color="#86efac" style={{ marginRight: 4 }} />
                                            <Text style={styles.lockTextUnlocked}>Unlocked / Ready</Text>
                                        </>
                                    )}
                                </View>
                            </View>

                            {/* Branch Selector Chips */}
                            <Text style={styles.branchSectionTitle}>Active Branch:</Text>
                            <View style={styles.branchChipsRow}>
                                {BRANCHES.map((b) => {
                                    const isSelected = branch === b.id;
                                    return (
                                        <TouchableOpacity
                                            key={b.id}
                                            style={[
                                                styles.branchChip,
                                                isSelected && styles.branchChipSelected,
                                            ]}
                                            onPress={() => handleSwitchBranch(b.id)}
                                        >
                                            <Text
                                                style={[
                                                    styles.branchChipText,
                                                    isSelected && styles.branchChipTextSelected,
                                                ]}
                                            >
                                                {b.label}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        </LinearGradient>

                        {/* Action 1: Simulate Tomorrow */}
                        <Text style={styles.sectionHeader}>1. UNLOCK STEP</Text>
                        <TouchableOpacity
                            style={styles.actionBtnPrimary}
                            activeOpacity={0.85}
                            onPress={handleSimulateTomorrow}
                        >
                            <LinearGradient
                                colors={['#f59e0b', '#d4af37']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.actionBtnGradient}
                            >
                                <Sun size={18} color="#1c1636" style={{ marginRight: 8 }} />
                                <Text style={styles.actionBtnPrimaryText}>
                                    Simulate Tomorrow (Unlock Next Step)
                                </Text>
                            </LinearGradient>
                        </TouchableOpacity>

                        {/* Action 2: Jump & Fill History (Presets) */}
                        <Text style={styles.sectionHeader}>2. JUMP & FILL REALISTIC HISTORY</Text>
                        <Text style={styles.sectionSub}>
                            Jumps to a milestone and populates realistic step answers, check-ins, and scores for all prior days.
                        </Text>
                        <View style={styles.presetsGrid}>
                            {PRESETS.map((p) => (
                                <TouchableOpacity
                                    key={p.day}
                                    style={[
                                        styles.presetBtn,
                                        currentDay === p.day && styles.presetBtnActive,
                                    ]}
                                    onPress={() => handleFillHistory(p.day)}
                                >
                                    <Sparkles size={13} color="#fef08a" style={{ marginRight: 6 }} />
                                    <Text style={styles.presetBtnText}>{p.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {/* Action 3: Jump to Any Step (1–30) */}
                        <Text style={styles.sectionHeader}>3. JUMP TO ANY STEP (1–30)</Text>
                        <View style={styles.daysGrid}>
                            {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => {
                                const isCurrent = currentDay === d;
                                const isDone = completedDays.includes(d);
                                return (
                                    <TouchableOpacity
                                        key={d}
                                        style={[
                                            styles.dayChip,
                                            isCurrent && styles.dayChipCurrent,
                                            isDone && styles.dayChipDone,
                                        ]}
                                        onPress={() => handleJump(d)}
                                    >
                                        <Text
                                            style={[
                                                styles.dayChipText,
                                                isCurrent && styles.dayChipTextCurrent,
                                            ]}
                                        >
                                            {d}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        {/* Action 4: Mass Fill or Reset */}
                        <Text style={styles.sectionHeader}>4. QUICK BATCH ACTIONS</Text>
                        <View style={styles.batchRow}>
                            <TouchableOpacity
                                style={styles.batchBtn}
                                activeOpacity={0.8}
                                onPress={handleFillAll}
                            >
                                <CheckCircle2 size={16} color="#86efac" style={{ marginRight: 6 }} />
                                <Text style={styles.batchBtnText}>Fill All 30 Days</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.batchBtn, styles.batchBtnDanger]}
                                activeOpacity={0.8}
                                onPress={handleReset}
                            >
                                <RotateCcw size={16} color="#fca5a5" style={{ marginRight: 6 }} />
                                <Text style={styles.batchBtnDangerText}>Reset Path</Text>
                            </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                            style={[styles.batchBtn, styles.batchBtnMilestone, { marginTop: 10 }]}
                            activeOpacity={0.8}
                            onPress={handleClearMilestones}
                        >
                            <Sparkles size={16} color="#fef08a" style={{ marginRight: 6 }} />
                            <Text style={styles.batchBtnMilestoneText}>Clear Cached Milestones</Text>
                        </TouchableOpacity>

                        <View style={{ height: 30 }} />
                    </ScrollView>
                </View>
            </SafeAreaView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(5, 3, 15, 0.88)',
        justifyContent: 'flex-end',
    },
    modalCard: {
        flex: 1,
        maxHeight: '92%',
        backgroundColor: '#16112e',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.35)',
        paddingTop: 16,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    },
    titleWrap: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    devBadge: {
        backgroundColor: '#f59e0b',
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 6,
        marginRight: 8,
    },
    devBadgeText: {
        fontSize: 10,
        fontWeight: '900',
        color: '#1c1636',
        letterSpacing: 0.5,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#ffffff',
    },
    closeBtn: {
        padding: 6,
        borderRadius: 14,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
    },
    feedbackToast: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fef08a',
        paddingVertical: 8,
        paddingHorizontal: 16,
        marginHorizontal: 20,
        marginTop: 10,
        borderRadius: 10,
    },
    feedbackText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#1c1636',
    },
    scroll: {
        flex: 1,
    },
    scrollContent: {
        padding: 20,
    },
    statusCard: {
        borderRadius: 16,
        padding: 14,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.25)',
        marginBottom: 20,
    },
    statusRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    statusLabel: {
        fontSize: 13,
        color: 'rgba(255, 255, 255, 0.65)',
    },
    statusValue: {
        fontSize: 13,
        fontWeight: '700',
        color: '#ffffff',
    },
    lockBadge: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    lockTextLocked: {
        fontSize: 12,
        fontWeight: '600',
        color: '#fca5a5',
    },
    lockTextUnlocked: {
        fontSize: 12,
        fontWeight: '600',
        color: '#86efac',
    },
    branchSectionTitle: {
        fontSize: 11,
        fontWeight: '700',
        color: '#d4af37',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginTop: 8,
        marginBottom: 8,
    },
    branchChipsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    branchChip: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
    },
    branchChipSelected: {
        backgroundColor: '#d4af37',
        borderColor: '#fef08a',
    },
    branchChipText: {
        fontSize: 11,
        fontWeight: '600',
        color: 'rgba(255, 255, 255, 0.75)',
    },
    branchChipTextSelected: {
        color: '#1c1636',
        fontWeight: '700',
    },
    sectionHeader: {
        fontSize: 12,
        fontWeight: '800',
        color: '#d4af37',
        letterSpacing: 1,
        marginBottom: 8,
    },
    sectionSub: {
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.55)',
        lineHeight: 16,
        marginBottom: 12,
    },
    actionBtnPrimary: {
        borderRadius: 14,
        overflow: 'hidden',
        marginBottom: 20,
    },
    actionBtnGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 13,
        paddingHorizontal: 16,
    },
    actionBtnPrimaryText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1c1636',
        letterSpacing: 0.3,
    },
    presetsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 20,
    },
    presetBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 9,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.07)',
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
    },
    presetBtnActive: {
        backgroundColor: 'rgba(212, 175, 55, 0.25)',
        borderColor: '#fef08a',
    },
    presetBtnText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#ffffff',
    },
    daysGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginBottom: 20,
    },
    dayChip: {
        width: 38,
        height: 38,
        borderRadius: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayChipCurrent: {
        backgroundColor: '#d4af37',
        borderColor: '#fef08a',
    },
    dayChipDone: {
        borderColor: 'rgba(134, 239, 172, 0.5)',
    },
    dayChipText: {
        fontSize: 13,
        fontWeight: '600',
        color: 'rgba(255, 255, 255, 0.8)',
    },
    dayChipTextCurrent: {
        color: '#1c1636',
        fontWeight: '800',
    },
    batchRow: {
        flexDirection: 'row',
        gap: 10,
    },
    batchBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.15)',
    },
    batchBtnText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#86efac',
    },
    batchBtnDanger: {
        borderColor: 'rgba(244, 63, 94, 0.35)',
    },
    batchBtnDangerText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#fca5a5',
    },
    batchBtnMilestone: {
        borderColor: 'rgba(212, 175, 55, 0.4)',
        backgroundColor: 'rgba(212, 175, 55, 0.12)',
    },
    batchBtnMilestoneText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#fef08a',
    },
});
