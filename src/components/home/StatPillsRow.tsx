/**
 * StatPillsRow
 * A horizontally scrollable row of 4 compact glassmorphic stat chips.
 * Merges the old DailyStatsCard (energy score, lucky hour, lucky color)
 * and the personal year number into a single scannable row.
 *
 * Chips:
 *  ⚡ Energy 82   (animated arc ring)
 *  🕐 14:00       (peak hour)
 *  🎨 Sapphire    (lucky colour + swatch dot)
 *  ♾ Year 6       (personal year)
 */
import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    ScrollView,
    StyleSheet,
    Animated,
    Easing,
    TouchableOpacity,
} from 'react-native';
import { Colors } from '../../constants/Colors';

// ─── Colour helper ────────────────────────────────────────────────────────────

const COLOUR_MAP: Record<string, string> = {
    red: '#ef4444', crimson: '#dc2626', scarlet: '#e11d48',
    orange: '#f97316', amber: '#f59e0b', yellow: '#eab308',
    green: '#22c55e', emerald: '#10b981', teal: '#14b8a6',
    blue: '#3b82f6', cobalt: '#2563eb', sapphire: '#1d4ed8', indigo: '#6366f1',
    violet: '#8b5cf6', purple: '#a855f7', lavender: '#c084fc',
    pink: '#ec4899', rose: '#f43f5e', magenta: '#d946ef',
    gold: '#d4af37', silver: '#94a3b8', white: '#f8fafc',
    black: '#1e1b4b', navy: '#1e3a5f',
};

function colourSwatchHex(label: string): string {
    const lower = label.toLowerCase();
    for (const [key, hex] of Object.entries(COLOUR_MAP)) {
        if (lower.includes(key)) return hex;
    }
    return '#d4af37'; // gold fallback
}

// ─── Energy Ring chip ─────────────────────────────────────────────────────────

const RING_SIZE = 44;
const STROKE = 3;
const R = (RING_SIZE - STROKE * 2) / 2;
const CIRCUMFERENCE = 2 * Math.PI * R;

const EnergyRingChip = ({
    score,
    label,
    onPress,
}: {
    score: number;
    label: string;
    onPress?: () => void;
}) => {
    const anim = useRef(new Animated.Value(0)).current;
    const glowAnim = useRef(new Animated.Value(0.4)).current;

    useEffect(() => {
        Animated.timing(anim, {
            toValue: score / 100,
            duration: 1400,
            delay: 400,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
        }).start();
        Animated.loop(
            Animated.sequence([
                Animated.timing(glowAnim, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
                Animated.timing(glowAnim, { toValue: 0.4, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ])
        ).start();
    }, [score]);

    // We can't animate SVG strokeDashoffset natively — use a simple colour bar instead
    const barWidth = anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

    const scoreColor = score >= 75 ? '#22c55e' : score >= 50 ? Colors.primary : '#f97316';

    const content = (
        <View style={[styles.chip, styles.energyChip]}>
            <Text style={styles.chipEmoji}>⚡</Text>
            <View style={styles.chipTextBlock}>
                <View style={styles.chipLabelRow}>
                    <Text style={styles.chipLabel}>{label}</Text>
                    <Text style={styles.infoIndicator}>ⓘ</Text>
                </View>
                <View style={styles.energyBarTrack}>
                    <Animated.View style={[styles.energyBarFill, { width: barWidth, backgroundColor: scoreColor }]} />
                </View>
                <Animated.Text style={[styles.chipValue, { color: scoreColor, opacity: glowAnim }]}>
                    {score}
                </Animated.Text>
            </View>
        </View>
    );

    if (onPress) {
        return (
            <TouchableOpacity activeOpacity={0.75} onPress={onPress}>
                {content}
            </TouchableOpacity>
        );
    }

    return content;
};

// ─── Generic chip ─────────────────────────────────────────────────────────────

const StatChip = ({
    emoji,
    label,
    value,
    accent = Colors.primary,
    swatch,
}: {
    emoji: string;
    label: string;
    value: string;
    accent?: string;
    swatch?: string;
}) => (
    <View style={styles.chip}>
        <Text style={styles.chipEmoji}>{emoji}</Text>
        <View style={styles.chipTextBlock}>
            <Text style={styles.chipLabel}>{label}</Text>
            <View style={styles.chipValueRow}>
                {swatch && <View style={[styles.swatchDot, { backgroundColor: swatch }]} />}
                <Text style={[styles.chipValue, { color: accent }]} numberOfLines={1}>{value}</Text>
            </View>
        </View>
    </View>
);

// ─── Main component ───────────────────────────────────────────────────────────

interface StatPillsRowProps {
    energyScore: number;
    luckyHour: string;
    luckyColor: string;
    personalYear: string | number;
    loading: boolean;
    onEnergyPress?: () => void;
    labels: {
        energy: string;
        peakHour: string;
        colour: string;
        personalYear: string;
    };
}

export const StatPillsRow: React.FC<StatPillsRowProps> = ({
    energyScore,
    luckyHour,
    luckyColor,
    personalYear,
    loading,
    onEnergyPress,
    labels,
}) => {
    const skeletonPulse = useRef(new Animated.Value(0.3)).current;
    useEffect(() => {
        if (!loading) return;
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(skeletonPulse, { toValue: 0.7, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
                Animated.timing(skeletonPulse, { toValue: 0.3, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ])
        );
        loop.start();
        return () => loop.stop();
    }, [loading]);

    if (loading) {
        return (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
                {[1, 2, 3, 4].map(i => (
                    <Animated.View key={i} style={[styles.chip, styles.skeletonChip, { opacity: skeletonPulse }]} />
                ))}
            </ScrollView>
        );
    }

    const swatchHex = colourSwatchHex(luckyColor);

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scroll}
        >
            <EnergyRingChip
                score={energyScore || 72}
                label={labels.energy}
                onPress={onEnergyPress}
            />
            <StatChip
                emoji="🕐"
                label={labels.peakHour}
                value={luckyHour || '—'}
                accent="#60a5fa"
            />
            <StatChip
                emoji="🎨"
                label={labels.colour}
                value={luckyColor || '—'}
                accent={swatchHex}
                swatch={swatchHex}
            />
            <StatChip
                emoji="♾"
                label={labels.personalYear}
                value={`${personalYear}`}
                accent={Colors.secondary}
            />
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    scroll: {
        paddingHorizontal: 16,
        gap: 10,
        paddingVertical: 2,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        borderRadius: 14,
        paddingVertical: 10,
        paddingHorizontal: 14,
        minWidth: 100,
    },
    energyChip: {
        minWidth: 110,
    },
    skeletonChip: {
        minWidth: 100,
        height: 56,
        backgroundColor: 'rgba(255,255,255,0.07)',
    },
    chipEmoji: {
        fontSize: 18,
    },
    chipTextBlock: {
        gap: 2,
    },
    chipLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    infoIndicator: {
        fontSize: 9,
        color: 'rgba(255,255,255,0.35)',
    },
    chipLabel: {
        fontSize: 8,
        fontWeight: '800',
        letterSpacing: 1.4,
        color: 'rgba(255,255,255,0.38)',
    },
    chipValue: {
        fontSize: 13,
        fontWeight: '700',
        color: Colors.primary,
    },
    chipValueRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    swatchDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    // Energy ring
    energyBarTrack: {
        width: 52,
        height: 3,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.1)',
        overflow: 'hidden',
        marginVertical: 2,
    },
    energyBarFill: {
        height: '100%',
        borderRadius: 2,
    },
});
