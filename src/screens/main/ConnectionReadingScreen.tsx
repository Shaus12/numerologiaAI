import React, { useEffect, useState, useMemo } from 'react';
import { StyleSheet, View, ScrollView, ActivityIndicator, TouchableOpacity, Pressable, Share as RNShare } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientBackground } from '../../components/shared/GradientBackground';
import { MysticalText } from '../../components/ui/MysticalText';
import { GlassCard } from '../../components/ui/GlassCard';
import { Button } from '../../components/ui/Button';
import { Colors } from '../../constants/Colors';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useVault } from '../../context/VaultContext';
import { useUser } from '../../context/UserContext';
import { useSettings } from '../../context/SettingsContext';
import { AIService } from '../../services/ai';
import { ArrowLeft, Share2, CheckCircle2, Star, Zap, AlertTriangle } from 'lucide-react-native';
import type { ConnectionCompatibility, RelationshipType } from '../../types/vault';
import { NumerologyEngine } from '../../utils/numerology';
import { ScoreExplanationModal } from '../../components/shared/ScoreExplanationModal';
import { cleanDashes } from '../../utils/cleanDashes';

const RELATIONSHIP_TYPE_KEYS: Record<RelationshipType, string> = {
    Romantic: 'relationshipRomantic',
    Colleague: 'relationshipColleague',
    Family: 'relationshipFamily',
    Friend: 'relationshipFriend',
};

type Props = NativeStackScreenProps<RootStackParamList, 'ConnectionReading'>;

function parseConnectionReading(
    raw: string,
    connectionName: string,
    connectionBirthdate: string,
    userLifePath: number,
    storedScore?: number
): ConnectionCompatibility | null {
    try {
        let text = raw.trim();
        const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (jsonMatch) text = jsonMatch[1].trim();
        const parsed = JSON.parse(text) as unknown;
        if (!parsed || typeof parsed !== 'object') return null;
        const o = parsed as Record<string, unknown>;
        const score = typeof storedScore === 'number' && storedScore >= 1 && storedScore <= 100
            ? storedScore
            : typeof o.score === 'number' && o.score >= 1 && o.score <= 100
            ? Math.round(o.score)
            : NumerologyEngine.calculateLegacySynergy(userLifePath, connectionName, connectionBirthdate);
        const title = typeof o.title === 'string' ? cleanDashes(o.title.trim()) : '';
        const strengths = Array.isArray(o.strengths)
            ? o.strengths.filter((s): s is string => typeof s === 'string').map((s) => cleanDashes(s.trim()))
            : [];
        const challenges = Array.isArray(o.challenges)
            ? o.challenges.filter((c): c is string => typeof c === 'string').map((c) => cleanDashes(c.trim()))
            : [];
        const summary = typeof o.summary === 'string' ? cleanDashes(o.summary.trim()) : '';
        return { score, title, strengths, challenges, summary };
    } catch {
        return null;
    }
}

function scoreColor(score: number): string {
    if (score >= 75) return '#4caf50'; // success green
    if (score >= 50) return Colors.primary; // gold
    return '#fb923c'; // warm coral for lower / growth
}

