/**
 * OracleBanner
 * Immersive full-width banner that replaces the plain GlassCard cosmic message.
 * Features:
 *  - Deep radial-style dark gradient background
 *  - 5 animated star particles at different opacities
 *  - Gold left-border accent (blockquote style)
 *  - Attribution line: "from Pisces · 6 · Nine of Pentacles"
 *  - Loading skeleton with pulsing lines
 *  - Share button top-right
 */
import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Easing,
    TouchableOpacity,
    Share as RNShare,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Share2, ChevronRight, Briefcase, Heart, Zap } from 'lucide-react-native';
import { MysticalText } from '../ui/MysticalText';
import { Colors } from '../../constants/Colors';

interface OracleBannerProps {
    message: string;
    loading: boolean;
    zodiacSign: string;
    dailyNumber: number;
    tarotCardName: string;
    shareLabel: string;
    shareTitle: string;
    loadingLabel: string;
    teaserLabels: {
        career: string;
        love: string;
        growth: string;
    };
    deepDiveLabel: string;
    attributionPrefix: string;
    career?: string;
    love?: string;
    growth?: string;
    onDeepDive?: () => void;
}

// Star particle positions (deterministic, not random — avoids re-render flicker)
const STARS = [
    { top: 0.12, left: 0.08, size: 2.5, delay: 0 },
    { top: 0.55, left: 0.91, size: 2,   delay: 400 },
    { top: 0.30, left: 0.78, size: 3,   delay: 800 },
    { top: 0.72, left: 0.22, size: 2,   delay: 200 },
    { top: 0.18, left: 0.55, size: 1.5, delay: 600 },
];

const StarParticle = ({ top, left, size, delay }: typeof STARS[0]) => {
    const anim = useRef(new Animated.Value(0.2)).current;
    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.delay(delay),
                Animated.timing(anim, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
                Animated.timing(anim, { toValue: 0.2, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ])
        ).start();
    }, []);
    const BANNER_H = 130; // approximate banner height for fraction-to-px
    const BANNER_W = 340;
    return (
        <Animated.View
            style={[
                styles.star,
                {
                    top: Math.round(top * BANNER_H),
                    left: Math.round(left * BANNER_W),
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    opacity: anim,
                },
            ]}
            pointerEvents="none"
        />
    );
};

const SkeletonLine = ({ width, opacity }: { width: string; opacity: Animated.Value }) => (
    <Animated.View style={[styles.skeletonLine, { width: width as any, opacity }]} />
);

