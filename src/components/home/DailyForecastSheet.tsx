/**
 * DailyForecastSheet
 * A bottom-sheet style modal that reveals the full daily forecast:
 *   • Day Theme
 *   • Career & Work
 *   • Love & Relationships
 *   • Personal Growth (Today's Action)
 */
import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    Modal,
    Animated,
    Easing,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    Dimensions,
    Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { X, Briefcase, Heart, Sparkles, Zap } from 'lucide-react-native';
import { MysticalText } from '../ui/MysticalText';
import { Colors } from '../../constants/Colors';

const { height: SCREEN_H } = Dimensions.get('window');
const SHEET_HEIGHT = SCREEN_H * 0.82;

// ── Section definitions ──────────────────────────────────────────────────────

const SECTIONS = [
    {
        key: 'cosmicMessage',
        icon: Sparkles,
        iconColor: Colors.primary,
        bgColor: 'rgba(212,175,55,0.1)',
        borderColor: 'rgba(212,175,55,0.3)',
    },
    {
        key: 'career',
        icon: Briefcase,
        iconColor: '#60a5fa',
        bgColor: 'rgba(59,130,246,0.08)',
        borderColor: 'rgba(59,130,246,0.28)',
    },
    {
        key: 'relationships',
        icon: Heart,
        iconColor: '#f472b6',
        bgColor: 'rgba(244,114,182,0.08)',
        borderColor: 'rgba(244,114,182,0.28)',
    },
    {
        key: 'selfGrowth',
        icon: Zap,
        iconColor: '#a78bfa',
        bgColor: 'rgba(139,92,246,0.1)',
        borderColor: 'rgba(139,92,246,0.32)',
    },
    {
        key: 'action',
        icon: Zap,
        iconColor: Colors.primary,
        bgColor: 'rgba(212,175,55,0.08)',
        borderColor: 'rgba(212,175,55,0.25)',
    },
] as const;

type SectionKey = (typeof SECTIONS)[number]['key'];

// ── Props ─────────────────────────────────────────────────────────────────────

interface DailyForecastSheetProps {
    visible: boolean;
    onClose: () => void;
    labels: {
        cosmicMessage: string;
        career: string;
        relationships: string;
        selfGrowth: string;
        action: string;
        title: string;
        close: string;
        loading: string;
        subtitle: string;
        footerHint: string;
    };
    /** Guide content — null while loading */
    guide: {
        cosmicMessage: string;
        career: string;
        relationships: string;
        selfGrowth: string;
        action: string;
    } | null;
    loading: boolean;
}

// ── Skeleton line ─────────────────────────────────────────────────────────────

const SkeletonLine = ({ width, opacity }: { width: string; opacity: Animated.AnimatedInterpolation<string | number> }) => (
    <Animated.View style={[styles.skeletonLine, { width: width as any, opacity }]} />
);

// ── Section card ─────────────────────────────────────────────────────────────

const SectionCard = ({
    sectionKey,
    label,
    content,
    loading,
    skeletonOpacity,
}: {
    sectionKey: SectionKey;
    label: string;
    content: string;
    loading: boolean;
    skeletonOpacity: Animated.AnimatedInterpolation<string | number>;
}) => {
    const meta = SECTIONS.find((s) => s.key === sectionKey)!;
    const Icon = meta.icon;

    return (
        <View style={[styles.sectionCard, { borderColor: meta.borderColor, backgroundColor: meta.bgColor }]}>
            <View style={styles.sectionHeader}>
                <View style={[styles.sectionIconBox, { backgroundColor: meta.bgColor, borderColor: meta.borderColor }]}>
                    <Icon color={meta.iconColor} size={15} strokeWidth={2} />
                </View>
                <Text style={[styles.sectionLabel, { color: meta.iconColor }]}>{label.toUpperCase()}</Text>
            </View>

            {loading ? (
                <View style={styles.skeletonBlock}>
                    <SkeletonLine width="100%" opacity={skeletonOpacity} />
                    <SkeletonLine width="88%" opacity={skeletonOpacity} />
                    <SkeletonLine width="72%" opacity={skeletonOpacity} />
                </View>
            ) : (
                <MysticalText style={styles.sectionBody}>{content}</MysticalText>
            )}
        </View>
    );
};

// ── Main component ────────────────────────────────────────────────────────────

