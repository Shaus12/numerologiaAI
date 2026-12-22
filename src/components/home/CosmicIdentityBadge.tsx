/**
 * CosmicIdentityBadge
 * A slim one-liner beneath the user's name that declares their daily Cosmic Blueprint:
 *   ☀️ Pisces  ·  🔢 6  ·  🃏 Nine of Pentacles
 *
 * Features a subtle left-to-right shimmer sweep on mount.
 */
import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../../constants/Colors';

interface CosmicIdentityBadgeProps {
    zodiacSign: string;
    dailyNumber: number;
    tarotCardName: string;
    isTarotRevealed?: boolean;
}

export const CosmicIdentityBadge: React.FC<CosmicIdentityBadgeProps> = ({
    zodiacSign,
    dailyNumber,
    tarotCardName,
    isTarotRevealed = true,
}) => {
    const shimmerX = useRef(new Animated.Value(-120)).current;
    const fadeIn = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Fade in on mount
        Animated.timing(fadeIn, {
            toValue: 1,
            duration: 700,
            delay: 300,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
        }).start();

        // Shimmer sweep loop
        const loop = Animated.loop(
            Animated.sequence([
                Animated.delay(1200),
                Animated.timing(shimmerX, {
                    toValue: 320,
                    duration: 1400,
                    easing: Easing.linear,
                    useNativeDriver: true,
                }),
                Animated.timing(shimmerX, { toValue: -120, duration: 0, useNativeDriver: true }),
            ])
        );
        const t = setTimeout(() => loop.start(), 900);
        return () => clearTimeout(t);
    }, []);

    const displayTarotName = isTarotRevealed ? (tarotCardName || '—') : '✦ ?';
    const pillText = `☀ ${zodiacSign || '—'}   ·   ${dailyNumber}   ·   ${displayTarotName}`;

    return (
        <Animated.View style={[styles.wrapper, { opacity: fadeIn }]}>
            <View style={styles.pill}>
                {/* Pill background gradient */}
                <LinearGradient
                    colors={['rgba(212,175,55,0.12)', 'rgba(155,89,182,0.12)', 'rgba(212,175,55,0.12)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFillObject}
                />

                {/* Shimmer overlay */}
                <View style={StyleSheet.absoluteFill} pointerEvents="none">
                    <Animated.View style={[styles.shimmerBar, { transform: [{ translateX: shimmerX }] }]}>
                        <LinearGradient
                            colors={['transparent', 'rgba(255,245,180,0.28)', 'transparent']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={StyleSheet.absoluteFill}
                        />
                    </Animated.View>
                </View>

                {/* Pill segments */}
                <View style={styles.segments}>
                    <View style={styles.segment}>
                        <Text style={styles.segmentEmoji}>☀</Text>
                        <Text style={styles.segmentText}>{zodiacSign || '—'}</Text>
                    </View>
                    <Text style={styles.dot}>·</Text>
                    <View style={styles.segment}>
                        <Text style={styles.segmentNum}>{dailyNumber}</Text>
                    </View>
                    <Text style={styles.dot}>·</Text>
                    <View style={styles.segment}>
                        <Text style={styles.segmentText} numberOfLines={1}>{displayTarotName}</Text>
                    </View>
                </View>
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        alignItems: 'flex-start',
        marginTop: 6,
        marginBottom: 2,
    },
    pill: {
        flexDirection: 'row',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.3)',
        overflow: 'hidden',
        paddingVertical: 5,
        paddingHorizontal: 12,
    },
    shimmerBar: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 80,
    },
    segments: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    segment: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    segmentEmoji: {
        fontSize: 12,
        color: Colors.primary,
    },
    segmentText: {
        fontSize: 11,
        fontWeight: '600',
        color: 'rgba(240,235,255,0.8)',
        letterSpacing: 0.2,
    },
    segmentNum: {
        fontSize: 13,
        fontWeight: '800',
        color: Colors.primary,
    },
    dot: {
        fontSize: 11,
        color: 'rgba(212,175,55,0.4)',
        fontWeight: '300',
    },
});
