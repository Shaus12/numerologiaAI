import React, { useState, useEffect } from 'react';
import { StyleSheet, View, TextInput, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator, Alert, Modal, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GradientBackground } from '../../components/shared/GradientBackground';
import { MysticalText } from '../../components/ui/MysticalText';
import { GlassCard } from '../../components/ui/GlassCard';
import { Button } from '../../components/ui/Button';
import { Colors } from '../../constants/Colors';
import { Send, Sparkles, Lock, ArrowLeft, Share, History, X, RefreshCcw } from 'lucide-react-native';
import { Share as RNShare } from 'react-native';
import Purchases, { PurchasesPackage } from 'react-native-purchases';
import { LinearGradient } from 'expo-linear-gradient';
import { AIService } from '../../services/ai';
import { getAppPersonalDayMeaning } from '../../services/aiPromptRules';
import { useSettings } from '../../context/SettingsContext';
import { zodiacGlyphForBirthdate } from '../../utils/cosmicHeroBadges';
import {
    getDeterministicDailyCosmic,
    getDailyCosmicSnapshot,
    formatCardWithNaturalArticle,
    DailyCosmicSnapshot,
} from '../../utils/dailyCosmic';
import { useRevenueCat } from '../../context/RevenueCatContext';
import { useUser } from '../../context/UserContext';
import { useOnboardingStore } from '../../../store/onboardingStore';
import { usePathStore, type PathCheckIn } from '../../../store/pathStore';
import { getDailyGuidancePathContext } from '../../utils/pathPersonalizationStorage';
import { getPersonalizedOracleGreeting, getPersonalizedOraclePrompts } from '../../utils/oraclePersonalization';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { StackScreenProps } from '@react-navigation/stack';

type Props = CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList, 'Oracle'>,
    StackScreenProps<RootStackParamList>
>;

interface Message {
    id: string;
    text: string;
    sender: 'user' | 'oracle';
}

