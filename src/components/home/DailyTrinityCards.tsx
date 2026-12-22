/**
 * DailyTrinityCards
 * Three premium, animated, glassmorphic cards displayed at the top of the Home screen.
 *
 *  Card 1 – Daily Draw (Tarot)    → Mystic Purple, flip card animation
 *  Card 2 – Cosmic Energy (Astro) → Space Blue, pulsing outer glow
 *  Card 3 – Daily Number (Num.)   → Amber Gold, slide-up + shimmer
 */
import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    TouchableOpacity,
    Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
    Circle,
    Line,
    Polygon,
    Path,
    Rect,
    Defs,
    RadialGradient,
    Stop,
} from 'react-native-svg';
import Reanimated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withSpring,
    interpolate,
    Extrapolation,
} from 'react-native-reanimated';
import { Sun, Wand2 } from 'lucide-react-native';
import { MysticalText } from '../ui/MysticalText';

// ─── Types ────────────────────────────────────────────────────────────────────

interface DailyTrinityCardsProps {
    tarotCardName: string;
    zodiacGlyph: string;
    zodiacSign: string;
    personalDailyNumber: number;
    tarotLabel: string;
    astrologyLabel: string;
    numerologyLabel: string;
    headerLabel: string;
    personalDayLabel: string;
    tapToRevealLabel: string;
    tarotMeaning?: string;
    astrologyMeaning?: string;
    numerologyMeaning?: string;
    onTarotPress?: () => void;
    isTarotRevealed?: boolean;
}

// ─── Mandala SVG Card Back ────────────────────────────────────────────────────

const MandalaSVG = () => (
    <Svg width="56" height="56" viewBox="0 0 58 58">
        <Defs>
            <RadialGradient id="mandalaGrad" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#d4af37" stopOpacity="0.9" />
                <Stop offset="60%" stopColor="#9b59b6" stopOpacity="0.5" />
                <Stop offset="100%" stopColor="#3b0764" stopOpacity="0" />
            </RadialGradient>
        </Defs>
        <Circle cx="29" cy="29" r="27" stroke="rgba(212,175,55,0.45)" strokeWidth="0.8" fill="none" />
        <Circle cx="29" cy="29" r="21" stroke="rgba(212,175,55,0.22)" strokeWidth="0.6" fill="none" />
        <Circle cx="29" cy="29" r="5" stroke="rgba(212,175,55,0.7)" strokeWidth="1" fill="rgba(212,175,55,0.12)" />
        {[0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5].map((angle, i) => {
            const rad = (angle * Math.PI) / 180;
            return (
                <Line
                    key={i}
                    x1={29 + 8 * Math.cos(rad)} y1={29 + 8 * Math.sin(rad)}
                    x2={29 + 25 * Math.cos(rad)} y2={29 + 25 * Math.sin(rad)}
                    stroke="rgba(212,175,55,0.3)"
                    strokeWidth="0.7"
                />
            );
        })}
        <Polygon
            points="29,17 38,22 38,36 29,41 20,36 20,22"
            stroke="rgba(212,175,55,0.28)"
            strokeWidth="0.8"
            fill="none"
        />
        <Circle cx="29" cy="29" r="2.5" fill="#d4af37" fillOpacity="0.85" />
        <Circle cx="29" cy="29" r="27" fill="url(#mandalaGrad)" />
    </Svg>
);

// ─── Small Front Card Ornaments ──────────────────────────────────────────────

