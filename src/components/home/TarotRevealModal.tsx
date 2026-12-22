import React, { useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    Dimensions,
    ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { X, Wand2 } from 'lucide-react-native';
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
    interpolate,
    Extrapolation,
} from 'react-native-reanimated';
import { MysticalText } from '../ui/MysticalText';
import { Colors } from '../../constants/Colors';

const { width } = Dimensions.get('window');

// ─── Mandala SVG Card Back (Reused for large card) ────────────────────────────

const MandalaSVGLarge = () => (
    <Svg width="120" height="120" viewBox="0 0 58 58">
        <Defs>
            <RadialGradient id="mandalaGradLg" cx="50%" cy="50%" r="50%">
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
        <Circle cx="29" cy="29" r="27" fill="url(#mandalaGradLg)" />
    </Svg>
);

// ─── Front Card Ornaments ────────────────────────────────────────────────────

const CardFrameSVG = () => (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: 22 }]} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 240 400" preserveAspectRatio="none">
            {/* Outer Gold Line */}
            <Rect x="8" y="8" width="224" height="384" rx="12" fill="none" stroke="rgba(212,175,55,0.45)" strokeWidth="1.5" />
            {/* Inner Gold Line */}
            <Rect x="14" y="14" width="212" height="372" rx="8" fill="none" stroke="rgba(212,175,55,0.2)" strokeWidth="0.8" />
            
            {/* Corner Arcs */}
            <Path d="M 8 36 A 28 28 0 0 1 36 8" fill="none" stroke="rgba(212,175,55,0.5)" strokeWidth="1.5" />
            <Path d="M 232 36 A 28 28 0 0 0 204 8" fill="none" stroke="rgba(212,175,55,0.5)" strokeWidth="1.5" />
            <Path d="M 8 364 A 28 28 0 0 0 36 392" fill="none" stroke="rgba(212,175,55,0.5)" strokeWidth="1.5" />
            <Path d="M 232 364 A 28 28 0 0 1 204 392" fill="none" stroke="rgba(212,175,55,0.5)" strokeWidth="1.5" />

            {/* Tiny stars in corners */}
            <Circle cx="22" cy="22" r="2" fill="rgba(212,175,55,0.8)" />
            <Circle cx="218" cy="22" r="2" fill="rgba(212,175,55,0.8)" />
            <Circle cx="22" cy="378" r="2" fill="rgba(212,175,55,0.8)" />
            <Circle cx="218" cy="378" r="2" fill="rgba(212,175,55,0.8)" />
            
            {/* Faint Sacred Geometry Background Lines */}
            <Circle cx="120" cy="200" r="160" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
            <Circle cx="120" cy="200" r="120" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
            <Circle cx="120" cy="200" r="80" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
            <Line x1="120" y1="0" x2="120" y2="400" stroke="rgba(255,255,255,0.03)" strokeWidth="1" strokeDasharray="4 4" />
            <Line x1="0" y1="200" x2="240" y2="200" stroke="rgba(255,255,255,0.03)" strokeWidth="1" strokeDasharray="4 4" />
        </Svg>
    </View>
);