export const OracleScreen: React.FC<Props> = ({ route, navigation }) => {
    const { language, t } = useSettings();
    const { isPro } = useRevenueCat();
    const { userProfile, numerologyResults } = useUser();

    // Use context (persistent) data as primary, route.params as fallback
    const lifePath = numerologyResults?.lifePath ?? route.params?.lifePath ?? 0;
    const birthdate = userProfile?.birthdate || '';
    const lp = typeof lifePath === 'number' ? lifePath : parseInt(String(lifePath).replace(/\D/g, ''), 10) || 1;

    // Single source of truth for daily cosmic data (tarot draw + personal daily number)
    const [cosmicData, setCosmicData] = useState<DailyCosmicSnapshot>(() =>
        getDeterministicDailyCosmic(birthdate, userProfile?.name)
    );

    useEffect(() => {
        setCosmicData(getDeterministicDailyCosmic(birthdate, userProfile?.name));
    }, [birthdate, userProfile?.name]);

    useFocusEffect(
        React.useCallback(() => {
            let active = true;
            getDailyCosmicSnapshot(userProfile).then((snapshot) => {
                if (active) {
                    setCosmicData(snapshot);
                }
            });
            return () => {
                active = false;
            };
        }, [userProfile])
    );

    const dailyTarotCard = cosmicData.tarotCardName || 'a mystic card';
    const dailyNum = cosmicData.personalDailyNumber;
    const zodiacSign = (cosmicData.zodiacSign && cosmicData.zodiacSign !== '—')
        ? cosmicData.zodiacSign
        : (birthdate ? zodiacGlyphForBirthdate(birthdate).sign : 'your star');

    const formattedCard = formatCardWithNaturalArticle(dailyTarotCard);

    const userGender = userProfile?.identity || userProfile?.gender || useOnboardingStore.getState().gender;
    const pathCurrentDay = usePathStore((s) => s.currentDay);
    const pathBranch = usePathStore((s) => s.branch);
    const pathCheckIns = usePathStore((s) => s.checkIns);

    const pathContext = React.useMemo(() => {
        return getDailyGuidancePathContext(userProfile, language as any, userGender);
    }, [userProfile, language, userGender, pathCurrentDay, pathBranch, pathCheckIns]);

    const latestReflection = React.useMemo(() => {
        const allCheckIns = Object.values(pathCheckIns) as PathCheckIn[];
        const latestWithText = allCheckIns
            .filter((ci) => (ci.stepAnswer && ci.stepAnswer.trim().length > 0) || (ci.text && ci.text.trim().length > 0))
            .sort((a, b) => b.day - a.day)[0];
        return latestWithText?.stepAnswer?.trim() || latestWithText?.text?.trim();
    }, [pathCheckIns]);

    const getDynamicGreeting = () => {
        return getPersonalizedOracleGreeting({
            language: language as any,
            gender: userGender,
            pathContext,
            formattedCard,
            dailyNum,
            zodiacSign,
            userProfile,
        });
    };

    const suggestedQuestions = React.useMemo(() => {
        return getPersonalizedOraclePrompts({
            language: language as any,
            pathContext,
            hasRecentCheckIn: Boolean(latestReflection),
            gender: userGender,
            formattedCard,
            dailyNum,
            zodiacSign,
            userProfile,
        });
    }, [language, pathContext, latestReflection, userGender, formattedCard, dailyNum, zodiacSign, userProfile]);

    const [messages, setMessages] = useState<Message[]>([
        { id: '1', text: getDynamicGreeting(), sender: 'oracle' }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState<{ question: string, answer: string }[]>([]);
    const [showHistory, setShowHistory] = useState(false);
    const [cooldown, setCooldown] = useState(false);

    useEffect(() => {
        setMessages(prev => prev.map((m, i) =>
            i === 0 && m.sender === 'oracle' ? { ...m, text: getDynamicGreeting() } : m
        ));
    }, [language, t, birthdate, dailyTarotCard, dailyNum, zodiacSign, pathContext]);

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        try {
            const saved = await AsyncStorage.getItem('oracle_history');
            if (saved) {
                setHistory(JSON.parse(saved));
            }
        } catch (e) {
            console.error(e);
        }
    };

    const saveToHistory = async (question: string, answer: string) => {
        try {
            const newEntry = { question, answer };
            const updated = [newEntry, ...history].slice(0, 5);
            setHistory(updated);
            await AsyncStorage.setItem('oracle_history', JSON.stringify(updated));
        } catch (e) {
            console.error(e);
        }
    };

    const handleShare = async (text: string) => {
        try {
            const message = `Check out my mystical reading from Echoes: Numerology Map:\n\n"${text}"\n\nDownload the app to discover your destiny!`;
            await RNShare.share({
                message,
                title: 'Mystical Reading from Echoes: Numerology Map'
            });
        } catch (error) {
            console.error(error);
        }
    };

    const handleRestartConversation = () => {
        if (loading) return;
        setMessages([{ id: Date.now().toString(), text: getDynamicGreeting(), sender: 'oracle' }]);
        setInput('');
        setCooldown(false);
    };

    const handleSend = async (text: string) => {
        const isInputEmpty = !text.trim();

        if (isInputEmpty || loading || cooldown) {
            return;
        }

        const userMsg: Message = { id: Date.now().toString(), text, sender: 'user' };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setLoading(true);
        setCooldown(true);

        // Safer anti-double-submit: 500ms cooldown
        setTimeout(() => {
            setCooldown(false);
        }, 500);

        try {
            const personalization = (userGender || userProfile?.focus || userProfile?.challenge)
                ? {
                    identity: userGender,
                    focus: userProfile?.focus,
                    challenge: userProfile?.challenge,
                }
                : undefined;
            const dailyMeaning = getAppPersonalDayMeaning(dailyNum, language as any);
            const dailyContext = birthdate ? { zodiacSign, dailyNumber: dailyNum, dailyTarotCard, dailyNumberMeaning: dailyMeaning } : undefined;
            const response = await AIService.generateOracleResponse(
                text,
                lifePath,
                language,
                personalization,
                dailyContext,
                history,
                pathContext
            );
            const oracleMsg: Message = { id: (Date.now() + 1).toString(), text: response, sender: 'oracle' };
            setMessages(prev => [...prev, oracleMsg]);
            saveToHistory(text, response);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleBack = () => {
        navigation.navigate('Home', {
            name: userProfile?.name ?? '',
            language: language,
            reading: numerologyResults?.reading ?? '',
            lifePath: lifePath,
            destiny: numerologyResults?.destiny ?? 0,
            soulUrge: numerologyResults?.soulUrge ?? 0,
            personality: numerologyResults?.personality ?? 0,
            personalYear: numerologyResults?.personalYear ?? 0,
            dailyNumber: numerologyResults?.dailyNumber ?? 0,
        });
    };

    if (!isPro) {
        return <OraclePaywallOverlay onBack={handleBack} navigation={navigation} />;
    }

    return (
        <LinearGradient colors={['#0B0515', '#1A0B2E']} style={styles.mainGradient}>
            <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.keyboardView}
                    keyboardVerticalOffset={0}
                >
                    <View style={{ flex: 1 }}>
                        <View style={styles.header}>
                            <TouchableOpacity
                                onPress={() => setShowHistory(true)}
                                style={styles.historyBtn}
                                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                            >
                                <History color={Colors.textSecondary} size={24} />
                            </TouchableOpacity>
                            <View style={styles.headerTitle}>
                                <Sparkles color="#d4af37" size={24} />
                                <MysticalText variant="h2">{t('tabOracle')}</MysticalText>
                            </View>
                            <TouchableOpacity
                                onPress={handleRestartConversation}
                                style={[styles.headerIconBtn, loading && styles.headerIconDisabled]}
                                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                                disabled={loading}
                                accessibilityRole="button"
                                accessibilityLabel="Restart Oracle conversation"
                            >
                                <RefreshCcw color={Colors.textSecondary} size={20} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView
                            style={styles.chatArea}
                            contentContainerStyle={styles.chatContent}
                            showsVerticalScrollIndicator={false}
                            keyboardDismissMode="on-drag"
                            keyboardShouldPersistTaps="handled"
                            delaysContentTouches={false}
                        >
                            {messages.map((msg) => (
                                <View key={msg.id} style={[
                                    styles.messageWrapper,
                                    msg.sender === 'user' ? styles.userWrapper : styles.oracleWrapper
                                ]}>
                                    {msg.sender === 'oracle' && (
                                        <View style={styles.oracleAvatar}>
                                            <Sparkles color="#d4af37" size={16} />
                                        </View>
                                    )}
                                    <View style={[
                                        styles.messageCard,
                                        msg.sender === 'user' ? styles.userCard : styles.oracleCard
                                    ]}>
                                        <MysticalText style={[
                                            styles.messageText,
                                            msg.sender === 'user' && { color: '#000' }
                                        ]}>{msg.text}</MysticalText>
                                        {msg.sender === 'oracle' && msg.id !== '1' && (
                                            <TouchableOpacity
                                                style={styles.shareBtn}
                                                onPress={() => handleShare(msg.text)}
                                            >
                                                <Share size={14} color="rgba(212,175,55,0.7)" />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </View>
                            ))}
                            {loading && (
                                <View style={[styles.messageWrapper, styles.oracleWrapper]}>
                                    <View style={styles.oracleAvatar}>
                                        <Sparkles color="#d4af37" size={16} />
                                    </View>
                                    <View style={[styles.messageCard, styles.oracleCard]}>
                                        <MysticalText style={styles.messageText}>{t('oracleChanneling')}</MysticalText>
                                    </View>
                                </View>
                            )}
                        </ScrollView>

                        <View style={styles.inputAreaWrapper}>
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.magicCardsContainer}
                            >
                                {suggestedQuestions.map((q, i) => (
                                    <MagicCard key={i} text={q} onPress={() => handleSend(q)} />
                                ))}
                            </ScrollView>

                            <View style={styles.floatingInputPill}>
                                <View style={styles.inputWrapper}>
                                    <TextInput
                                        style={styles.pillInput}
                                        placeholder={`✨ ${t('oracleAskUniverse')}`}
                                        placeholderTextColor="rgba(255,255,255,0.4)"
                                        value={input}
                                        onChangeText={setInput}
                                        multiline
                                        editable={!loading}
                                    />
                                    {(loading || cooldown) && (
                                        <MysticalText variant="caption" style={styles.statusInfo}>
                                            {loading ? t('oracleChanneling') : t('oracleOneMoment')}
                                        </MysticalText>
                                    )}
                                </View>
                                <TouchableOpacity
                                    style={[styles.glowSendBtn, (loading || cooldown || !input.trim()) && styles.sendBtnDisabled]}
                                    onPress={() => handleSend(input)}
                                    disabled={loading || cooldown || !input.trim()}
                                >
                                    <Send color={loading || cooldown || !input.trim() ? "rgba(10, 6, 18, 0.3)" : "#0B0515"} size={20} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </KeyboardAvoidingView>

                <Modal
                    visible={showHistory}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowHistory(false)}
                >
                    <View style={styles.modalOverlay}>
                        <GlassCard style={styles.historyModal}>
                            <View style={styles.modalHeader}>
                                <MysticalText variant="subtitle" style={styles.modalTitle}>{t('recentQuestions')}</MysticalText>
                                <TouchableOpacity
                                    onPress={() => setShowHistory(false)}
                                    hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
                                    style={styles.closeBtn}
                                    activeOpacity={0.7}
                                >
                                    <X color={Colors.textSecondary} size={24} />
                                </TouchableOpacity>
                            </View>

                            {history.length === 0 ? (
                                <MysticalText style={styles.emptyHistory}>{t('noHistory')}</MysticalText>
                            ) : (
                                <FlatList
                                    data={history}
                                    keyExtractor={(_, index) => index.toString()}
                                    renderItem={({ item }) => (
                                        <View style={styles.historyItem}>
                                            <MysticalText variant="caption" style={styles.historyQ}>Q: {item.question}</MysticalText>
                                            <MysticalText style={styles.historyA}>A: {item.answer}</MysticalText>
                                        </View>
                                    )}
                                    contentContainerStyle={styles.historyList}
                                />
                            )}
                        </GlassCard>
                    </View>
                </Modal>
            </SafeAreaView>
        </LinearGradient>
    );
};

const OraclePaywallOverlay = ({ onBack, navigation }: { onBack: () => void; navigation: any }) => {
    const { t } = useSettings();
    const openPaywall = () => {
        onBack();
        navigation.getParent()?.navigate('Paywall');
    };

    return (
        <GradientBackground>
            <SafeAreaView style={styles.safe}>
                <View style={styles.paywallContainer}>
                    <TouchableOpacity onPress={onBack} style={styles.backButton}>
                        <ArrowLeft color={Colors.textSecondary} size={24} />
                        <MysticalText style={styles.backText}>{t('oraclePaywallBack')}</MysticalText>
                    </TouchableOpacity>

                    <View style={styles.paywallContent}>
                        <View style={styles.lockIconContainer}>
                            <Lock color={Colors.primary} size={50} />
                        </View>

                        <MysticalText variant="h2" style={styles.paywallTitle}>
                            {t('oraclePaywallTitle')}
                        </MysticalText>

                        <MysticalText style={styles.paywallSubtitle}>
                            {t('oraclePaywallSubtitle')}
                        </MysticalText>

                        <View style={styles.offerContainer}>
                            <Button
                                title={t('startFreeTrial')}
                                onPress={openPaywall}
                                style={styles.paywallBtn}
                            />
                            <MysticalText variant="caption" style={styles.cancelText}>
                                {t('trialSubtext')}
                            </MysticalText>
                        </View>
                    </View>
                </View>
            </SafeAreaView>
        </GradientBackground>
    );
};


const MagicCard = ({ text, onPress }: { text: string; onPress: () => void }) => (
    <TouchableOpacity style={styles.magicCard} onPress={onPress} activeOpacity={0.8}>
        <LinearGradient
            colors={['rgba(212,175,55,0.15)', 'rgba(212,175,55,0.02)']}
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
        />
        <MysticalText style={styles.magicCardText} numberOfLines={2}>{text}</MysticalText>
    </TouchableOpacity>
);

const styles = StyleSheet.create({
    mainGradient: { flex: 1 },
    safe: { flex: 1 },
    keyboardView: { flex: 1 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        paddingHorizontal: 16,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(212,175,55,0.1)',
        backgroundColor: 'rgba(11,5,21,0.6)',
    },
    chatArea: { flex: 1 },
    chatContent: { padding: 20, paddingBottom: 40 },
    messageWrapper: {
        marginBottom: 20,
        maxWidth: '85%',
        flexDirection: 'row',
        alignItems: 'flex-end',
    },
    userWrapper: { alignSelf: 'flex-end', justifyContent: 'flex-end' },
    oracleWrapper: { alignSelf: 'flex-start' },
    oracleAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(212,175,55,0.15)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.4)',
    },
    messageCard: {
        padding: 14,
        borderRadius: 20,
        flexShrink: 1,
    },
    userCard: {
        backgroundColor: '#d4af37', // muted gold
        borderBottomRightRadius: 4,
    },
    oracleCard: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderBottomLeftRadius: 4,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.2)', // subtle glowing border
    },
    messageText: {
        fontSize: 15,
        lineHeight: 22,
        color: 'rgba(255,255,255,0.95)',
    },
    inputAreaWrapper: {
        paddingBottom: Platform.OS === 'ios' ? 20 : 15,
        backgroundColor: 'transparent',
    },
    magicCardsContainer: {
        paddingHorizontal: 16,
        gap: 12,
        paddingBottom: 16,
    },
    magicCard: {
        width: 200,
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.3)',
        overflow: 'hidden',
        justifyContent: 'center',
    },
    magicCardText: {
        fontSize: 13,
        color: 'rgba(212,175,55,0.95)',
        lineHeight: 18,
    },
    floatingInputPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.3)',
        borderRadius: 30,
        marginHorizontal: 16,
        paddingHorizontal: 8,
        paddingVertical: 6,
        // glow effect
        shadowColor: '#d4af37',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.15,
        shadowRadius: 15,
        elevation: 5,
    },
    inputWrapper: {
        flex: 1,
        justifyContent: 'center',
    },
    pillInput: {
        color: '#fff',
        fontSize: 15,
        maxHeight: 100,
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    glowSendBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#d4af37',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 8,
        // inner glow effect
        shadowColor: '#fde047',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 10,
        elevation: 5,
    },
    sendBtnDisabled: {
        backgroundColor: 'rgba(212, 175, 55, 0.2)',
        shadowOpacity: 0,
    },
    statusInfo: {
        fontSize: 10,
        color: Colors.textSecondary,
        paddingLeft: 16,
        fontStyle: 'italic',
        marginTop: 2,
    },
    // Paywall Overlay Styles
    paywallContainer: {
        flex: 1,
        padding: 25,
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 40,
        gap: 10,
    },
    backText: {
        color: Colors.textSecondary,
        fontSize: 16,
    },
    paywallContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingBottom: 100,
    },
    lockIconContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(212, 175, 55, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 30,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.3)',
    },
    paywallTitle: {
        textAlign: 'center',
        marginBottom: 15,
        fontSize: 28,
    },
    paywallSubtitle: {
        textAlign: 'center',
        color: Colors.textSecondary,
        marginBottom: 40,
        lineHeight: 24,
        paddingHorizontal: 10,
    },
    offerContainer: {
        width: '100%',
        alignItems: 'center',
    },
    priceText: {
        marginBottom: 15,
        fontSize: 14,
        color: '#fff',
        fontWeight: '600',
    },
    paywallBtn: {
        width: '100%',
        marginBottom: 15,
    },
    cancelText: {
        opacity: 0.6,
    },
    shareBtn: {
        alignSelf: 'flex-end',
        padding: 5,
        marginTop: 5,
    },
    // History Modal
    headerIconBtn: {
        padding: 5,
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.16)',
    },
    headerIconDisabled: {
        opacity: 0.35,
    },
    historyBtn: {
        padding: 5,
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.16)',
    },
    headerTitle: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        padding: 20,
    },
    historyModal: {
        maxHeight: '70%',
        padding: 20,
        backgroundColor: '#12091F',
        borderColor: 'rgba(212,175,55,0.45)',
        shadowOpacity: 0.7,
        shadowRadius: 20,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    closeBtn: {
        padding: 8,
    },
    modalTitle: {
        fontSize: 18,
        color: Colors.primary,
    },
    historyList: {
        gap: 15,
    },
    historyItem: {
        backgroundColor: '#1C102D',
        padding: 15,
        borderRadius: 10,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.18)',
    },
    historyQ: {
        color: Colors.textSecondary,
        marginBottom: 5,
        fontStyle: 'italic',
    },
    historyA: {
        fontSize: 14,
        lineHeight: 20,
        color: Colors.text,
    },
    emptyHistory: {
        textAlign: 'center',
        opacity: 0.6,
        padding: 20,
    }
});
