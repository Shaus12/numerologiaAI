import React, { useState, useCallback } from 'react';
import {
    View,
    StyleSheet,
    Modal,
    Pressable,
    Text,
    ScrollView,
    Platform,
    TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Line, RadialGradient, Stop } from 'react-native-svg';
import { MysticalText } from '../ui/MysticalText';
import { Colors } from '../../constants/Colors';
import { zodiacGlyphForBirthdate } from '../../utils/cosmicHeroBadges';
import { X } from 'lucide-react-native';

function toDisplayNumber(v: number | string | undefined): number {
    if (v === undefined || v === null) return 0;
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    const n = parseInt(String(v).replace(/\D/g, ''), 10);
    return Number.isFinite(n) ? n : 0;
}

export type NodeKind = 'lifePath' | 'destiny' | 'soulUrge' | 'personality';

export type NumerologyMapSectionProps = {
    lifePath: number | string | undefined;
    destiny: number | string | undefined;
    soulUrge: number | string | undefined;
    personality: number | string | undefined;
    destinyLabel: string;
    soulUrgeLabel: string;
    personalityLabel: string;
    lifePathLabel: string;
    mapTitle: string;
    birthdate?: string | null;
    sunCaption: string;
    explanations: Record<NodeKind, string>;
    closeLabel: string;
    tapHint: string;
};

const MAP_W = 300;
const MAP_H = 328;
const CX = MAP_W / 2;
const CY = MAP_H / 2;

/** Sun-sign orb is centered on (CX, CY); chip stacks below so dashed rings align with the core */
const CORE_ORB_SIZE = 100;
const CORE_ORB_R = CORE_ORB_SIZE / 2;

const NODE_ORB_SIZE = 48;
const NODE_HALF = NODE_ORB_SIZE / 2;
/** Distance from map center to each satellite orb center */
const ORBIT_RADIUS = 96;

const SPOKE_ANGLES = [-90, 30, 150] as const;
const SPOKE_LEN = ORBIT_RADIUS + NODE_HALF + 6;

/** Decorative rings (CX, CY = geometric center = core orb center) */
const GLOW_R = Math.min(MAP_W, MAP_H) * 0.42;
const OUTER_DASH_R = ORBIT_RADIUS + NODE_HALF + 14;
const INNER_DASH_R = ORBIT_RADIUS - 24;

function OrbitalBackdrop() {
    return (
        <Svg width={MAP_W} height={MAP_H} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
                <RadialGradient id="cosmicGlow" cx="50%" cy="50%" rx="55%" ry="55%">
                    <Stop offset="0%" stopColor="rgba(155, 89, 182, 0.28)" />
                    <Stop offset="45%" stopColor="rgba(26, 15, 46, 0.35)" />
                    <Stop offset="100%" stopColor="rgba(8, 6, 18, 0)" />
                </RadialGradient>
            </Defs>
            <Circle cx={CX} cy={CY} r={GLOW_R} fill="url(#cosmicGlow)" />
            <Circle
                cx={CX}
                cy={CY}
                r={OUTER_DASH_R}
                fill="none"
                stroke="rgba(212, 175, 55, 0.22)"
                strokeWidth={1}
                strokeDasharray="6 10"
            />
            <Circle
                cx={CX}
                cy={CY}
                r={INNER_DASH_R}
                fill="none"
                stroke="rgba(155, 89, 182, 0.35)"
                strokeWidth={1}
                strokeDasharray="4 8"
            />
            {SPOKE_ANGLES.map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const x2 = CX + Math.cos(rad) * SPOKE_LEN;
                const y2 = CY + Math.sin(rad) * SPOKE_LEN;
                return (
                    <Line
                        key={deg}
                        x1={CX}
                        y1={CY}
                        x2={x2}
                        y2={y2}
                        stroke="rgba(212, 175, 55, 0.28)"
                        strokeWidth={1.5}
                    />
                );
            })}
            <Circle cx={CX} cy={CY} r={4} fill="rgba(212, 175, 55, 0.5)" />
        </Svg>
    );
}