const GoldCoinPentacle = () => (
    <View style={styles.coinContainer}>
        <View style={styles.coinGlow} />
        <Svg width="72" height="72" viewBox="0 0 72 72">
            <Defs>
                <RadialGradient id="coinGrad" cx="50%" cy="50%" r="50%">
                    <Stop offset="0%" stopColor="#fde047" stopOpacity="1" />
                    <Stop offset="70%" stopColor="#d4af37" stopOpacity="0.9" />
                    <Stop offset="100%" stopColor="#854d0e" stopOpacity="1" />
                </RadialGradient>
                <RadialGradient id="innerGrad" cx="50%" cy="50%" r="50%">
                    <Stop offset="0%" stopColor="rgba(255,255,255,0.2)" stopOpacity="1" />
                    <Stop offset="100%" stopColor="rgba(0,0,0,0.1)" stopOpacity="1" />
                </RadialGradient>
            </Defs>
            
            <Circle cx="36" cy="36" r="32" fill="url(#coinGrad)" />
            <Circle cx="36" cy="36" r="28" fill="url(#innerGrad)" stroke="#fef08a" strokeWidth="1" />
            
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

// ─── Large Flippable Tarot Card ──────────────────────────────────────────────

interface LargeTarotCardProps {
    tarotCardName: string;
    isRevealed: boolean;
    onReveal: () => void;
}

const LargeTarotCard: React.FC<LargeTarotCardProps> = ({ tarotCardName, isRevealed, onReveal }) => {
    const flipProgress = useSharedValue(0);

    useEffect(() => {
        flipProgress.value = withTiming(isRevealed ? 1 : 0, { duration: 600 });
    }, [isRevealed, flipProgress]);

    const frontStyle = useAnimatedStyle(() => ({
        transform: [
            { perspective: 1200 },
            { rotateY: `${interpolate(flipProgress.value, [0, 1], [180, 360], Extrapolation.CLAMP)}deg` },
        ],
        opacity: interpolate(flipProgress.value, [0, 0.45, 0.55, 1], [0, 0, 1, 1], Extrapolation.CLAMP),
    }));

    const backStyle = useAnimatedStyle(() => ({
        transform: [
            { perspective: 1200 },
            { rotateY: `${interpolate(flipProgress.value, [0, 1], [0, 180], Extrapolation.CLAMP)}deg` },
        ],
        opacity: interpolate(flipProgress.value, [0, 0.45, 0.55, 1], [1, 1, 0, 0], Extrapolation.CLAMP),
    }));

    return (
        <TouchableOpacity
            onPress={() => {
                if (!isRevealed) onReveal();
            }}
            activeOpacity={isRevealed ? 1 : 0.88}
            style={styles.cardContainer}
        >
            {/* BACK */}
            <Reanimated.View style={[styles.cardFace, backStyle]}>
                <LinearGradient
                    colors={['rgba(109,40,217,0.4)', 'rgba(46,5,92,0.95)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.cardGradient}
                >
                    <View style={styles.cardInnerBorder}>
                        <MandalaSVGLarge />
                        <Text style={styles.tapToRevealText}>✦ TAP TO REVEAL ✦</Text>
                    </View>
                </LinearGradient>
            </Reanimated.View>

            {/* FRONT */}
            <Reanimated.View style={[styles.cardFace, styles.cardFaceAbsolute, frontStyle]}>
                <LinearGradient
                    colors={['rgba(60,20,100,1)', 'rgba(20,5,40,1)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.cardGradient}
                >
                    <CardFrameSVG />
                    <View style={styles.cardFrontContent}>
                        <GoldCoinPentacle />
                        <View style={styles.titleZone}>
                            <MysticalText style={styles.tarotCardNameLg} numberOfLines={2}>
                                {tarotCardName}
                            </MysticalText>
                        </View>
                    </View>
                </LinearGradient>
            </Reanimated.View>
        </TouchableOpacity>
    );
};

// ─── Modal Component ─────────────────────────────────────────────────────────

export interface TarotRevealModalProps {
    visible: boolean;
    onClose: () => void;
    tarotCardName: string;
    isRevealed: boolean;
    onReveal: () => void;
    zodiacSign: string;
    personalDailyNumber: number;
    keyword: string;
    interpretation: string;
    connectionText: string;
    labels: {
        title: string;
        subtitle: string;
        astrology: string;
        numerology: string;
        tarot: string;
        dayPrefix: string;
        backButton: string;
    };
}

export const TarotRevealModal: React.FC<TarotRevealModalProps> = ({
    visible,
    onClose,
    tarotCardName,
    isRevealed,
    onReveal,
    zodiacSign,
    personalDailyNumber,
    keyword,
    interpretation,
    connectionText,
    labels,
}) => {
    return (
        <Modal visible={visible} transparent animationType="fade">
            <View style={styles.modalOverlay}>
                <LinearGradient
                    colors={['rgba(15,8,30,0.95)', 'rgba(8,3,15,1)']}
                    style={StyleSheet.absoluteFill}
                />
                
                <View style={styles.modalHeader}>
                    <View style={styles.headerSpacer} />
                    <View style={styles.headerTitles}>
                        <MysticalText style={styles.modalTitle}>{labels.title}</MysticalText>
                        <MysticalText style={styles.modalSubtitle}>{labels.subtitle}</MysticalText>
                    </View>
                    <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={15}>
                        <X color="rgba(255,255,255,0.6)" size={24} />
                    </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    
                    <LargeTarotCard 
                        tarotCardName={tarotCardName} 
                        isRevealed={isRevealed} 
                        onReveal={onReveal} 
                    />

                    {isRevealed && (
                        <Reanimated.View style={styles.detailsContainer}>
                            <MysticalText style={styles.keywordText}>{keyword}</MysticalText>
                            
                            <View style={styles.divider} />
                            
                            <MysticalText style={styles.interpretationText}>
                                {interpretation}
                            </MysticalText>
                            
                            <View style={styles.connectionBox}>
                                <Text style={styles.connectionText}>
                                    {connectionText}
                                </Text>
                            </View>
                        </Reanimated.View>
                    )}

                </ScrollView>

                <View style={styles.footer}>
                    {/* Small metrics row */}
                    <View style={styles.metricsRow}>
                        <View style={styles.metricItem}>
                            <Text style={styles.metricLabel}>{labels.astrology}</Text>
                            <Text style={styles.metricValue}>{zodiacSign}</Text>
                        </View>
                        <View style={styles.metricDivider} />
                        <View style={styles.metricItem}>
                            <Text style={styles.metricLabel}>{labels.numerology}</Text>
                            <Text style={styles.metricValue}>{labels.dayPrefix} {personalDailyNumber}</Text>
                        </View>
                        <View style={styles.metricDivider} />
                        <View style={styles.metricItem}>
                            <Text style={styles.metricLabel}>{labels.tarot}</Text>
                            <Text style={styles.metricValue} numberOfLines={1}>{tarotCardName}</Text>
                        </View>
                    </View>

                    {/* Primary CTA */}
                    <TouchableOpacity style={styles.primaryBtn} onPress={onClose} activeOpacity={0.8}>
                        <LinearGradient
                            colors={['#d4af37', '#b58e2a']}
                            style={StyleSheet.absoluteFill}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                        />
                        <Text style={styles.primaryBtnText}>{labels.backButton}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 60,
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    headerSpacer: {
        width: 40,
    },
    headerTitles: {
        flex: 1,
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 20,
        color: Colors.text,
        marginBottom: 4,
    },
    modalSubtitle: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.6)',
        letterSpacing: 0.5,
    },
    closeBtn: {
        width: 40,
        alignItems: 'flex-end',
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingBottom: 40,
        alignItems: 'center',
    },
    // Large Card
    cardContainer: {
        width: width * 0.65,
        aspectRatio: 0.6,
        marginVertical: 20,
        borderRadius: 24,
    },
    cardFace: {
        width: '100%',
        height: '100%',
        borderRadius: 24,
        // Shadow/glow
        shadowColor: '#a855f7',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 24,
        elevation: 10,
    },
    cardFaceAbsolute: {
        position: 'absolute',
        top: 0,
        left: 0,
    },
    cardGradient: {
        flex: 1,
        borderRadius: 24,
        padding: 8,
    },
    cardInnerBorder: {
        flex: 1,
        borderWidth: 1.5,
        borderColor: 'rgba(212,175,55,0.35)',
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    tapToRevealText: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 2,
        color: 'rgba(212,175,55,0.85)',
        marginTop: 30,
        textAlign: 'center',
    },
    cardFrontContent: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    coinContainer: {
        width: 80,
        height: 80,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 40,
    },
    coinGlow: {
        position: 'absolute',
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#fde047',
        shadowColor: '#fde047',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 24,
        elevation: 10,
    },
    titleZone: {
        paddingHorizontal: 16,
        paddingVertical: 14,
        backgroundColor: 'rgba(20,8,40,0.6)',
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.4)',
        borderRadius: 8,
        width: '100%',
        alignItems: 'center',
        shadowColor: '#d4af37',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5,
    },
    tarotCardNameLg: {
        fontSize: 22,
        color: '#f3e8ff',
        textAlign: 'center',
        lineHeight: 28,
        letterSpacing: 0.5,
    },
    // Details
    detailsContainer: {
        width: '100%',
        alignItems: 'center',
        marginTop: 10,
    },
    keywordText: {
        fontSize: 14,
        color: 'rgba(212,175,55,0.95)',
        letterSpacing: 2,
        textTransform: 'uppercase',
        marginBottom: 16,
    },
    divider: {
        width: 40,
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.2)',
        marginBottom: 16,
    },
    interpretationText: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.9)',
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 20,
    },
    connectionBox: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        width: '100%',
    },
    connectionText: {
        fontSize: 13,
        color: 'rgba(255,255,255,0.7)',
        textAlign: 'center',
        lineHeight: 18,
    },
    // Footer
    footer: {
        paddingHorizontal: 24,
        paddingBottom: 40,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.05)',
        backgroundColor: 'rgba(8,3,15,0.9)',
    },
    metricsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    metricItem: {
        flex: 1,
        alignItems: 'center',
    },
    metricDivider: {
        width: 1,
        height: 24,
        backgroundColor: 'rgba(255,255,255,0.15)',
    },
    metricLabel: {
        fontSize: 10,
        color: 'rgba(255,255,255,0.4)',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 4,
    },
    metricValue: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.85)',
        fontWeight: '600',
    },
    primaryBtn: {
        height: 56,
        borderRadius: 28,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryBtnText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#000',
        letterSpacing: 0.5,
    },
});
