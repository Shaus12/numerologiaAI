import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Platform, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming,
} from 'react-native-reanimated';

import { AnalysisMagicalBackground } from '../../components/analysis/AnalysisMagicalBackground';
import { Colors } from '../../constants/Colors';
import { useSettings } from '../../context/SettingsContext';
import { RootStackParamList } from '../../navigation/types';
import { persistOnboardingResumeForPaywall } from '../../utils/onboardingResumeStorage';
import { useOnboardingStore } from '../../../store/onboardingStore';
import { NumerologyEngine } from '../../utils/numerology';
import {
    AIService,
    getCosmicBlueprintTeaserFallback,
    parseCosmicBlueprintJson,
} from '../../services/ai';
import { buildCalculatingUserPayload } from '../../utils/buildCalculatingUserPayload';
import { setCosmicPreviewPayload } from '../../utils/cosmicPreviewCache';
import type { Language } from '../../utils/translations';

const PULSE_MS = 2800;

const LOADING_MESSAGE_KEYS = [
    'loadingAnalysisStep1',
    'loadingAnalysisStep2',
    'loadingAnalysisStep3',
    'loadingAnalysisStep4',
] as const;

const MIN_DISPLAY_MS = 5200;
const MESSAGE_ROTATE_MS = 1500;

type Props = NativeStackScreenProps<RootStackParamList, 'LoadingAnalysis'>;

export const LoadingAnalysisScreen: React.FC<Props> = ({ navigation }) => {
    const { isRTL, language, t } = useSettings();
    const [messageIndex, setMessageIndex] = useState(0);

    const orbGlow = useSharedValue(0.55);
    const orbCore = useSharedValue(0.45);

    useEffect(() => {
        orbGlow.value = withRepeat(
            withSequence(
                withTiming(1, { duration: PULSE_MS, easing: Easing.inOut(Easing.sin) }),
                withTiming(0.52, { duration: PULSE_MS, easing: Easing.inOut(Easing.sin) }),
            ),
            -1,
            false,
        );
        orbCore.value = withRepeat(
            withSequence(
                withTiming(1, { duration: PULSE_MS * 1.05, easing: Easing.inOut(Easing.sin) }),
                withTiming(0.48, { duration: PULSE_MS * 1.05, easing: Easing.inOut(Easing.sin) }),
            ),
            -1,
            false,
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        void persistOnboardingResumeForPaywall();
    }, []);

    useEffect(() => {
        const id = setInterval(() => {
            setMessageIndex((i) => (i + 1) % LOADING_MESSAGE_KEYS.length);
        }, MESSAGE_ROTATE_MS);
        return () => clearInterval(id);
    }, []);

    useEffect(() => {
        let cancelled = false;
        const lang = language as Language;

        const run = async () => {
            const started = Date.now();
            let teasers = getCosmicBlueprintTeaserFallback(lang);
            let birthDate = new Date().toISOString().slice(0, 10);
            let lifePathNumber = 9;

            try {
                const s = useOnboardingStore.getState();
                birthDate = s.birthDate?.trim() || birthDate;
                lifePathNumber =
                    s.lifePathNumber ?? NumerologyEngine.calculateLifePath(birthDate) ?? 9;
                const payload = buildCalculatingUserPayload(s, lang);
                const nm = payload.name?.trim() || 'Seeker';
                const fetchTeasers = () => AIService.generateReading({
                    name: nm,
                    birthdate: payload.birthdate,
                    lifePath: lifePathNumber,
                    destiny: NumerologyEngine.calculateDestiny(nm),
                    soulUrge: NumerologyEngine.calculateSoulUrge(nm),
                    personality: NumerologyEngine.calculatePersonality(nm),
                    language: payload.language,
                    identity: payload.identity,
                    focus: payload.focus,
                    challenge: payload.challenge,
                });

                try {
                    const raw = await fetchTeasers();
                    teasers = parseCosmicBlueprintJson(raw);
                } catch (firstErr) {
                    console.warn('[LoadingAnalysis] First AI teaser fetch/parse attempt failed, retrying once...', firstErr);
                    const rawRetry = await fetchTeasers();
                    teasers = parseCosmicBlueprintJson(rawRetry);
                }
            } catch (e) {
                console.warn('[LoadingAnalysis] AI teaser fetch/parse failed after retry, using honest fallback:', e);
            }

            const elapsed = Date.now() - started;
            if (elapsed < MIN_DISPLAY_MS) {
                await new Promise<void>((r) => setTimeout(r, MIN_DISPLAY_MS - elapsed));
            }
            if (cancelled) return;

            setCosmicPreviewPayload(teasers, { birthDate, lifePathNumber });
            navigation.replace('Analysis', {
                astrologyTeaser: teasers.astrologyTeaser,
                numerologyTeaser: teasers.numerologyTeaser,
                tarotTeaser: teasers.tarotTeaser,
                birthDate,
                lifePathNumber,
            });
        };

        void run();
        return () => {
            cancelled = true;
        };
    }, [language, navigation]);

    const orbOuterStyle = useAnimatedStyle(() => ({
        opacity: 0.12 + orbGlow.value * 0.42,
        transform: [{ scale: 0.92 + orbGlow.value * 0.14 }],
    }));

    const orbMidStyle = useAnimatedStyle(() => ({
        opacity: 0.18 + orbCore.value * 0.5,
        transform: [{ scale: 0.88 + orbCore.value * 0.12 }],
    }));

    const orbInnerStyle = useAnimatedStyle(() => ({
        opacity: 0.35 + (orbGlow.value + orbCore.value) * 0.22,
        transform: [{ scale: 0.82 + orbGlow.value * 0.1 }],
    }));

    return (
        <View style={styles.root}>
            <AnalysisMagicalBackground />
            <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
                <View style={styles.center}>
                    <View style={styles.orbWrap}>
                        <Animated.View style={[styles.orbOuter, orbOuterStyle]} pointerEvents="none" />
                        <Animated.View style={[styles.orbMid, orbMidStyle]} pointerEvents="none" />
                        <Animated.View style={[styles.orbInner, orbInnerStyle]} pointerEvents="none" />
                    </View>

                    <Text
                        style={[styles.statusText, isRTL && styles.statusTextRtl]}
                        numberOfLines={3}
                    >
                    {t(LOADING_MESSAGE_KEYS[messageIndex])}
                    </Text>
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
    safe: {
        flex: 1,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
    },
    orbWrap: {
        width: 140,
        height: 140,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 40,
    },
    orbOuter: {
        position: 'absolute',
        width: 132,
        height: 132,
        borderRadius: 66,
        backgroundColor: Colors.primary,
    },
    orbMid: {
        position: 'absolute',
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: 'rgba(255, 236, 190, 0.55)',
    },
    orbInner: {
        position: 'absolute',
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: 'rgba(255, 248, 220, 0.85)',
        ...Platform.select({
            ios: {
                shadowColor: Colors.primary,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.65,
                shadowRadius: 18,
            },
            android: { elevation: 12 },
        }),
    },
    statusText: {
        color: 'rgba(232, 224, 255, 0.92)',
        fontSize: 17,
        lineHeight: 24,
        textAlign: 'center',
        fontWeight: '500',
        letterSpacing: 0.2,
        minHeight: 72,
        ...Platform.select({
            ios: { fontFamily: 'Avenir Next' },
            android: { fontFamily: 'sans-serif-medium' },
        }),
    },
    statusTextRtl: {
        writingDirection: 'rtl',
    },
});