export const OracleBanner: React.FC<OracleBannerProps> = ({
    message,
    loading,
    zodiacSign,
    dailyNumber,
    tarotCardName,
    shareLabel,
    shareTitle,
    loadingLabel,
    teaserLabels,
    deepDiveLabel,
    attributionPrefix,
    career,
    love,
    growth,
    onDeepDive,
}) => {
    const skeletonPulse = useRef(new Animated.Value(0.3)).current;

    useEffect(() => {
        if (!loading) return;
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(skeletonPulse, { toValue: 0.75, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
                Animated.timing(skeletonPulse, { toValue: 0.3, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ])
        );
        loop.start();
        return () => loop.stop();
    }, [loading]);

    const onShare = () => {
        if (loading) return;
        RNShare.share({ message: `${message}\n\n— ${shareLabel}`, title: shareTitle });
    };

    const attribution = `${zodiacSign || '—'} · ${dailyNumber} · ${tarotCardName || '—'}`;

    return (
        <View style={styles.wrapper}>
            <LinearGradient
                colors={['#140828', '#0c0520', '#0a0318']}
                start={{ x: 0.2, y: 0 }}
                end={{ x: 0.8, y: 1 }}
                style={styles.bg}
            >
                {/* Star particles */}
                {STARS.map((s, i) => <StarParticle key={i} {...s} />)}

                {/* Top row: label + share */}
                <View style={styles.topRow}>
                    <Text style={styles.label}>✦ YOUR DAILY GUIDANCE</Text>
                    <TouchableOpacity onPress={onShare} hitSlop={12} style={styles.shareBtn}>
                        <Share2 color="rgba(212,175,55,0.55)" size={16} />
                    </TouchableOpacity>
                </View>

                {/* Gold left-border + message */}
                <View style={styles.quoteBlock}>
                    <View style={styles.goldBorder} />
                    <View style={styles.quoteContent}>
                        {loading ? (
                            <View style={styles.skeletonWrap}>
                                {['100%', '88%', '66%'].map((w, i) => (
                                    <SkeletonLine key={i} width={w} opacity={skeletonPulse} />
                                ))}
                                <MysticalText style={styles.loadingLabel}>{loadingLabel}</MysticalText>
                            </View>
                        ) : (
                            <MysticalText style={styles.messageText}>{message}</MysticalText>
                        )}
                    </View>
                </View>

                {/* Teasers Row */}
                <View style={styles.teasersRow}>
                    {[teaserLabels.career, teaserLabels.love, teaserLabels.growth].map((title, i) => {
                        const icons = [
                            <Briefcase color="#60a5fa" size={10} key="1" />,
                            <Heart color="#f472b6" size={10} key="2" />,
                            <Zap color="#a78bfa" size={10} key="3" />
                        ];
                        const texts = [career, love, growth];
                        return (
                            <View key={title} style={styles.teaserPill}>
                                <View style={styles.teaserHeader}>
                                    {icons[i]}
                                    <Text style={styles.teaserTitle}>{title}</Text>
                                </View>
                                {loading || !texts[i] ? (
                                    <View style={{ gap: 4, marginTop: 4, width: '100%' }}>
                                        <SkeletonLine width="100%" opacity={skeletonPulse} />
                                        <SkeletonLine width="60%" opacity={skeletonPulse} />
                                    </View>
                                ) : (
                                    <Text style={styles.teaserText} numberOfLines={2}>{texts[i]}</Text>
                                )}
                            </View>
                        );
                    })}
                </View>

                {/* Deep Dive CTA */}
                <TouchableOpacity onPress={onDeepDive} style={styles.deepDiveBtn} activeOpacity={0.78}>
                    <Text style={styles.deepDiveText}>{deepDiveLabel}</Text>
                    <ChevronRight color="rgba(212,175,55,0.8)" size={14} />
                </TouchableOpacity>

                {/* Attribution line */}
                {!loading && (
                    <Text style={styles.attribution}>
                        {attributionPrefix} ☀ {attribution}
                    </Text>
                )}
            </LinearGradient>
        </View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        marginHorizontal: 0,
        marginBottom: 14,
        borderRadius: 20,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.2)',
        // iOS glow
        shadowColor: '#9b59b6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 20,
        elevation: 8,
    },
    bg: {
        padding: 20,
        paddingBottom: 16,
        minHeight: 130,
    },
    // Star particles
    star: {
        position: 'absolute',
        backgroundColor: '#d4af37',
    },
    // Top row
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    label: {
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 2,
        color: Colors.primary,
        opacity: 0.75,
    },
    shareBtn: {
        padding: 4,
    },
    // Quote block
    quoteBlock: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 12,
    },
    goldBorder: {
        width: 2.5,
        borderRadius: 2,
        backgroundColor: Colors.primary,
        opacity: 0.7,
    },
    quoteContent: {
        flex: 1,
    },
    messageText: {
        fontSize: 16,
        fontStyle: 'italic',
        lineHeight: 26,
        color: 'rgba(248,246,255,0.95)',
        fontWeight: '400',
        letterSpacing: 0.1,
    },
    // Teasers
    teasersRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 16,
        marginTop: 4,
    },
    teaserPill: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
        borderRadius: 10,
        paddingVertical: 8,
        paddingHorizontal: 8,
        alignItems: 'flex-start',
        gap: 4,
    },
    teaserHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    teaserTitle: {
        fontSize: 9,
        fontWeight: '700',
        color: 'rgba(255,255,255,0.6)',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    teaserText: {
        fontSize: 10,
        color: 'rgba(255,255,255,0.85)',
        lineHeight: 14,
    },
    // CTA
    deepDiveBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        paddingVertical: 12,
        backgroundColor: 'rgba(212,175,55,0.12)',
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.25)',
        borderRadius: 12,
        marginBottom: 12,
    },
    deepDiveText: {
        fontSize: 12,
        fontWeight: '700',
        color: 'rgba(212,175,55,0.95)',
    },
    // Skeleton
    skeletonWrap: {
        gap: 9,
    },
    skeletonLine: {
        height: 12,
        borderRadius: 6,
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    loadingLabel: {
        fontSize: 11,
        color: 'rgba(255,255,255,0.3)',
        marginTop: 8,
        letterSpacing: 0.3,
    },
    // Attribution
    attribution: {
        fontSize: 10,
        color: 'rgba(212,175,55,0.5)',
        letterSpacing: 0.4,
        marginTop: 2,
    },
});