const SmallCardFrameSVG = () => (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: 18 }]} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 100 140" preserveAspectRatio="none">
            {/* Outer Gold Line */}
            <Rect x="4" y="4" width="92" height="132" rx="6" fill="none" stroke="rgba(212,175,55,0.45)" strokeWidth="0.8" />
            {/* Inner Gold Line */}
            <Rect x="8" y="8" width="84" height="124" rx="4" fill="none" stroke="rgba(212,175,55,0.2)" strokeWidth="0.5" />
            
            {/* Corner Arcs */}
            <Path d="M 4 20 A 16 16 0 0 1 20 4" fill="none" stroke="rgba(212,175,55,0.5)" strokeWidth="0.8" />
            <Path d="M 96 20 A 16 16 0 0 0 80 4" fill="none" stroke="rgba(212,175,55,0.5)" strokeWidth="0.8" />
            <Path d="M 4 120 A 16 16 0 0 0 20 136" fill="none" stroke="rgba(212,175,55,0.5)" strokeWidth="0.8" />
            <Path d="M 96 120 A 16 16 0 0 1 80 136" fill="none" stroke="rgba(212,175,55,0.5)" strokeWidth="0.8" />

            {/* Tiny stars in corners */}
            <Circle cx="12" cy="12" r="1.5" fill="rgba(212,175,55,0.8)" />
            <Circle cx="88" cy="12" r="1.5" fill="rgba(212,175,55,0.8)" />
            <Circle cx="12" cy="128" r="1.5" fill="rgba(212,175,55,0.8)" />
            <Circle cx="88" cy="128" r="1.5" fill="rgba(212,175,55,0.8)" />
        </Svg>
    </View>
);

const SmallCoinPentacle = () => (
    <View style={styles.smallCoinContainer}>
        <View style={styles.smallCoinGlow} />
        <Svg width="28" height="28" viewBox="0 0 72 72">
            <Defs>
                <RadialGradient id="coinGradSm" cx="50%" cy="50%" r="50%">
                    <Stop offset="0%" stopColor="#fde047" stopOpacity="1" />
                    <Stop offset="70%" stopColor="#d4af37" stopOpacity="0.9" />
                    <Stop offset="100%" stopColor="#854d0e" stopOpacity="1" />
                </RadialGradient>
                <RadialGradient id="innerGradSm" cx="50%" cy="50%" r="50%">
                    <Stop offset="0%" stopColor="rgba(255,255,255,0.2)" stopOpacity="1" />
                    <Stop offset="100%" stopColor="rgba(0,0,0,0.1)" stopOpacity="1" />
                </RadialGradient>
            </Defs>
            
            <Circle cx="36" cy="36" r="32" fill="url(#coinGradSm)" />
            <Circle cx="36" cy="36" r="28" fill="url(#innerGradSm)" stroke="#fef08a" strokeWidth="1" />
            
            {/* Pentagram */}
            <Polygon 
                points="36,14 43,33 62,33 46,45 52,64 36,52 20,64 26,45 10,33 29,33" 
                fill="none" 
                stroke="#a16207" 
                strokeWidth="1.5" 
                strokeLinejoin="round" 
            />
            <Circle cx="36" cy="36" r="18" fill="none" stroke="#a16207" strokeWidth="1" strokeDasharray="2 2" />
        </Svg>
    </View>
);

// ─── Card 1: Tarot Flip Card ─────────────────────────────────────────────────

