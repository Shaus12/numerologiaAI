import React from 'react';
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
    Platform,
} from 'react-native';
import { X } from 'lucide-react-native';
import { Colors } from '../../constants/Colors';
import { MysticalText } from '../ui/MysticalText';
import { useSettings } from '../../context/SettingsContext';

export interface ScoreBreakdownItem {
    label: string;
    value: string | number;
    note?: string;
    positive?: boolean | null;
}

export interface ScoreExplanationModalProps {
    visible: boolean;
    onClose: () => void;
    title: string;
    score: number;
    tierLabel?: string;
    formula?: string;
    items?: ScoreBreakdownItem[];
    explanation: string;
}

function getScoreAccentColor(score: number): string {
    if (score >= 80) return '#22c55e'; // Emerald
    if (score >= 65) return Colors.primary; // Gold
    if (score >= 45) return '#f59e0b'; // Amber
    return '#fb923c'; // Warm coral (constructive growth)
}

export const ScoreExplanationModal: React.FC<ScoreExplanationModalProps> = ({
    visible,
    onClose,
    title,
    score,
    tierLabel,
    formula,
    items = [],
    explanation,
}) => {
    const { t, isRTL } = useSettings();
    const isRtl = isRTL;
    const accentColor = getScoreAccentColor(score);
    const closeLabel = t('scoreExplainClose') || 'Close';

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <Pressable style={styles.modalOverlay} onPress={onClose}>
                <Pressable
                    style={styles.sheet}
                    onPress={(e) => e.stopPropagation()}
                >
                    <View style={styles.sheetHandle} />

                    {/* Header */}
                    <View style={[styles.sheetHeader, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
                        <MysticalText
                            variant="h2"
                            style={[styles.sheetTitle, { textAlign: isRtl ? 'right' : 'left' }]}
                        >
                            {title}
                        </MysticalText>
                        <TouchableOpacity
                            onPress={onClose}
                            hitSlop={12}
                            style={styles.sheetClose}
                            accessibilityLabel={closeLabel}
                        >
                            <X color={Colors.textSecondary} size={22} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        style={styles.sheetScroll}
                        contentContainerStyle={styles.sheetScrollContent}
                        showsVerticalScrollIndicator={false}
                        bounces={false}
                    >
                        {/* Score Hero Card */}
                        <View style={styles.heroCard}>
                            <View style={[styles.scoreBadge, { borderColor: accentColor }]}>
                                <MysticalText
                                    variant="h1"
                                    style={[styles.scoreNumber, { color: accentColor }]}
                                    allowFontScaling={false}
                                >
                                    {score}
                                </MysticalText>
                                <MysticalText variant="caption" style={styles.scoreUnit}>
                                    / 100
                                </MysticalText>
                            </View>

                            <View style={[styles.heroMeta, { alignItems: isRtl ? 'flex-end' : 'flex-start' }]}>
                                {tierLabel ? (
                                    <View style={[styles.tierTag, { backgroundColor: `${accentColor}22`, borderColor: `${accentColor}55` }]}>
                                        <MysticalText style={[styles.tierText, { color: accentColor }]}>
                                            {tierLabel}
                                        </MysticalText>
                                    </View>
                                ) : null}

                                {formula ? (
                                    <MysticalText style={styles.formulaText}>
                                        {formula}
                                    </MysticalText>
                                ) : null}
                            </View>
                        </View>

                        {/* Breakdown Factor Items */}
                        {items.length > 0 && (
                            <View style={styles.factorsCard}>
                                {items.map((item, idx) => (
                                    <View
                                        key={idx}
                                        style={[
                                            styles.factorRow,
                                            { flexDirection: isRtl ? 'row-reverse' : 'row' },
                                            idx > 0 && styles.factorRowBorder,
                                        ]}
                                    >
                                        <View style={[styles.factorLabelCol, { alignItems: isRtl ? 'flex-end' : 'flex-start' }]}>
                                            <MysticalText style={styles.factorLabel}>
                                                {item.label}
                                            </MysticalText>
                                            {item.note ? (
                                                <MysticalText style={styles.factorNote}>
                                                    {item.note}
                                                </MysticalText>
                                            ) : null}
                                        </View>
                                        <View style={[styles.factorValueBadge, { backgroundColor: 'rgba(255,255,255,0.06)' }]}>
                                            <MysticalText
                                                style={[
                                                    styles.factorValue,
                                                    item.positive === true && { color: '#22c55e' },
                                                    item.positive === false && { color: '#f87171' },
                                                ]}
                                            >
                                                {item.value}
                                            </MysticalText>
                                        </View>
                                    </View>
                                ))}
                            </View>
                        )}

                        {/* Narrative Explanation */}
                        {explanation ? (
                            <View style={styles.explanationCard}>
                                <MysticalText
                                    variant="caption"
                                    style={[styles.explanationHeader, { textAlign: isRtl ? 'right' : 'left' }]}
                                >
                                    {t('scoreExplainHowDerived') || 'HOW IT WORKS'}
                                </MysticalText>
                                <MysticalText
                                    style={[styles.explanationBody, { textAlign: isRtl ? 'right' : 'left' }]}
                                >
                                    {explanation}
                                </MysticalText>
                            </View>
                        ) : null}
                    </ScrollView>

                    {/* Bottom Close Button */}
                    <TouchableOpacity
                        style={styles.sheetDone}
                        onPress={onClose}
                        activeOpacity={0.85}
                    >
                        <MysticalText style={styles.sheetDoneText}>{closeLabel}</MysticalText>
                    </TouchableOpacity>
                </Pressable>
            </Pressable>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.65)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: '#12081c',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 20,
        paddingBottom: Platform.OS === 'ios' ? 34 : 24,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.25)',
        maxHeight: '78%',
    },
    sheetHandle: {
        alignSelf: 'center',
        width: 44,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.18)',
        marginTop: 10,
        marginBottom: 10,
    },
    sheetHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 16,
    },
    sheetTitle: {
        flex: 1,
        fontSize: 19,
        color: Colors.primary,
        lineHeight: 24,
    },
    sheetClose: {
        padding: 6,
    },
    sheetScroll: {
        maxHeight: 460,
    },
    sheetScrollContent: {
        gap: 14,
        paddingBottom: 10,
    },
    heroCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        borderRadius: 16,
        padding: 16,
    },
    scoreBadge: {
        width: 72,
        height: 72,
        borderRadius: 36,
        borderWidth: 2.5,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    scoreNumber: {
        fontSize: 26,
        fontWeight: '800',
        lineHeight: 30,
    },
    scoreUnit: {
        fontSize: 10,
        color: 'rgba(255,255,255,0.45)',
        marginTop: -2,
    },
    heroMeta: {
        flex: 1,
        gap: 6,
    },
    tierTag: {
        paddingVertical: 3,
        paddingHorizontal: 10,
        borderRadius: 12,
        borderWidth: 1,
    },
    tierText: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    formulaText: {
        fontSize: 13,
        color: 'rgba(255,255,255,0.7)',
        fontWeight: '600',
        letterSpacing: 0.3,
    },
    factorsCard: {
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.07)',
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 8,
    },
    factorRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
        gap: 10,
    },
    factorRowBorder: {
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.05)',
    },
    factorLabelCol: {
        flex: 1,
    },
    factorLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: 'rgba(255,255,255,0.85)',
    },
    factorNote: {
        fontSize: 11,
        color: 'rgba(255,255,255,0.45)',
        marginTop: 1,
    },
    factorValueBadge: {
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: 8,
    },
    factorValue: {
        fontSize: 13,
        fontWeight: '700',
        color: Colors.primary,
    },
    explanationCard: {
        backgroundColor: 'rgba(212, 175, 55, 0.05)',
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.18)',
        borderRadius: 14,
        padding: 14,
        gap: 6,
    },
    explanationHeader: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1.2,
        color: Colors.primary,
        opacity: 0.85,
    },
    explanationBody: {
        fontSize: 14,
        lineHeight: 22,
        color: 'rgba(248, 246, 255, 0.9)',
    },
    sheetDone: {
        marginTop: 14,
        alignSelf: 'center',
        paddingVertical: 12,
        paddingHorizontal: 36,
        borderRadius: 14,
        backgroundColor: 'rgba(212, 175, 55, 0.18)',
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.4)',
    },
    sheetDoneText: {
        fontSize: 15,
        fontWeight: '700',
        color: Colors.primary,
    },
});
