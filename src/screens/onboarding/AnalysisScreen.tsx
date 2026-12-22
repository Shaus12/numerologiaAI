import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View, Text, Pressable, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { Moon, Hash, ScrollText } from 'lucide-react-native';

import { MysticalText } from '../../components/ui/MysticalText';
import { Colors } from '../../constants/Colors';
import { RootStackParamList } from '../../navigation/types';
import { useSettings } from '../../context/SettingsContext';
import { AnalysisMagicalBackground } from '../../components/analysis/AnalysisMagicalBackground';
import { persistOnboardingResumeForPaywall } from '../../utils/onboardingResumeStorage';
import { getCosmicBlueprintTeaserFallback } from '../../services/ai';
import { getCosmicPreviewPayload } from '../../utils/cosmicPreviewCache';
import { heroTarotMajorArcana, zodiacGlyphForBirthdate } from '../../utils/cosmicHeroBadges';
import { useOnboardingStore } from '../../../store/onboardingStore';
import { NumerologyEngine } from '../../utils/numerology';

type Props = NativeStackScreenProps<RootStackParamList, 'Analysis'>;

const TEASER_SECTIONS = [
    { labelKey: 'cosmicPreviewAstrologyLabel' as const, Icon: Moon, delay: 140 },
    { labelKey: 'cosmicPreviewNumerologyLabel' as const, Icon: Hash, delay: 240 },
    { labelKey: 'cosmicPreviewTarotLabel' as const, Icon: ScrollText, delay: 340 },
];

/** Keeps generated preview copy compact while allowing the cards to fit their content. */
const CARD_BODY_MAX_LINES = 4;