const TarotCard: React.FC<{ 
    tarotCardName: string; 
    label: string; 
    tapToRevealLabel: string;
    meaning?: string;
    isRevealed?: boolean;
    onPress?: () => void;
}> = ({ tarotCardName, label, tapToRevealLabel, meaning, isRevealed, onPress }) => {
    return (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.88}
            style={styles.cardWrapper}
        >
            <LinearGradient
                colors={['rgba(60,20,100,0.9)', 'rgba(20,5,40,1)']}
                start={{ x: 0.15, y: 0 }}
                end={{ x: 0.85, y: 1 }}
                style={[styles.cardInner, styles.tarotBorder]}
            >
                <SmallCardFrameSVG />
                {/* Kicker label */}
                <MysticalText style={styles.cardKicker}>{label}</MysticalText>

                {/* Content area */}
                <View style={styles.flipArea}>
                    {!isRevealed ? (
                        <View style={[StyleSheet.absoluteFill, styles.faceCenter]}>
                            <MandalaSVG />
                            <Text style={styles.tapToDraw}>✦ {tapToRevealLabel} ✦</Text>
                        </View>
                    ) : (
                        <View style={[StyleSheet.absoluteFill, styles.faceCenter]}>
                            <SmallCoinPentacle />
                            <View style={styles.smallTitleZone}>
                                <MysticalText style={styles.tarotCardName} numberOfLines={2}>
                                    {tarotCardName}
                                </MysticalText>
                            </View>
                            {!!meaning && (
                                <MysticalText style={styles.cardMeaning} numberOfLines={1}>
                                    {meaning}
                                </MysticalText>
                            )}
                        </View>
                    )}
                </View>

                {/* Bottom accent */}
                <View style={styles.bottomAccentWrap} pointerEvents="none">
                    <LinearGradient
                        colors={['transparent', 'rgba(139,92,246,0.6)']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={StyleSheet.absoluteFill}
                    />
                </View>
            </LinearGradient>
            {/* Outer glow */}
            <View style={[styles.outerGlow, { shadowColor: '#7c3aed' }]} pointerEvents="none" />
        </TouchableOpacity>
    );
};

// ─── Card 2: Astrology Glow Card ─────────────────────────────────────────────

const AstrologyCard: React.FC<{
    zodiacGlyph: string;
    zodiacSign: string;
    label: string;
    meaning?: string;
}> = ({ zodiacGlyph, zodiacSign, label, meaning }) => {
    const glowAnim = useRef(new Animated.Value(0.35)).current;

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(glowAnim, {
                    toValue: 1,
                    duration: 1900,
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: true,
                }),
                Animated.timing(glowAnim, {
                    toValue: 0.35,
                    duration: 1900,
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: true,
                }),
            ])
        ).start();
    }, []);

    return (
        <View style={styles.cardWrapper}>
            {/* Pulsing glow ring — sits outside the clipped card */}
            <Animated.View
                style={[styles.pulsingRing, { opacity: glowAnim, borderColor: 'rgba(59,130,246,0.6)' }]}
                pointerEvents="none"
            />

            <LinearGradient
                colors={['rgba(30,58,138,0.38)', 'rgba(7,22,72,0.92)']}
                start={{ x: 0.15, y: 0 }}
                end={{ x: 0.85, y: 1 }}
                style={[styles.cardInner, styles.astroBorder]}
            >
                <MysticalText style={styles.cardKicker}>{label}</MysticalText>

                {/* Body */}
                <View style={styles.cardBody}>
                    <View style={styles.astroSunRing}>
                        <LinearGradient
                            colors={['rgba(59,130,246,0.25)', 'rgba(14,36,99,0.1)']}
                            style={StyleSheet.absoluteFillObject}
                        />
                        <Sun color="#93c5fd" size={16} strokeWidth={1.6} />
                    </View>

                    {/* U+FE0E forces text-mode rendering — prevents OS emoji override */}
                    <Animated.Text style={[styles.astroGlyph, { opacity: glowAnim }]}>
                        {zodiacGlyph + '\uFE0E'}
                    </Animated.Text>
                    <MysticalText style={styles.astroSignName} numberOfLines={1}>
                        {zodiacSign.toUpperCase()}
                    </MysticalText>
                    {!!meaning && (
                        <MysticalText style={styles.cardMeaning} numberOfLines={1}>
                            {meaning}
                        </MysticalText>
                    )}
                </View>

                {/* Bottom accent */}
                <View style={styles.bottomAccentWrap} pointerEvents="none">
                    <LinearGradient
                        colors={['transparent', 'rgba(59,130,246,0.55)']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={StyleSheet.absoluteFill}
                    />
                </View>
            </LinearGradient>
            {/* iOS shadow glow */}
            <View style={[styles.outerGlow, { shadowColor: '#3b82f6' }]} pointerEvents="none" />
        </View>
    );
};

