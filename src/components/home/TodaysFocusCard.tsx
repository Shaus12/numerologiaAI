/**
 * TodaysFocusCard
 * Replaces the old guideCard with a bold, premium action card featuring:
 *  - "⚡ TODAY'S FOCUS" header
 *  - Large action text
 *  - Animated day-progress bar (0 → full over 24h, based on current time)
 *  - Handles Pro (full text) / non-Pro (paywall overlay) states
 */
import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Easing,
    TouchableOpacity,
    Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Zap, Lock } from 'lucide-react-native';
import { MysticalText } from '../ui/MysticalText';
import { Colors } from '../../constants/Colors';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = SCREEN_W - 32; // 16px margin each side

function getDayProgress(): number {
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    return Math.min(minutes / (24 * 60), 1);
}

interface TodaysFocusCardProps {
    action: string;
    loading: boolean;
    actionLabel: string;
    loadingLabel: string;
    theme?: string;
    energyScore?: number;
}

export const TodaysFocusCard: React.FC<TodaysFocusCardProps> = ({
    action,
    loading,
    actionLabel,
    loadingLabel,
    theme,
    energyScore,
}) => {
    const progressAnim = useRef(new Animated.Value(0)).current;
    const skeletonPulse = useRef(new Animated.Value(0.3)).current;
    const glowAnim = useRef(new Animated.Value(0.4)).current;

    // Animate progress bar to current time position
    useEffect(() => {
        Animated.timing(progressAnim, {
            toValue: getDayProgress(),
            duration: 1200,
            delay: 500,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false, // width must use JS driver
        }).start();
    }, []);

    // Skeleton pulse
    useEffect(() => {
        if (!loading) return;
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(skeletonPulse, { toValue: 0.75, duration: 640, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
                Animated.timing(skeletonPulse, { toValue: 0.3, duration: 640, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ])
        );
        loop.start();
        return () => loop.stop();
    }, [loading]);

    // Glow pulse on zap icon
    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(glowAnim, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
                Animated.timing(glowAnim, { toValue: 0.4, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ])
        ).start();
    }, []);

    const progressWidth = progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
    });

    const content = (
        <View style={styles.inner}>
            {/* Header */}
            <View style={styles.header}>
                <Animated.View style={[styles.zapCircle, { opacity: glowAnim }]}>
                    <Zap color={Colors.primary} size={12} fill={Colors.primary} />
                </Animated.View>
                <Text style={styles.headerLabel}>{actionLabel.toUpperCase()}</Text>
            </View>

            {/* Day Theme */}
            {(!loading && theme) && (
                <MysticalText style={styles.themeHeadline}>{theme}</MysticalText>
            )}

            {/* Action text */}
            {loading ? (
                <View style={styles.skeletonWrap}>
                    {['100%', '82%'].map((w, i) => (
                        <Animated.View key={i} style={[styles.skeletonLine, { width: w as any, opacity: skeletonPulse }]} />
                    ))}
                    <MysticalText style={styles.loadingLabel}>{loadingLabel}</MysticalText>
                </View>
            ) : (
                <MysticalText style={styles.actionText}>{action}</MysticalText>
            )}

            {/* Day progress bar */}
            <View style={styles.progressTrack}>
                <Animated.View style={[styles.progressFill, { width: progressWidth }]}>
                    <LinearGradient
                        colors={[Colors.primary, Colors.secondary]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={StyleSheet.absoluteFillObject}
                    />
                </Animated.View>
                <View style={styles.progressGlow} pointerEvents="none" />
            </View>
        </View>
    );

    const energyColor = energyScore ? (energyScore >= 80 ? '#d4af37' : energyScore >= 50 ? '#a78bfa' : '#60a5fa') : 'rgba(212,175,55,0.22)';

    return (
        <View style={[styles.wrapper, { borderLeftColor: energyScore ? energyColor : 'rgba(212,175,55,0.22)', borderLeftWidth: energyScore ? 3 : 1 }]}>
            <LinearGradient
                colors={['#130a26', '#0d0920', '#0a0618']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.bg}
            >
                {content}
            </LinearGradient>
        </View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        marginHorizontal: 16,
        marginBottom: 14,
        borderRadius: 20,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.22)',
        shadowColor: '#d4af37',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.22,
        shadowRadius: 14,
        elevation: 6,
    },
    bg: {
        padding: 20,
    },
    inner: {
        gap: 0,
    },
    // Header
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    zapCircle: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: 'rgba(212,175,55,0.18)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerLabel: {
        fontSize: 9,
        fontWeight: '900',
        letterSpacing: 2.2,
        color: Colors.primary,
    },
    // Theme
    themeHeadline: {
        fontSize: 18,
        fontWeight: '800',
        color: 'rgba(255,255,255,0.95)',
        marginBottom: 6,
        letterSpacing: 0.2,
    },
    // Action text
    actionText: {
        fontSize: 14,
        fontWeight: '400',
        lineHeight: 22,
        color: 'rgba(248,246,255,0.75)',
        marginBottom: 18,
    },
    // Skeleton
    skeletonWrap: {
        gap: 8,
        marginBottom: 18,
    },
    skeletonLine: {
        height: 12,
        borderRadius: 6,
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    loadingLabel: {
        fontSize: 11,
        color: 'rgba(255,255,255,0.3)',
        marginTop: 4,
    },
    // Progress bar
    progressTrack: {
        height: 3,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.08)',
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 2,
        overflow: 'hidden',
    },
    progressGlow: {
        position: 'absolute',
        top: -4,
        bottom: -4,
        left: 0,
        right: 0,
    },
});
