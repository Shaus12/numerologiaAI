/**
 * DeepDiveCta
 * Replaces the old DailyForecastTrigger ghost button with a full-width
 * "mystical invitation" card that includes:
 *  - Periodic shimmer sweep animation (every ~6 seconds)
 *  - Bold heading + subtitle
 *  - Animated arrow drift on the right
 */
import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Easing,
    TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight } from 'lucide-react-native';
import { Colors } from '../../constants/Colors';
import { useSettings } from '../../context/SettingsContext';

interface DeepDiveCtaProps {
    onPress: () => void;
}

export const DeepDiveCta: React.FC<DeepDiveCtaProps> = ({ onPress }) => {
    const { t } = useSettings();
    const shimmerX = useRef(new Animated.Value(-200)).current;
    const arrowX = useRef(new Animated.Value(0)).current;

    // Shimmer sweep every ~6s
    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.delay(4000),
                Animated.timing(shimmerX, {
                    toValue: 440,
                    duration: 1600,
                    easing: Easing.out(Easing.quad),
                    useNativeDriver: true,
                }),
                Animated.timing(shimmerX, { toValue: -200, duration: 0, useNativeDriver: true }),
            ])
        );
        loop.start();
        return () => loop.stop();
    }, []);

    // Arrow gentle drift
    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(arrowX, { toValue: 5, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
                Animated.timing(arrowX, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ])
        ).start();
    }, []);

    return (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.82}
            style={styles.wrapper}
        >
            <LinearGradient
                colors={['#1a0d30', '#0f0622', '#180b2e']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.bg}
            >
                {/* Shimmer overlay */}
                <View style={[StyleSheet.absoluteFill, styles.shimmerContainer]} pointerEvents="none">
                    <Animated.View style={[styles.shimmerBar, { transform: [{ translateX: shimmerX }] }]}>
                        <LinearGradient
                            colors={['transparent', 'rgba(255,245,160,0.14)', 'transparent']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={StyleSheet.absoluteFill}
                        />
                    </Animated.View>
                </View>

                {/* Content */}
                <View style={styles.content}>
                    <View style={styles.textBlock}>
                        <Text style={styles.heading}>{t('fullCosmicReading')}</Text>
                        <Text style={styles.subtitle}>{t('careerLoveGrowth')}</Text>
                    </View>
                    <Animated.View style={{ transform: [{ translateX: arrowX }] }}>
                        <ChevronRight color={Colors.primary} size={22} strokeWidth={2.5} />
                    </Animated.View>
                </View>

                {/* Bottom accent line */}
                <LinearGradient
                    colors={['transparent', Colors.primary, 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.accentLine}
                />
            </LinearGradient>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        marginHorizontal: 16,
        marginBottom: 14,
        borderRadius: 18,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.28)',
        shadowColor: '#9b59b6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.28,
        shadowRadius: 16,
        elevation: 7,
    },
    bg: {
        paddingVertical: 18,
        paddingHorizontal: 20,
    },
    shimmerContainer: {
        overflow: 'hidden',
    },
    shimmerBar: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 100,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    textBlock: {
        gap: 4,
    },
    heading: {
        fontSize: 15,
        fontWeight: '800',
        color: 'rgba(248,244,255,0.96)',
        letterSpacing: 0.1,
    },
    subtitle: {
        fontSize: 11,
        fontWeight: '500',
        color: 'rgba(212,175,55,0.65)',
        letterSpacing: 0.8,
    },
    accentLine: {
        height: 1,
        marginTop: 16,
        opacity: 0.35,
    },
});