// ─── Card 3: Numerology Shimmer Card ─────────────────────────────────────────

const NumerologyCard: React.FC<{
    personalDailyNumber: number;
    label: string;
    personalDayLabel: string;
    meaning?: string;
}> = ({ personalDailyNumber, label, personalDayLabel, meaning }) => {
    const slideAnim = useSharedValue(20);
    const rotateAnim = useSharedValue(-16);
    const shimmerX = useRef(new Animated.Value(-60)).current;

    useEffect(() => {
        slideAnim.value = withSpring(0, { damping: 13, stiffness: 115 });
        rotateAnim.value = withSpring(0, { damping: 15, stiffness: 100 });

        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(shimmerX, {
                    toValue: 90,
                    duration: 1400,
                    easing: Easing.linear,
                    useNativeDriver: true,
                }),
                Animated.timing(shimmerX, { toValue: -60, duration: 0, useNativeDriver: true }),
                Animated.delay(2600),
            ])
        );
        const t = setTimeout(() => loop.start(), 700);
        return () => clearTimeout(t);
    }, []);

    const numStyle = useAnimatedStyle(() => ({
        transform: [
            { translateY: slideAnim.value },
            { rotate: `${rotateAnim.value}deg` },
        ],
    }));

    const numStr = String(personalDailyNumber);

    return (
        <View style={styles.cardWrapper}>
            <LinearGradient
                colors={['rgba(120,83,19,0.35)', 'rgba(48,28,4,0.94)']}
                start={{ x: 0.15, y: 0 }}
                end={{ x: 0.85, y: 1 }}
                style={[styles.cardInner, styles.numBorder]}
            >
                <MysticalText style={styles.cardKicker}>{label}</MysticalText>

                <View style={styles.cardBody}>
                    <Reanimated.View style={[styles.numContainer, numStyle]}>
                        {/* Gold primary */}
                        <Text style={styles.numPrimary}>{numStr}</Text>

                        {/* Shimmer sweep */}
                        <View style={StyleSheet.absoluteFill} pointerEvents="none">
                            <Animated.View
                                style={[
                                    styles.shimmerBar,
                                    { transform: [{ translateX: shimmerX }] },
                                ]}
                            >
                                <LinearGradient
                                    colors={['transparent', 'rgba(255,248,190,0.6)', 'transparent']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={StyleSheet.absoluteFill}
                                />
                            </Animated.View>
                        </View>
                    </Reanimated.View>

                    <MysticalText style={styles.numSubLabel}>{personalDayLabel}</MysticalText>
                    {!!meaning && (
                        <MysticalText style={styles.cardMeaningNum} numberOfLines={1}>
                            {meaning}
                        </MysticalText>
                    )}
                </View>

                {/* Bottom accent */}
                <View style={styles.bottomAccentWrap} pointerEvents="none">
                    <LinearGradient
                        colors={['transparent', 'rgba(212,175,55,0.6)']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={StyleSheet.absoluteFill}
                    />
                </View>
            </LinearGradient>
            {/* iOS shadow glow */}
            <View style={[styles.outerGlow, { shadowColor: '#d4af37' }]} pointerEvents="none" />
        </View>
    );
};

// ─── Connector SVG between cards ─────────────────────────────────────────────

const TriConnector = () => (
    <View style={styles.connectorWrap} pointerEvents="none">
        <Svg width="100%" height="18" viewBox="0 0 280 18" preserveAspectRatio="none">
            {/* dotted line spanning all 3 cards */}
            <Line
                x1="8" y1="9" x2="272" y2="9"
                stroke="rgba(212,175,55,0.28)"
                strokeWidth="1"
                strokeDasharray="3 5"
            />
            {/* left node (after Tarot card) */}
            <Circle cx="94" cy="9" r="3" fill="rgba(139,92,246,0.7)" />
            <Circle cx="94" cy="9" r="5" fill="none" stroke="rgba(139,92,246,0.3)" strokeWidth="1" />
            {/* right node (after Astrology card) */}
            <Circle cx="188" cy="9" r="3" fill="rgba(59,130,246,0.7)" />
            <Circle cx="188" cy="9" r="5" fill="none" stroke="rgba(59,130,246,0.3)" strokeWidth="1" />
        </Svg>
    </View>
);

// ─── Main Export ──────────────────────────────────────────────────────────────

export const DailyTrinityCards: React.FC<DailyTrinityCardsProps> = ({
    tarotCardName,
    zodiacGlyph,
    zodiacSign,
    personalDailyNumber,
    tarotLabel,
    astrologyLabel,
    numerologyLabel,
    headerLabel,
    personalDayLabel,
    tapToRevealLabel,
    tarotMeaning,
    astrologyMeaning,
    numerologyMeaning,
    onTarotPress,
    isTarotRevealed,
}) => (
    <View style={styles.trinityOuter}>
        {/* Section label */}
        <View style={styles.trinityHeaderRow}>
            <View style={styles.trinityHeaderLine} />
            <Text style={styles.trinityHeaderLabel}>{headerLabel}</Text>
            <View style={styles.trinityHeaderLine} />
        </View>
        {/* Cards + connector */}
        <View style={styles.trinityRow}>
            <TarotCard 
                tarotCardName={tarotCardName} 
                label={tarotLabel} 
                tapToRevealLabel={tapToRevealLabel}
                meaning={tarotMeaning} 
                onPress={onTarotPress}
                isRevealed={isTarotRevealed}
            />
            <AstrologyCard zodiacGlyph={zodiacGlyph} zodiacSign={zodiacSign} label={astrologyLabel} meaning={astrologyMeaning} />
            <NumerologyCard personalDailyNumber={personalDailyNumber} label={numerologyLabel} personalDayLabel={personalDayLabel} meaning={numerologyMeaning} />
        </View>
        <TriConnector />
    </View>
);

// ─── Styles ───────────────────────────────────────────────────────────────────

const CARD_HEIGHT = 152;
const BOTTOM_BAR_H = 4;

const styles = StyleSheet.create({
    trinityOuter: {
        marginBottom: 6,
    },
    trinityHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 10,
        paddingHorizontal: 0,
    },
    trinityHeaderLine: {
        flex: 1,
        height: 1,
        backgroundColor: 'rgba(212,175,55,0.2)',
    },
    trinityHeaderLabel: {
        fontSize: 8,
        fontWeight: '900',
        letterSpacing: 2,
        color: 'rgba(212,175,55,0.55)',
    },
    trinityRow: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 4,
    },
    connectorWrap: {
        marginTop: -2,
        marginBottom: 14,
        paddingHorizontal: 4,
    },

    // ── Shared ──
    cardWrapper: {
        flex: 1,
        height: CARD_HEIGHT,
        borderRadius: 18,
        position: 'relative',
    },
    cardInner: {
        borderRadius: 18,
        height: CARD_HEIGHT,
        overflow: 'hidden',
        paddingTop: 13,
        paddingHorizontal: 8,
        paddingBottom: BOTTOM_BAR_H,
        flexDirection: 'column',
        alignItems: 'center',
    },
    // per-card border colors
    tarotBorder: { borderWidth: 1, borderColor: 'rgba(139,92,246,0.45)' },
    astroBorder: { borderWidth: 1, borderColor: 'rgba(59,130,246,0.38)' },
    numBorder:   { borderWidth: 1, borderColor: 'rgba(212,175,55,0.38)' },

    cardKicker: {
        fontSize: 8,
        fontWeight: '900',
        letterSpacing: 1.4,
        textTransform: 'uppercase',
        color: 'rgba(255,255,255,0.45)',
        textAlign: 'center',
        marginBottom: 6,
    },
    // Body area (fills remaining space between kicker and bottom bar)
    cardBody: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        paddingBottom: 6,
    },
    cardMeaning: {
        fontSize: 8.5,
        color: 'rgba(255,255,255,0.7)',
        textAlign: 'center',
        marginTop: 4,
        paddingHorizontal: 4,
    },
    cardMeaningNum: {
        fontSize: 8.5,
        color: 'rgba(255,255,255,0.7)',
        textAlign: 'center',
        marginTop: 2,
        paddingHorizontal: 4,
    },
    // Coloured bottom accent bar — absolutely pinned to card bottom
    bottomAccentWrap: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: BOTTOM_BAR_H,
        borderBottomLeftRadius: 18,
        borderBottomRightRadius: 18,
        overflow: 'hidden',
    },
    // Outer glow helper (iOS shadow, positioned absolutely to not affect layout)
    outerGlow: {
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        borderRadius: 18,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.65,
        shadowRadius: 16,
        elevation: 8,
    },

    // ── Tarot ──
    flipArea: {
        height: 92,
        width: '100%',
        position: 'relative',
    },
    faceCenter: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    tapToDraw: {
        fontSize: 7,
        fontWeight: '700',
        letterSpacing: 1,
        color: 'rgba(212,175,55,0.75)',
        textAlign: 'center',
        marginTop: 5,
    },
    tarotIconRing: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(109,40,217,0.3)',
        borderWidth: 1,
        borderColor: 'rgba(192,132,252,0.6)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 2,
    },
    smallCoinContainer: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 2,
    },
    smallCoinGlow: {
        position: 'absolute',
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#fde047',
        shadowColor: '#fde047',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 10,
        elevation: 5,
    },
    smallTitleZone: {
        paddingHorizontal: 4,
        paddingVertical: 4,
        backgroundColor: 'rgba(20,8,40,0.6)',
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.3)',
        borderRadius: 4,
        width: '90%',
        alignItems: 'center',
    },
    tarotCardName: {
        fontSize: 10,
        fontWeight: '700',
        color: '#f3e8ff',
        textAlign: 'center',
        lineHeight: 12,
        paddingHorizontal: 2,
    },

    // ── Astrology ──
    pulsingRing: {
        position: 'absolute',
        top: -5, left: -5, right: -5, bottom: -5,
        borderRadius: 23,
        borderWidth: 1.5,
        backgroundColor: 'transparent',
        // keep it strictly behind siblings
        zIndex: -1,
    },
    astroSunRing: {
        width: 34,
        height: 34,
        borderRadius: 17,
        borderWidth: 1,
        borderColor: 'rgba(147,197,253,0.45)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 5,
        overflow: 'hidden',
    },
    astroGlyph: {
        fontSize: 24,
        textAlign: 'center',
        color: '#93c5fd',
        fontWeight: '300',
        lineHeight: 28,
        textShadowColor: 'rgba(59,130,246,0.95)',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 14,
    },
    astroSignName: {
        fontSize: 9,
        fontWeight: '700',
        color: 'rgba(147,197,253,0.78)',
        textAlign: 'center',
        letterSpacing: 0.4,
        marginTop: 2,
    },

    // ── Numerology ──
    numContainer: {
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
        width: 66,
        height: 68,
        overflow: 'hidden',
    },
    numShadow: {
        position: 'absolute',
        fontSize: 54,
        fontWeight: '900',
        lineHeight: 62,
    },
    numPrimary: {
        fontSize: 54,
        fontWeight: '900',
        color: '#f8e28b',
        lineHeight: 62,
        textShadowColor: 'rgba(212,175,55,0.9)',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 18,
    },
    shimmerBar: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 38,
    },
    numSubLabel: {
        fontSize: 8,
        fontWeight: '700',
        letterSpacing: 0.7,
        color: 'rgba(212,175,55,0.55)',
        textTransform: 'uppercase',
        textAlign: 'center',
        marginTop: 4,
    },
});