export const ConnectionReadingScreen: React.FC<Props> = ({ route, navigation }) => {
    const connectionId = route.params?.connectionId ?? '';
    const { t, language } = useSettings();
    const { getConnectionById, updateConnection } = useVault();
    const { userProfile } = useUser();

    const connection = getConnectionById(connectionId);
    const [rawReading, setRawReading] = useState<string | null>(connection?.cachedReading ?? null);
    const [loading, setLoading] = useState(!connection?.cachedReading);
    const [error, setError] = useState<string | null>(null);
    const [showScoreModal, setShowScoreModal] = useState(false);

    const userLifePath = userProfile?.birthdate
        ? NumerologyEngine.calculateLifePath(userProfile.birthdate)
        : 0;

    const parsed = useMemo(() => (rawReading && connection ? parseConnectionReading(rawReading, connection.name, connection.birthdate, userLifePath, connection.score) : null), [rawReading, connection, userLifePath]);

    const synergyBreakdown = useMemo(() => {
        if (!connection) return null;
        const score = connection.score ?? parsed?.score;
        return NumerologyEngine.getSynergyBreakdown(
            userLifePath,
            connection.name,
            connection.birthdate,
            t,
            score
        );
    }, [userLifePath, connection, parsed?.score, t]);

    const handleBackPress = () => {
        if (navigation.canGoBack()) {
            navigation.goBack();
        } else {
            navigation.navigate('MainTabs', {
                screen: 'Vault',
            } as any);
        }
    };

    const handleShare = () => {
        if (!connection) return;
        const lines: string[] = [
            `${t('connectionReadingTitle')}: ${connection.name} (${t(RELATIONSHIP_TYPE_KEYS[connection.relationshipType] ?? 'relationshipFriend')})`,
            '',
        ];
        if (parsed) {
            lines.push(`${t('compatibilityScore')}: ${parsed.score}/100`);
            lines.push(parsed.title);
            lines.push('');
            if (parsed.strengths.length > 0) {
                lines.push(`${t('strengthsLabel')}:`);
                parsed.strengths.forEach((s) => lines.push(`• ${s}`));
                lines.push('');
            }
            if (parsed.challenges.length > 0) {
                lines.push(`${t('challengesLabel')}:`);
                parsed.challenges.forEach((c) => lines.push(`• ${c}`));
                lines.push('');
            }
            if (parsed.summary) lines.push(parsed.summary);
        } else {
            return;
        }
        lines.push('', '— Echoes: Numerology Map');
        RNShare.share({ message: lines.join('\n'), title: t('connectionReadingTitle') });
    };

    const lang = language ?? userProfile?.language ?? 'English';

    useEffect(() => {
        if (!connection) return;
        if (connection.cachedReading) {
            setRawReading(connection.cachedReading);
            setLoading(false);
            return;
        }

        let cancelled = false;
        setLoading(true);
        setError(null);

        (async () => {
            try {
                const targetScore = connection.score ?? NumerologyEngine.calculateLegacySynergy(userLifePath, connection.name, connection.birthdate);
                const fetchCompatibility = () => AIService.getConnectionCompatibility(
                    userLifePath,
                    connection.birthdate,
                    connection.relationshipType,
                    lang,
                    {
                        identity: userProfile?.identity,
                        score: targetScore,
                        connectionName: connection.name,
                    }
                );

                let result = '';
                let parsedResult: ConnectionCompatibility | null = null;

                try {
                    result = await fetchCompatibility();
                    parsedResult = parseConnectionReading(result, connection.name, connection.birthdate, userLifePath, targetScore);
                } catch (firstErr) {
                    console.warn('[ConnectionReading] First attempt failed, retrying once...', firstErr);
                }

                if (!parsedResult) {
                    try {
                        result = await fetchCompatibility();
                        parsedResult = parseConnectionReading(result, connection.name, connection.birthdate, userLifePath, targetScore);
                    } catch (retryErr) {
                        console.warn('[ConnectionReading] Retry attempt failed:', retryErr);
                    }
                }

                if (!cancelled) {
                    if (parsedResult) {
                        setRawReading(result);
                        await updateConnection(connectionId, { cachedReading: result, score: targetScore });
                    } else {
                        // Guard: if JSON parsing fails, never render raw text. Show honest fallback message.
                        setError(t('somethingWentWrong'));
                    }
                }
            } catch (e) {
                if (!cancelled) {
                    setError(t('somethingWentWrong'));
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        return () => { cancelled = true; };
    }, [connectionId, connection, userLifePath, lang, updateConnection]);

    if (!connection) {
        return (
            <GradientBackground>
                <SafeAreaView style={styles.container}>
                    <Pressable style={styles.backBtn} onPress={handleBackPress} hitSlop={24}>
                        <ArrowLeft color="#fff" size={24} />
                    </Pressable>
                    <MysticalText variant="body">{t('connectionNotFound')}</MysticalText>
                </SafeAreaView>
            </GradientBackground>
        );
    }

    return (
        <GradientBackground>
            <SafeAreaView style={styles.container}>
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.titleRow}>
                        <View>
                            <MysticalText variant="h2" style={styles.title}>{t('connectionReadingTitle')}</MysticalText>
                            <MysticalText variant="body" style={styles.subtitle}>
                                {connection.name} · {t(RELATIONSHIP_TYPE_KEYS[connection.relationshipType] ?? 'relationshipFriend')}
                            </MysticalText>
                        </View>
                        {!loading && parsed && (
                            <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
                                <Share2 color={Colors.primary} size={22} />
                                <MysticalText variant="caption" style={styles.shareBtnLabel}>{t('share')}</MysticalText>
                            </TouchableOpacity>
                        )}
                    </View>

                    {loading && (
                        <View style={styles.loadingWrap}>
                            <ActivityIndicator size="large" color={Colors.primary} />
                            <MysticalText variant="body" style={styles.loadingText}>{t('generatingReading')}</MysticalText>
                        </View>
                    )}

                    {error && (
                        <GlassCard style={styles.card}>
                            <MysticalText variant="body" style={styles.errorText}>{error}</MysticalText>
                            <Button title={t('continue')} variant="primary" onPress={handleBackPress} style={{ marginTop: 16 }} />
                        </GlassCard>
                    )}

                    {!loading && !error && parsed && (
                        <>
                            <TouchableOpacity
                                style={styles.scoreSection}
                                activeOpacity={0.8}
                                onPress={() => setShowScoreModal(true)}
                            >
                                <View style={[styles.scoreRing, { borderColor: scoreColor(parsed.score) }]}>
                                    <MysticalText variant="h1" style={[styles.scoreNumber, { color: scoreColor(parsed.score) }]} allowFontScaling={false}>
                                        {parsed.score}
                                    </MysticalText>
                                </View>
                                <View style={styles.scoreLabelRow}>
                                    <MysticalText variant="body" style={styles.scoreLabel}>{t('compatibilityScore')}</MysticalText>
                                    <View style={styles.tapHintBadge}>
                                        <MysticalText style={styles.tapHintText}>{t('scoreExplainTapHint') || 'ⓘ How it works'}</MysticalText>
                                    </View>
                                </View>
                                <MysticalText variant="h2" style={styles.dashboardTitle}>{parsed.title}</MysticalText>
                            </TouchableOpacity>

                            {parsed.strengths.length > 0 && (
                                <View style={styles.section}>
                                    <View style={styles.sectionHeader}>
                                        <CheckCircle2 size={22} color="#4caf50" />
                                        <MysticalText variant="subtitle" style={styles.sectionTitle}>{t('strengthsLabel')}</MysticalText>
                                    </View>
                                    <GlassCard style={styles.listCard}>
                                        {parsed.strengths.map((item, i) => (
                                            <View key={i} style={styles.listItem}>
                                                <Star size={18} color={Colors.primary} style={styles.listIcon} />
                                                <MysticalText variant="body" style={styles.listItemText}>{item}</MysticalText>
                                            </View>
                                        ))}
                                    </GlassCard>
                                </View>
                            )}

                            {parsed.challenges.length > 0 && (
                                <View style={styles.section}>
                                    <View style={styles.sectionHeader}>
                                        <Zap size={22} color="#e0a030" />
                                        <MysticalText variant="subtitle" style={styles.sectionTitle}>{t('challengesLabel')}</MysticalText>
                                    </View>
                                    <GlassCard style={styles.listCard}>
                                        {parsed.challenges.map((item, i) => (
                                            <View key={i} style={styles.listItem}>
                                                <AlertTriangle size={18} color="#e0a030" style={styles.listIcon} />
                                                <MysticalText variant="body" style={styles.listItemText}>{item}</MysticalText>
                                            </View>
                                        ))}
                                    </GlassCard>
                                </View>
                            )}

                            {parsed.summary ? (
                                <View style={styles.section}>
                                    <MysticalText variant="subtitle" style={[styles.sectionTitle, styles.bottomLineTitle]}>{t('bottomLineLabel')}</MysticalText>
                                    <GlassCard style={styles.summaryCard}>
                                        <MysticalText variant="body" style={styles.summaryText}>{parsed.summary}</MysticalText>
                                    </GlassCard>
                                </View>
                            ) : null}
                        </>
                    )}

                    {!loading && !error && !parsed && (
                        <GlassCard style={styles.card}>
                            <MysticalText variant="body" style={styles.paragraph}>
                                {t('somethingWentWrong')}
                            </MysticalText>
                        </GlassCard>
                    )}
                </ScrollView>

                {/* Rendered AFTER ScrollView so it wins touch events in the overlap area */}
                <Pressable
                    style={({ pressed }) => [styles.backBtn, pressed && styles.backBtnPressed]}
                    onPress={handleBackPress}
                    hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
                >
                    <ArrowLeft color="#fff" size={28} />
                </Pressable>

                {synergyBreakdown && (
                    <ScoreExplanationModal
                        visible={showScoreModal}
                        onClose={() => setShowScoreModal(false)}
                        title={t('scoreExplainTitleCompatibility') || 'Compatibility Calculation'}
                        score={synergyBreakdown.score}
                        tierLabel={synergyBreakdown.tierLabel}
                        formula={`LP ${synergyBreakdown.userLifePath} 🤝 LP ${synergyBreakdown.connLifePath}`}
                        items={[
                            {
                                label: t('scoreExplainBaseResonance') || 'Base Life Path Affinity',
                                value: `${synergyBreakdown.baseScore}%`,
                                note: `LP ${synergyBreakdown.userLifePath} + LP ${synergyBreakdown.connLifePath}`,
                            },
                            {
                                label: t('scoreExplainDestiny') || 'Destiny Resonance',
                                value: `${synergyBreakdown.destinyModifier >= 0 ? '+' : ''}${synergyBreakdown.destinyModifier}%`,
                                note: `${connection.name} (${t('scoreExplainDestiny')} ${synergyBreakdown.connDestiny})`,
                                positive: synergyBreakdown.destinyModifier > 0 ? true : synergyBreakdown.destinyModifier < 0 ? false : null,
                            },
                            {
                                label: t('scoreExplainFineTune') || 'Harmonic Nuance',
                                value: `${synergyBreakdown.fineTune >= 0 ? '+' : ''}${synergyBreakdown.fineTune}%`,
                                positive: synergyBreakdown.fineTune > 0 ? true : synergyBreakdown.fineTune < 0 ? false : null,
                            },
                        ]}
                        explanation={synergyBreakdown.explanation}
                    />
                )}
            </SafeAreaView>
        </GradientBackground>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    backBtn: {
        position: 'absolute',
        top: 44,
        left: 0,
        zIndex: 10,
        padding: 24,
        minWidth: 88,
        minHeight: 88,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
    },
    backBtnPressed: { opacity: 0.7 },
    scrollContent: { padding: 24, paddingTop: 100, paddingBottom: 48 },
    titleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 24,
    },
    title: { marginBottom: 8 },
    subtitle: { opacity: 0.8 },
    shareBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        paddingHorizontal: 12,
    },
    shareBtnLabel: { color: Colors.primary, fontWeight: '600' },
    loadingWrap: { paddingVertical: 48, alignItems: 'center', gap: 16 },
    loadingText: { opacity: 0.8 },
    card: { padding: 24 },
    paragraph: { marginBottom: 16, lineHeight: 24, opacity: 0.95 },
    errorText: { color: Colors.error },

    scoreSection: {
        alignItems: 'center',
        marginBottom: 32,
    },
    scoreRing: {
        width: 120,
        height: 120,
        borderRadius: 60,
        borderWidth: 4,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
        padding: 8,
        overflow: 'visible',
    },
    scoreNumber: {
        fontSize: 44,
        fontWeight: '800',
        lineHeight: 52,
        paddingTop: 2,
    },
    scoreLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 8,
    },
    scoreLabel: {
        opacity: 0.7,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    tapHintBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10,
        backgroundColor: 'rgba(212, 175, 55, 0.15)',
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
    },
    tapHintText: {
        fontSize: 10,
        fontWeight: '700',
        color: Colors.primary,
        letterSpacing: 0.3,
    },
    dashboardTitle: {
        textAlign: 'center',
        color: Colors.primary,
        paddingHorizontal: 16,
    },

    section: { marginBottom: 24 },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    sectionTitle: {
        color: Colors.text,
        fontWeight: '700',
    },
    bottomLineTitle: { marginBottom: 12 },
    listCard: {
        padding: 16,
        paddingVertical: 12,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        marginBottom: 12,
    },
    listIcon: { marginTop: 2 },
    listItemText: { flex: 1, lineHeight: 22, opacity: 0.95 },
    summaryCard: {
        padding: 20,
        borderColor: 'rgba(212, 175, 55, 0.25)',
        borderWidth: 1,
    },
    summaryText: {
        lineHeight: 24,
        opacity: 0.95,
    },
});