export const AnalysisScreen: React.FC<Props> = ({ navigation, route }) => {
    const { t, textDirection, language } = useSettings();
    const storeBirthDate = useOnboardingStore((s) => s.birthDate);
    const storeLifePath = useOnboardingStore((s) => s.lifePathNumber);

    useEffect(() => {
        void persistOnboardingResumeForPaywall();
    }, []);

    const rtl = textDirection === 'right';

    const resolved = useMemo(() => {
        const p = route.params ?? {};
        const cached = getCosmicPreviewPayload();
        const fallback = getCosmicBlueprintTeaserFallback(language);
        const teasers = {
            astrologyTeaser:
                p.astrologyTeaser ??
                cached?.teasers.astrologyTeaser ??
                fallback.astrologyTeaser,
            numerologyTeaser:
                p.numerologyTeaser ??
                cached?.teasers.numerologyTeaser ??
                fallback.numerologyTeaser,
            tarotTeaser:
                p.tarotTeaser ?? cached?.teasers.tarotTeaser ?? fallback.tarotTeaser,
        };
        const birthDate =
            p.birthDate?.trim() ||
            cached?.meta.birthDate?.trim() ||
            storeBirthDate?.trim() ||
            new Date().toISOString().slice(0, 10);
        const lifePathNumber =
            p.lifePathNumber ??
            cached?.meta.lifePathNumber ??
            storeLifePath ??
            NumerologyEngine.calculateLifePath(birthDate) ??
            9;
        return { teasers, birthDate, lifePathNumber };
    }, [language, route.params, storeBirthDate, storeLifePath]);

    const bodyTexts = [
        resolved.teasers.astrologyTeaser,
        resolved.teasers.numerologyTeaser,
        resolved.teasers.tarotTeaser,
    ] as const;

    const { sign, glyph } = zodiacGlyphForBirthdate(resolved.birthDate);
    const tarotHeroName = heroTarotMajorArcana(resolved.birthDate, resolved.lifePathNumber);

    return (
        <View style={styles.root}>
            <AnalysisMagicalBackground />
            <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
                <View style={styles.mainColumn}>
                    <ScrollView
                        style={styles.scroll}
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                        bounces={false}
                    >
                        <Animated.View entering={FadeInDown.duration(560).delay(40)}>
                            <Text style={[styles.headline, rtl && styles.rtlText]} maxFontSizeMultiplier={1.15}>
                                {t('cosmicPreviewHeadline')}
                            </Text>
                            <View style={styles.headlineRule} />
                            <MysticalText variant="caption" style={[styles.subhead, rtl && styles.rtlText]}>
                                {t('cosmicPreviewPillarStrip')}
                            </MysticalText>
                        </Animated.View>

                        <Animated.View entering={FadeInDown.duration(520).delay(80)} style={styles.heroRow}>
                            <View style={[styles.heroBadge, rtl && styles.heroBadgeRtl]}>
                                <Text style={[styles.heroKicker, rtl && styles.rtlText]} numberOfLines={1}>
                                    {t('cosmicPreviewAstrologyLabel')}
                                </Text>
                                <Text style={styles.heroGlyph} accessibilityLabel={sign}>
                                    {glyph}
                                </Text>
                                <Text style={[styles.heroBadgeCaption, rtl && styles.rtlText]} numberOfLines={1}>
                                    {sign}
                                </Text>
                            </View>
                            <View style={[styles.heroBadge, rtl && styles.heroBadgeRtl]}>
                                <Text style={[styles.heroKicker, rtl && styles.rtlText]} numberOfLines={1}>
                                    {t('lifePath')}
                                </Text>
                                <Text style={styles.heroLifePathNum}>{resolved.lifePathNumber}</Text>
                                <Text style={[styles.heroBadgeCaption, rtl && styles.rtlText]} numberOfLines={1}>
                                    {t('cosmicPreviewNumerologyLabel')}
                                </Text>
                            </View>
                            <View style={[styles.heroBadge, rtl && styles.heroBadgeRtl]}>
                                <Text
                                    style={[styles.heroKicker, styles.heroTarotKicker, rtl && styles.rtlText]}
                                    numberOfLines={1}
                                >
                                    {t('cosmicPreviewTarotLabel')}
                                </Text>
                                <Text style={[styles.heroTarotName, rtl && styles.rtlText]} numberOfLines={3}>
                                    {tarotHeroName}
                                </Text>
                            </View>
                        </Animated.View>

                        <View style={styles.teasers}>
                            {TEASER_SECTIONS.map(({ labelKey, Icon, delay }, i) => (
                                <Animated.View
                                    key={labelKey}
                                    entering={FadeInDown.duration(620).delay(delay)}
                                    style={styles.teaserWrap}
                                >
                                    <View style={[styles.teaserCard, rtl && styles.teaserCardRtl]}>
                                        <LinearGradient
                                            colors={['rgba(212, 175, 55, 0.95)', 'rgba(166, 138, 45, 0.65)']}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 0, y: 1 }}
                                            style={[styles.teaserAccentBar, rtl && styles.teaserAccentBarRtl]}
                                        />
                                        <View style={styles.teaserBody}>
                                            <View style={[styles.teaserHeaderRow, rtl && styles.rowRtl]}>
                                                <View style={[styles.iconRing, rtl && styles.iconRingRtl]}>
                                                    <Icon color={Colors.primary} size={22} strokeWidth={1.75} />
                                                </View>
                                                <View style={styles.teaserTitleCol}>
                                                    <Text style={[styles.teaserIndex, rtl && styles.rtlText]}>
                                                        {String(i + 1).padStart(2, '0')}
                                                    </Text>
                                                    <Text style={[styles.teaserLabel, rtl && styles.rtlText]}>
                                                        {t(labelKey)}
                                                    </Text>
                                                </View>
                                            </View>
                                            <View style={styles.teaserCopyShell}>
                                                <Text
                                                    style={[styles.teaserCopy, rtl && styles.rtlText]}
                                                    maxFontSizeMultiplier={1.12}
                                                    numberOfLines={CARD_BODY_MAX_LINES}
                                                    ellipsizeMode="tail"
                                                >
                                                    {bodyTexts[i]}
                                                </Text>
                                            </View>
                                        </View>
                                    </View>
                                </Animated.View>
                            ))}
                        </View>

                        <Animated.View entering={FadeIn.duration(500).delay(420)}>
                            <Text style={[styles.cliffhangerNote, rtl && styles.rtlText]} maxFontSizeMultiplier={1.1}>
                                {t('cosmicPreviewFooterHint')}
                            </Text>
                        </Animated.View>
                    </ScrollView>

                    <LinearGradient
                        colors={['transparent', 'rgba(8, 6, 20, 0.55)', '#080614']}
                        locations={[0, 0.45, 1]}
                        pointerEvents="none"
                        style={styles.bottomFade}
                    />

                    <View style={styles.ctaWrap}>
                        <Pressable
                            style={({ pressed }) => [
                                styles.ctaOuter,
                                pressed && { opacity: 0.94, transform: [{ scale: 0.99 }] },
                            ]}
                            onPress={() => navigation.navigate('Paywall', { variant: 'onboarding' })}
                            accessibilityRole="button"
                            accessibilityLabel={t('cosmicPreviewUnlockCta')}
                        >
                            <LinearGradient
                                colors={Colors.goldGradient as [string, string, string]}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.ctaGradient}
                            >
                                <Text
                                    style={styles.ctaLabel}
                                    numberOfLines={2}
                                    adjustsFontSizeToFit
                                    minimumFontScale={0.82}
                                >
                                    {t('cosmicPreviewUnlockCta')}
                                </Text>
                            </LinearGradient>
                        </Pressable>
                    </View>
                </View>
            </SafeAreaView>
        </View>
    );
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#080614',
    },
    safe: { flex: 1 },
    mainColumn: {
        flex: 1,
        position: 'relative',
    },
    scroll: { flex: 1 },
    scrollContent: {
        paddingHorizontal: 22,
        paddingTop: 8,
        paddingBottom: 112,
    },
    headline: {
        fontSize: 28,
        fontWeight: '700',
        color: '#faf8ff',
        letterSpacing: 0.3,
        lineHeight: 34,
        ...Platform.select({
            ios: { fontFamily: 'Avenir Next' },
            android: { fontFamily: 'sans-serif-medium' },
        }),
    },
    headlineRule: {
        height: 2,
        width: 56,
        borderRadius: 1,
        backgroundColor: 'rgba(212, 175, 55, 0.55)',
        marginTop: 14,
        marginBottom: 12,
    },
    subhead: {
        fontSize: 13,
        letterSpacing: 2,
        color: 'rgba(180, 186, 204, 0.85)',
        textTransform: 'uppercase',
        marginBottom: 8,
    },
    heroRow: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 20,
        marginBottom: 6,
    },
    heroBadgeRtl: {},
    heroBadge: {
        flex: 1,
        minWidth: 0,
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 8,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.22)',
    },
    heroKicker: {
        fontSize: 10,
        fontWeight: '600',
        letterSpacing: 1.2,
        color: 'rgba(212, 175, 55, 0.75)',
        textTransform: 'uppercase',
        marginBottom: 6,
        textAlign: 'center',
    },
    heroGlyph: {
        fontSize: 30,
        lineHeight: 34,
        marginBottom: 4,
    },
    heroLifePathNum: {
        fontSize: 30,
        fontWeight: '800',
        color: Colors.primary,
        lineHeight: 34,
        marginBottom: 4,
        ...Platform.select({
            ios: { fontFamily: 'Avenir Next' },
            android: { fontFamily: 'sans-serif-medium' },
        }),
    },
    heroBadgeCaption: {
        fontSize: 11,
        color: 'rgba(200, 206, 220, 0.88)',
        textAlign: 'center',
    },
    /** Tarot column only: remove default kicker bottom gap so spacing is controlled below. */
    heroTarotKicker: {
        marginBottom: 0,
    },
    heroTarotName: {
        fontSize: 12,
        fontWeight: '700',
        lineHeight: 16,
        color: 'rgba(248, 244, 255, 0.96)',
        textAlign: 'center',
        marginTop: 12,
        minHeight: 40,
    },
    teasers: {
        marginTop: 18,
        gap: 14,
    },
    teaserWrap: {},
    teaserCard: {
        flexDirection: 'row',
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.18)',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 12 },
                shadowOpacity: 0.35,
                shadowRadius: 20,
            },
            android: { elevation: 10 },
        }),
    },
    teaserCardRtl: {
        flexDirection: 'row-reverse',
    },
    teaserAccentBar: {
        width: 4,
    },
    teaserAccentBarRtl: {},
    teaserBody: {
        flex: 1,
        paddingVertical: 14,
        paddingHorizontal: 16,
        paddingRight: 18,
        justifyContent: 'flex-start',
    },
    teaserCopyShell: {
        justifyContent: 'flex-start',
    },
    teaserHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 12,
    },
    rowRtl: {
        flexDirection: 'row-reverse',
    },
    iconRing: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.35)',
        backgroundColor: 'rgba(212, 175, 55, 0.08)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconRingRtl: {},
    teaserTitleCol: {
        flex: 1,
    },
    teaserIndex: {
        fontSize: 11,
        fontWeight: '600',
        color: 'rgba(212, 175, 55, 0.75)',
        letterSpacing: 2,
        marginBottom: 4,
        ...Platform.select({
            ios: { fontFamily: 'Avenir Next' },
            android: { fontFamily: 'sans-serif-medium' },
        }),
    },
    teaserLabel: {
        fontSize: 17,
        fontWeight: '700',
        color: 'rgba(248, 244, 255, 0.96)',
        letterSpacing: 0.2,
        ...Platform.select({
            ios: { fontFamily: 'Avenir Next' },
            android: { fontFamily: 'sans-serif-medium' },
        }),
    },
    teaserCopy: {
        fontSize: 15,
        lineHeight: 23,
        color: 'rgba(215, 220, 235, 0.92)',
        fontWeight: '400',
        ...Platform.select({
            ios: { fontFamily: 'Avenir Next' },
            android: { fontFamily: 'sans-serif' },
        }),
    },
    cliffhangerNote: {
        marginTop: 22,
        textAlign: 'center',
        fontSize: 13,
        fontStyle: 'italic',
        color: 'rgba(180, 188, 206, 0.72)',
        letterSpacing: 0.2,
        ...Platform.select({
            ios: { fontFamily: 'Avenir Next' },
            android: { fontFamily: 'sans-serif' },
        }),
    },
    rtlText: {
        textAlign: 'right',
        writingDirection: 'rtl',
    },
    bottomFade: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 76,
        height: 72,
    },
    ctaWrap: {
        paddingHorizontal: 22,
        paddingBottom: 14,
        paddingTop: 8,
        backgroundColor: 'transparent',
    },
    ctaOuter: {
        borderRadius: 28,
        overflow: 'hidden',
        minHeight: 58,
        ...Platform.select({
            ios: {
                shadowColor: Colors.primary,
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.42,
                shadowRadius: 18,
            },
            android: { elevation: 12 },
        }),
    },
    ctaGradient: {
        paddingVertical: 18,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 58,
    },
    ctaLabel: {
        color: '#1a1408',
        fontWeight: '800',
        fontSize: 17,
        letterSpacing: 0.35,
        textAlign: 'center',
        width: '100%',
        ...Platform.select({
            ios: { fontFamily: 'Avenir Next' },
            android: { fontFamily: 'sans-serif-medium' },
        }),
    },
});
