import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Animated, Easing } from 'react-native';
import { GradientBackground } from '../../components/shared/GradientBackground';
import { MysticalText } from '../../components/ui/MysticalText';
import { Colors } from '../../constants/Colors';
import { NumerologyEngine } from '../../utils/numerology';
import {
    AIService,
    getCosmicDeliveredFallback,
    parseCosmicDeliveredJson,
    type CosmicBlueprintDeliveredReading,
} from '../../services/ai';
import { useUser } from '../../context/UserContext';
import { clearOnboardingResume } from '../../utils/onboardingResumeStorage';
import { useSettings } from '../../context/SettingsContext';

interface CalculatingScreenProps {
    userData: {
        name: string;
        birthdate: string;
        language: string;
        [key: string]: any;
    };
    onFinish: (results: any) => void;
}

const STEP_KEYS = ['calcStep1', 'calcStep2', 'calcStep3', 'calcStep4', 'calcStep5'] as const;

export const CalculatingScreen: React.FC<CalculatingScreenProps> = ({ userData, onFinish }) => {
    const { t } = useSettings();
    const [stepIndex, setStepIndex] = useState(0);
    const [spinValue] = useState(new Animated.Value(0));
    const { saveUserProfile, saveNumerologyResults } = useUser();

    useEffect(() => {
        // Start visuals immediately so the loader stays smooth — network/AI work runs async below.
        Animated.loop(
            Animated.timing(spinValue, {
                toValue: 1,
                duration: 4000,
                easing: Easing.linear,
                useNativeDriver: true,
            })
        ).start();

        const interval = setInterval(() => {
            setStepIndex((prev) => (prev < STEP_KEYS.length - 1 ? prev + 1 : prev));
        }, 1500);

        const process = async () => {
            try {
                if (!userData || !userData.birthdate || !userData.name) {
                    console.error('Missing mandatory userData for calculation:', userData);
                }

                const lifePath = NumerologyEngine.calculateLifePath(userData.birthdate || new Date().toISOString());
                const destiny = NumerologyEngine.calculateDestiny(userData.name || 'Seeker');
                const soulUrge = NumerologyEngine.calculateSoulUrge(userData.name || 'Seeker');
                const personality = NumerologyEngine.calculatePersonality(userData.name || 'Seeker');
                const personalYear = NumerologyEngine.calculatePersonalYear(userData.birthdate || new Date().toISOString());
                const dailyNumber = NumerologyEngine.calculateDailyNumber(personalYear);

                let delivered: CosmicBlueprintDeliveredReading;
                const fetchDelivered = () => AIService.generateDeliveredReading({
                    name: userData.name || 'Seeker',
                    birthdate: userData.birthdate || new Date().toISOString(),
                    lifePath,
                    destiny,
                    soulUrge,
                    personality,
                    language: userData.language || 'English',
                    identity: userData.identity,
                    focus: userData.focus,
                    challenge: userData.challenge,
                });

                try {
                    try {
                        const rawJson = await fetchDelivered();
                        delivered = parseCosmicDeliveredJson(rawJson);
                    } catch (firstErr) {
                        console.warn('[CalculatingScreen] First attempt failed, retrying once...', firstErr);
                        const retryJson = await fetchDelivered();
                        delivered = parseCosmicDeliveredJson(retryJson);
                    }
                } catch (parseOrNetworkErr) {
                    console.warn('[CalculatingScreen] Cosmic delivered JSON fetch/parse failed after retry:', parseOrNetworkErr);
                    delivered = getCosmicDeliveredFallback(userData.language || 'English');
                }

                const reading = [
                    delivered.astrology,
                    delivered.numerology,
                    delivered.tarot,
                ].join('\n\n');

                const results = {
                    lifePath,
                    destiny,
                    soulUrge,
                    personality,
                    reading,
                    personalYear,
                    dailyNumber,
                    cosmicTeasers: {
                        astrologyTeaser: delivered.astrology,
                        numerologyTeaser: delivered.numerology,
                        tarotTeaser: delivered.tarot,
                    },
                    birthdate: userData.birthdate || new Date().toISOString(),
                };

                try {
                    await saveUserProfile(userData);
                    await saveNumerologyResults(results);
                    await clearOnboardingResume();
                } catch (saveError) {
                    console.error('Data Save Error:', saveError);
                }

                const displayName = userData.name || 'Seeker';
                const lang = userData.language || 'English';

                setTimeout(() => {
                    onFinish({
                        name: displayName,
                        ...results,
                        language: lang,
                        birthdate: userData.birthdate || new Date().toISOString(),
                        astrologyTeaser: delivered.astrology,
                        numerologyTeaser: delivered.numerology,
                        tarotTeaser: delivered.tarot,
                        promptForNotifications: true,
                    });
                }, 6000);
            } catch (error) {
                console.error('CRITICAL CALCULATION ERROR:', error);
                const fb = getCosmicDeliveredFallback(userData?.language || 'English');
                const reading = [fb.astrology, fb.numerology, fb.tarot].join('\n\n');
                const bd = userData?.birthdate || new Date().toISOString();
                const nm = userData?.name || 'Seeker';
                const py = NumerologyEngine.calculatePersonalYear(bd);
                setTimeout(() => {
                    onFinish({
                        name: nm,
                        lifePath: NumerologyEngine.calculateLifePath(bd),
                        destiny: NumerologyEngine.calculateDestiny(nm),
                        soulUrge: NumerologyEngine.calculateSoulUrge(nm),
                        personality: NumerologyEngine.calculatePersonality(nm),
                        reading,
                        personalYear: py,
                        dailyNumber: NumerologyEngine.calculateDailyNumber(py),
                        cosmicTeasers: {
                            astrologyTeaser: fb.astrology,
                            numerologyTeaser: fb.numerology,
                            tarotTeaser: fb.tarot,
                        },
                        language: userData?.language || 'English',
                        birthdate: bd,
                        astrologyTeaser: fb.astrology,
                        numerologyTeaser: fb.numerology,
                        tarotTeaser: fb.tarot,
                        promptForNotifications: true,
                    });
                }, 8000);
            }
        };

        void process();

        return () => {
            clearInterval(interval);
            spinValue.stopAnimation();
        };
    }, []);

    const spin = spinValue.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg'],
    });

    return (
        <GradientBackground style={styles.container}>
            <View style={styles.content}>
                <Animated.View
                    style={[styles.loaderContainer, { transform: [{ rotate: spin }] }]}
                    pointerEvents="none"
                >
                    <View style={styles.outerCircle} pointerEvents="none" />
                    <View style={styles.innerCircle} pointerEvents="none" />
                    <View style={styles.dot} pointerEvents="none" />
                </Animated.View>

                <MysticalText variant="h2" style={styles.title}>
                    {t('calculatingTitle')}
                </MysticalText>
                <MysticalText variant="body" style={styles.stepText}>
                    {t(STEP_KEYS[stepIndex])}
                </MysticalText>
            </View>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        alignItems: 'center',
    },
    loaderContainer: {
        width: 200,
        height: 200,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 40,
    },
    outerCircle: {
        width: 180,
        height: 180,
        borderRadius: 90,
        borderWidth: 1,
        borderColor: Colors.primary,
        borderStyle: 'dashed',
        position: 'absolute',
    },
    innerCircle: {
        width: 120,
        height: 120,
        borderRadius: 60,
        borderWidth: 2,
        borderColor: Colors.secondary,
        opacity: 0.5,
        position: 'absolute',
    },
    dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: Colors.primary,
        position: 'absolute',
        top: 0,
    },
    title: {
        marginBottom: 10,
    },
    stepText: {
        color: Colors.textSecondary,
        fontStyle: 'italic',
    }
});