export function NumerologyMapSection({
    lifePath,
    destiny,
    soulUrge,
    personality,
    destinyLabel,
    soulUrgeLabel,
    personalityLabel,
    lifePathLabel,
    mapTitle,
    birthdate,
    sunCaption,
    explanations,
    closeLabel,
    tapHint,
}: NumerologyMapSectionProps) {
    const lp = toDisplayNumber(lifePath);
    const de = toDisplayNumber(destiny);
    const su = toDisplayNumber(soulUrge);
    const pe = toDisplayNumber(personality);

    const zodiac = birthdate ? zodiacGlyphForBirthdate(birthdate) : { sign: '', glyph: '✦' };

    const [openKind, setOpenKind] = useState<NodeKind | null>(null);

    const openExplain = useCallback((k: NodeKind) => () => setOpenKind(k), []);
    const closeExplain = useCallback(() => setOpenKind(null), []);

    const modalTitle =
        openKind === 'lifePath'
            ? lifePathLabel
            : openKind === 'destiny'
              ? destinyLabel
              : openKind === 'soulUrge'
                ? soulUrgeLabel
                : openKind === 'personality'
                  ? personalityLabel
                  : '';

    const modalBody = openKind ? explanations[openKind] : '';

    if (lp <= 0 && de <= 0 && su <= 0 && pe <= 0) {
        return null;
    }

    /** Anchor at orbit center; inner column centers orb + label on that point */
    const nodeAnchorStyle = (angleDeg: number) => {
        const rad = (angleDeg * Math.PI) / 180;
        return {
            position: 'absolute' as const,
            left: CX + Math.cos(rad) * ORBIT_RADIUS,
            top: CY + Math.sin(rad) * ORBIT_RADIUS,
            width: 0,
            height: 0,
            alignItems: 'center' as const,
            zIndex: 25,
        };
    };

    return (
        <View style={styles.mapSection}>
            <MysticalText variant="subtitle" style={styles.mapSectionTitle}>
                {mapTitle}
            </MysticalText>

            <View style={styles.mapOuter}>
                <LinearGradient
                    colors={['rgba(26, 15, 46, 0.95)', 'rgba(8, 6, 18, 0.98)', 'rgba(12, 8, 22, 1)']}
                    style={styles.mapGradientFrame}
                >
                    <View style={styles.mapGraphic}>
                        <OrbitalBackdrop />
                        {/* Core orb centered on map axis; chip below — rings SVG shares same center */}
                        <View style={styles.mapCoreColumn} pointerEvents="box-none">
                        <TouchableOpacity
                            style={styles.mapCoreWrap}
                            onPress={openExplain('lifePath')}
                            activeOpacity={0.88}
                            accessibilityRole="button"
                            accessibilityLabel={lifePathLabel}
                        >
                            <LinearGradient
                                colors={['rgba(212, 175, 55, 0.35)', 'rgba(80, 50, 120, 0.55)', 'rgba(16, 10, 28, 0.92)']}
                                start={{ x: 0.2, y: 0 }}
                                end={{ x: 0.9, y: 1 }}
                                style={styles.cosmicCoreOrb}
                            >
                                <Text style={styles.glyphMain} allowFontScaling maxFontSizeMultiplier={1.15}>
                                    {zodiac.glyph}
                                </Text>
                                <MysticalText style={styles.sunCaption}>{sunCaption}</MysticalText>
                                <MysticalText style={styles.signName} numberOfLines={1}>
                                    {zodiac.sign || '—'}
                                </MysticalText>
                            </LinearGradient>
                            <View style={styles.lpChip}>
                                <MysticalText style={styles.lpChipLabel} numberOfLines={1}>
                                    {lifePathLabel}
                                </MysticalText>
                                <MysticalText style={styles.lpChipNum}>{lp > 0 ? lp : '—'}</MysticalText>
                            </View>
                        </TouchableOpacity>
                        </View>

                        <View style={nodeAnchorStyle(-90)} pointerEvents="box-none">
                            <TouchableOpacity
                                style={styles.mapNodeInner}
                                onPress={openExplain('destiny')}
                                activeOpacity={0.88}
                            >
                                <LinearGradient
                                    colors={['rgba(155, 89, 182, 0.35)', 'rgba(12, 8, 22, 0.92)']}
                                    style={[styles.nodeOrb, { borderColor: Colors.secondary }]}
                                >
                                    <MysticalText style={[styles.mapNodeValue, { color: Colors.secondary }]}>{de}</MysticalText>
                                </LinearGradient>
                                <MysticalText variant="caption" style={styles.mapNodeLabel}>
                                    {destinyLabel}
                                </MysticalText>
                            </TouchableOpacity>
                        </View>

                        <View style={nodeAnchorStyle(30)} pointerEvents="box-none">
                            <TouchableOpacity
                                style={styles.mapNodeInner}
                                onPress={openExplain('soulUrge')}
                                activeOpacity={0.88}
                            >
                                <LinearGradient
                                    colors={['rgba(52, 152, 219, 0.28)', 'rgba(12, 8, 22, 0.92)']}
                                    style={[styles.nodeOrb, { borderColor: '#5dade2' }]}
                                >
                                    <MysticalText style={[styles.mapNodeValue, { color: '#5dade2' }]}>{su}</MysticalText>
                                </LinearGradient>
                                <MysticalText variant="caption" style={styles.mapNodeLabel}>
                                    {soulUrgeLabel}
                                </MysticalText>
                            </TouchableOpacity>
                        </View>

                        <View style={nodeAnchorStyle(150)} pointerEvents="box-none">
                            <TouchableOpacity
                                style={styles.mapNodeInner}
                                onPress={openExplain('personality')}
                                activeOpacity={0.88}
                            >
                                <LinearGradient
                                    colors={['rgba(231, 76, 60, 0.22)', 'rgba(12, 8, 22, 0.92)']}
                                    style={[styles.nodeOrb, { borderColor: '#ec7063' }]}
                                >
                                    <MysticalText style={[styles.mapNodeValue, { color: '#ec7063' }]}>{pe}</MysticalText>
                                </LinearGradient>
                                <MysticalText variant="caption" style={styles.mapNodeLabel}>
                                    {personalityLabel}
                                </MysticalText>
                            </TouchableOpacity>
                        </View>
                    </View>
                </LinearGradient>

                <View style={styles.mapLegend}>
                    <View style={styles.mapLegendItem}>
                        <View style={[styles.mapDot, { backgroundColor: Colors.secondary }]} />
                        <MysticalText variant="caption" style={styles.mapLegendText}>
                            {destinyLabel}: {de}
                        </MysticalText>
                    </View>
                    <View style={styles.mapLegendItem}>
                        <View style={[styles.mapDot, { backgroundColor: '#3498db' }]} />
                        <MysticalText variant="caption" style={styles.mapLegendText}>
                            {soulUrgeLabel}: {su}
                        </MysticalText>
                    </View>
                    <View style={styles.mapLegendItem}>
                        <View style={[styles.mapDot, { backgroundColor: '#e74c3c' }]} />
                        <MysticalText variant="caption" style={styles.mapLegendText}>
                            {personalityLabel}: {pe}
                        </MysticalText>
                    </View>
                </View>
                <MysticalText variant="caption" style={styles.tapHint}>
                    {tapHint}
                </MysticalText>
            </View>

            <Modal visible={openKind !== null} transparent animationType="slide" onRequestClose={closeExplain}>
                <Pressable style={styles.modalOverlay} onPress={closeExplain}>
                    <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
                        <View style={styles.sheetHandle} />
                        <View style={styles.sheetHeader}>
                            <MysticalText variant="h2" style={styles.sheetTitle}>
                                {modalTitle}
                            </MysticalText>
                            <TouchableOpacity onPress={closeExplain} hitSlop={12} style={styles.sheetClose}>
                                <X color={Colors.textSecondary} size={22} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView
                            style={styles.sheetScroll}
                            showsVerticalScrollIndicator={false}
                            bounces={false}
                        >
                            <MysticalText style={styles.sheetBody}>{modalBody}</MysticalText>
                        </ScrollView>
                        <TouchableOpacity style={styles.sheetDone} onPress={closeExplain} activeOpacity={0.85}>
                            <MysticalText style={styles.sheetDoneText}>{closeLabel}</MysticalText>
                        </TouchableOpacity>
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    mapSection: {
        marginBottom: 24,
    },
    mapSectionTitle: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.textSecondary,
        letterSpacing: 2,
        marginBottom: 14,
        textTransform: 'uppercase',
    },
    mapOuter: {
        borderRadius: 22,
        overflow: 'hidden',
    },
    mapGradientFrame: {
        borderRadius: 22,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.25)',
        paddingVertical: 14,
        paddingHorizontal: 4,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 12 },
                shadowOpacity: 0.45,
                shadowRadius: 20,
            },
            android: { elevation: 14 },
        }),
    },
    mapGraphic: {
        position: 'relative',
        width: MAP_W,
        height: MAP_H,
        alignSelf: 'center',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'visible',
    },
    mapCoreColumn: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: CY - CORE_ORB_R,
        alignItems: 'center',
        zIndex: 20,
    },
    mapCoreWrap: {
        alignItems: 'center',
        maxWidth: MAP_W - 24,
    },
    cosmicCoreOrb: {
        width: CORE_ORB_SIZE,
        height: CORE_ORB_SIZE,
        borderRadius: CORE_ORB_R,
        borderWidth: 2,
        borderColor: 'rgba(212, 175, 55, 0.55)',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 8,
        paddingVertical: 8,
        ...Platform.select({
            ios: {
                shadowColor: Colors.primary,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.45,
                shadowRadius: 12,
            },
            android: { elevation: 8 },
        }),
    },
    glyphMain: {
        fontSize: 34,
        lineHeight: 38,
        textAlign: 'center',
        color: Colors.primary,
    },
    sunCaption: {
        marginTop: 2,
        fontSize: 9,
        fontWeight: '700',
        letterSpacing: 1.2,
        textTransform: 'uppercase',
        color: 'rgba(244, 228, 180, 0.75)',
    },
    signName: {
        marginTop: 2,
        fontSize: 11,
        fontWeight: '600',
        color: 'rgba(255, 255, 255, 0.88)',
        textAlign: 'center',
    },
    lpChip: {
        marginTop: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        flexShrink: 1,
        backgroundColor: 'rgba(212, 175, 55, 0.15)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.35)',
    },
    lpChipLabel: {
        fontSize: 9,
        fontWeight: '700',
        letterSpacing: 0.8,
        color: 'rgba(244, 228, 180, 0.85)',
        textTransform: 'uppercase',
    },
    lpChipNum: {
        fontSize: 15,
        fontWeight: '800',
        color: Colors.primary,
    },
    /** Pull up so orb center sits on the orbit anchor (parent is 0×0 at that point). */
    mapNodeInner: {
        alignItems: 'center',
        marginTop: -NODE_HALF,
    },
    nodeOrb: {
        width: NODE_ORB_SIZE,
        height: NODE_ORB_SIZE,
        borderRadius: NODE_ORB_SIZE / 2,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
        ...Platform.select({
            ios: {
                shadowColor: '#fff',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.15,
                shadowRadius: 8,
            },
            android: { elevation: 6 },
        }),
    },
    mapNodeValue: {
        fontSize: 18,
        fontWeight: '800',
    },
    mapNodeLabel: {
        marginTop: 5,
        fontSize: 9,
        fontWeight: '700',
        letterSpacing: 0.6,
        color: 'rgba(220, 218, 235, 0.88)',
        textAlign: 'center',
        maxWidth: 72,
    },
    mapLegend: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 12,
        marginTop: 6,
        paddingHorizontal: 16,
        paddingBottom: 8,
    },
    mapLegendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    mapDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    mapLegendText: {
        fontSize: 10,
        color: Colors.textSecondary,
    },
    tapHint: {
        textAlign: 'center',
        marginTop: 4,
        marginBottom: 10,
        opacity: 0.55,
        fontSize: 10,
        letterSpacing: 0.4,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: '#12081c',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingHorizontal: 22,
        paddingBottom: 28,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.22)',
        maxHeight: '52%',
    },
    sheetHandle: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.15)',
        marginTop: 10,
        marginBottom: 6,
    },
    sheetHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 12,
    },
    sheetTitle: {
        flex: 1,
        fontSize: 20,
        color: Colors.primary,
        lineHeight: 26,
    },
    sheetClose: {
        padding: 4,
    },
    sheetScroll: {
        maxHeight: 220,
    },
    sheetBody: {
        fontSize: 15,
        lineHeight: 24,
        color: 'rgba(248, 246, 255, 0.92)',
    },
    sheetDone: {
        marginTop: 18,
        alignSelf: 'center',
        paddingVertical: 12,
        paddingHorizontal: 28,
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