export const DailyForecastSheet: React.FC<DailyForecastSheetProps> = ({
    visible,
    onClose,
    labels,
    guide,
    loading,
}) => {
    const insets = useSafeAreaInsets();
    const slideAnim = useRef(new Animated.Value(SHEET_HEIGHT)).current;
    const backdropAnim = useRef(new Animated.Value(0)).current;
    const skeletonAnim = useRef(new Animated.Value(0.3)).current;

    // Skeleton pulse
    useEffect(() => {
        if (!loading) return;
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(skeletonAnim, { toValue: 0.85, duration: 680, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
                Animated.timing(skeletonAnim, { toValue: 0.3, duration: 680, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ])
        );
        loop.start();
        return () => loop.stop();
    }, [loading]);

    // Open / close animation
    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.spring(slideAnim, {
                    toValue: 0,
                    damping: 22,
                    stiffness: 220,
                    useNativeDriver: true,
                }),
                Animated.timing(backdropAnim, {
                    toValue: 1,
                    duration: 260,
                    easing: Easing.out(Easing.quad),
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: SHEET_HEIGHT,
                    duration: 280,
                    easing: Easing.in(Easing.quad),
                    useNativeDriver: true,
                }),
                Animated.timing(backdropAnim, {
                    toValue: 0,
                    duration: 220,
                    useNativeDriver: true,
                }),
            ]).start();
        }
    }, [visible]);

    const sections: { key: SectionKey; label: string; content: string }[] = [
        { key: 'cosmicMessage', label: labels.cosmicMessage, content: guide?.cosmicMessage ?? '' },
        { key: 'career', label: labels.career, content: guide?.career ?? '' },
        { key: 'relationships', label: labels.relationships, content: guide?.relationships ?? '' },
        { key: 'selfGrowth', label: labels.selfGrowth, content: guide?.selfGrowth ?? '' },
        { key: 'action', label: labels.action, content: guide?.action ?? '' },
    ];

    return (
        <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
            {/* Backdrop */}
            <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]}>
                <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} activeOpacity={1} />
            </Animated.View>

            {/* Sheet */}
            <Animated.View
                style={[
                    styles.sheet,
                    { transform: [{ translateY: slideAnim }], paddingBottom: insets.bottom + 16 },
                ]}
            >
                {/* Drag handle */}
                <View style={styles.dragHandle} />

                {/* Header */}
                <View style={styles.sheetHeader}>
                    <View>
                        <MysticalText variant="h2" style={styles.sheetTitle}>{labels.title}</MysticalText>
                        <MysticalText style={styles.sheetSubtitle}>{labels.subtitle}</MysticalText>
                    </View>
                    <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={10}>
                        <X color="rgba(255,255,255,0.55)" size={20} strokeWidth={2} />
                    </TouchableOpacity>
                </View>

                {/* Divider */}
                <LinearGradient
                    colors={['transparent', Colors.primary, 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.divider}
                />

                {/* Content */}
                <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {sections.map(({ key, label, content }) => (
                        <SectionCard
                            key={key}
                            sectionKey={key}
                            label={label}
                            content={content}
                            loading={loading}
                            skeletonOpacity={skeletonAnim}
                        />
                    ))}

                    {/* Footer hint */}
                    <MysticalText style={styles.footerHint}>{labels.footerHint}</MysticalText>
                </ScrollView>
            </Animated.View>
        </Modal>
    );
};

// ── Trigger button ────────────────────────────────────────────────────────────

interface DailyForecastTriggerProps {
    onPress: () => void;
    label: string;
}

export const DailyForecastTrigger: React.FC<DailyForecastTriggerProps> = ({ onPress, label }) => (
    <TouchableOpacity onPress={onPress} activeOpacity={0.78} style={styles.triggerWrapper}>
        <LinearGradient
            colors={['rgba(212,175,55,0.14)', 'rgba(155,89,182,0.14)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.triggerGradient}
        >
            <Sparkles color={Colors.primary} size={15} strokeWidth={1.8} />
            <Text style={styles.triggerLabel}>{label}</Text>
            <Sparkles color={Colors.secondary} size={15} strokeWidth={1.8} />
        </LinearGradient>
    </TouchableOpacity>
);

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
    // Backdrop
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(4,0,14,0.75)',
    },

    // Sheet
    sheet: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: SHEET_HEIGHT,
        backgroundColor: '#0d0920',
        borderTopLeftRadius: 26,
        borderTopRightRadius: 26,
        borderTopWidth: 1,
        borderColor: 'rgba(212,175,55,0.25)',
        overflow: 'hidden',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: -8 },
                shadowOpacity: 0.55,
                shadowRadius: 24,
            },
            android: { elevation: 20 },
        }),
    },
    dragHandle: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.18)',
        alignSelf: 'center',
        marginTop: 10,
        marginBottom: 4,
    },
    sheetHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        paddingHorizontal: 22,
        paddingTop: 14,
        paddingBottom: 12,
    },
    sheetTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: Colors.text,
        letterSpacing: 0.2,
    },
    sheetSubtitle: {
        fontSize: 12,
        color: Colors.primary,
        opacity: 0.75,
        marginTop: 2,
    },
    closeBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: 'rgba(255,255,255,0.07)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    divider: {
        height: 1,
        marginHorizontal: 22,
        marginBottom: 16,
        opacity: 0.55,
    },

    // Scroll
    scroll: { flex: 1 },
    scrollContent: {
        paddingHorizontal: 18,
        paddingBottom: 8,
        gap: 14,
    },

    // Section cards
    sectionCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 16,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 10,
    },
    sectionIconBox: {
        width: 30,
        height: 30,
        borderRadius: 8,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sectionLabel: {
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 1.6,
    },
    sectionBody: {
        fontSize: 14,
        lineHeight: 22,
        color: 'rgba(240,238,255,0.88)',
        fontWeight: '400',
    },

    // Skeleton
    skeletonBlock: {
        gap: 8,
        paddingVertical: 4,
    },
    skeletonLine: {
        height: 11,
        borderRadius: 6,
        backgroundColor: 'rgba(255,255,255,0.1)',
    },

    // Footer
    footerHint: {
        fontSize: 11,
        color: 'rgba(255,255,255,0.25)',
        textAlign: 'center',
        marginTop: 6,
        marginBottom: 4,
        letterSpacing: 0.3,
    },

    // Trigger button
    triggerWrapper: {
        marginTop: 4,
        marginBottom: 6,
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.3)',
    },
    triggerGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingVertical: 13,
        paddingHorizontal: 20,
    },
    triggerLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: Colors.primary,
        letterSpacing: 0.4,
    },
});
