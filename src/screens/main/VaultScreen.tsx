import React, { useState, useEffect, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
    StyleSheet,
    View,
    ScrollView,
    TouchableOpacity,
    Modal,
    TextInput,
    Platform,
    TouchableWithoutFeedback,
    Keyboard,
    Dimensions,
    Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { GradientBackground } from '../../components/shared/GradientBackground';
import { MysticalText } from '../../components/ui/MysticalText';
import { GlassCard } from '../../components/ui/GlassCard';
import { Button } from '../../components/ui/Button';
import { Colors } from '../../constants/Colors';
import { UserPlus, Heart, Users, User, Briefcase, ChevronRight, Calendar, Trash2, Infinity as InfinityIcon } from 'lucide-react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/types';
import { useVault } from '../../context/VaultContext';
import { useRevenueCat } from '../../context/RevenueCatContext';
import { useSettings } from '../../context/SettingsContext';
import { useUser } from '../../context/UserContext';
import type { SavedConnection, RelationshipType } from '../../types/vault';
import DateTimePicker from '@react-native-community/datetimepicker';
import { localeForLanguage } from '../../utils/translations';
import { NumerologyEngine } from '../../utils/numerology';
import { zodiacGlyphForBirthdate } from '../../utils/cosmicHeroBadges';
import { ScoreExplanationModal } from '../../components/shared/ScoreExplanationModal';

const { height: WINDOW_HEIGHT } = Dimensions.get('window');
const TAB_BAR_HEIGHT = 60;

function getModalSheetHeight(bottomInset: number) {
    const menuHeight = TAB_BAR_HEIGHT + bottomInset + 8;
    return Math.min(WINDOW_HEIGHT - menuHeight, WINDOW_HEIGHT * 0.92, 680);
}

const RELATIONSHIP_OPTIONS: { type: RelationshipType; labelKey: string; Icon: typeof Heart }[] = [
    { type: 'Romantic', labelKey: 'relationshipRomantic', Icon: Heart },
    { type: 'Colleague', labelKey: 'relationshipColleague', Icon: Briefcase },
    { type: 'Family', labelKey: 'relationshipFamily', Icon: Users },
    { type: 'Friend', labelKey: 'relationshipFriend', Icon: User },
];

const RELATIONSHIP_TYPE_KEYS: Record<RelationshipType, string> = {
    Romantic: 'relationshipRomantic',
    Colleague: 'relationshipColleague',
    Family: 'relationshipFamily',
    Friend: 'relationshipFriend',
};

type Props = BottomTabScreenProps<MainTabParamList, 'Vault'>;

export const VaultScreen: React.FC<Props> = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const { t, language } = useSettings();
    const { connections, isLoading, addConnection, removeConnection } = useVault();
    const { isPro } = useRevenueCat();
    const { userProfile } = useUser();
    const userLifePath = userProfile?.birthdate
        ? NumerologyEngine.calculateLifePath(userProfile.birthdate)
        : 0;
    const modalSheetHeight = getModalSheetHeight(insets.bottom);

    const [modalVisible, setModalVisible] = useState(false);
    const [selectedConnForExplain, setSelectedConnForExplain] = useState<SavedConnection | null>(null);
    const [name, setName] = useState('');
    const [birthdate, setBirthdate] = useState(new Date(1990, 0, 1));
    const [relationshipType, setRelationshipType] = useState<RelationshipType>('Friend');
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [keyboardHeight, setKeyboardHeight] = useState(0);
    const addConnectionScrollRef = useRef<ScrollView>(null);

    const selectedConnBreakdown = React.useMemo(() => {
        if (!selectedConnForExplain) return null;
        const score = selectedConnForExplain.score ?? NumerologyEngine.calculateLegacySynergy(
            userLifePath,
            selectedConnForExplain.name,
            selectedConnForExplain.birthdate
        );
        return NumerologyEngine.getSynergyBreakdown(
            userLifePath,
            selectedConnForExplain.name,
            selectedConnForExplain.birthdate,
            t,
            score
        );
    }, [selectedConnForExplain, userLifePath, t]);

    useEffect(() => {
        const show = Keyboard.addListener(
            Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
            (e) => setKeyboardHeight(e.endCoordinates.height),
        );
        const hide = Keyboard.addListener(
            Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
            () => setKeyboardHeight(0),
        );
        return () => {
            show.remove();
            hide.remove();
        };
    }, []);

    // On Android, close date picker when leaving this screen so it doesn't appear when changing language in Settings
    useFocusEffect(
        React.useCallback(() => {
            return () => {
                setShowDatePicker(false);
            };
        }, [])
    );

    const locale = localeForLanguage[language as keyof typeof localeForLanguage] || 'en-US';
    const parentNav = navigation.getParent() as any;

    const handleAddPress = () => {
        if (!isPro && connections.length >= 1) {
            parentNav?.navigate('Paywall');
            return;
        }
        setModalVisible(true);
    };

    const handleSaveConnection = async () => {
        const trimmedName = name.trim();
        if (!trimmedName) return;
        const score = NumerologyEngine.calculateSynergy(
            userLifePath,
            trimmedName,
            birthdate.toISOString()
        );
        const newConnection = await addConnection({
            name: trimmedName,
            birthdate: birthdate.toISOString(),
            relationshipType,
            score,
        });
        setName('');
        setBirthdate(new Date(1990, 0, 1));
        setRelationshipType('Friend');
        setShowDatePicker(false);
        setModalVisible(false);
        if (newConnection) {
            parentNav?.navigate('ConnectionReading', { connectionId: newConnection.id });
        }
    };

    const closeModal = () => {
        setModalVisible(false);
        setShowDatePicker(false);
    };

    const openReading = (connection: SavedConnection) => {
        parentNav?.navigate('ConnectionReading', { connectionId: connection.id });
    };

    const handleDeleteConnection = (conn: SavedConnection) => {
        Alert.alert(
            t('deleteConnection'),
            t('deleteConnectionConfirm'),
            [
                { text: t('cancel'), style: 'cancel' },
                { text: t('delete'), style: 'destructive', onPress: () => removeConnection(conn.id) },
            ]
        );
    };

    // calculateSynergy has been moved to NumerologyEngine

    if (isLoading) {
        return (
            <LinearGradient colors={['#090412', '#1B0A2E']} style={styles.container}>
                <SafeAreaView style={styles.container}>
                    <MysticalText variant="body" style={styles.loadingText}>{t('loading')}</MysticalText>
                </SafeAreaView>
            </LinearGradient>
        );
    }

    return (
        <LinearGradient colors={['#090412', '#1B0A2E']} style={styles.container}>
            <SafeAreaView style={styles.container}>
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.header}>
                        <MysticalText variant="h1" style={styles.title}>{t('vaultTitle')}</MysticalText>
                        <MysticalText variant="body" style={styles.subtitle}>{t('vaultSubtitle')}</MysticalText>
                    </View>

                    {connections.length === 0 ? (
                        <View style={styles.emptyState}>
                            <View style={styles.emptyIconContainer}>
                                <InfinityIcon color="#d4af37" size={48} />
                            </View>
                            <TouchableOpacity
                                onPress={handleAddPress}
                                style={styles.emptyCta}
                                activeOpacity={0.8}
                            >
                                <MysticalText style={styles.emptyCtaText}>✨ {t('vaultAddConnection')}</MysticalText>
                            </TouchableOpacity>
                            <MysticalText variant="caption" style={styles.emptySub}>
                                {!isPro ? t('vaultPaywallMessage') : ''}
                            </MysticalText>
                        </View>
                    ) : (
                        <View style={styles.list}>
                            {connections.map((conn, index) => {
                                const zodiac = zodiacGlyphForBirthdate(conn.birthdate);
                                const lifePath = NumerologyEngine.calculateLifePath(conn.birthdate);
                                const synergy = conn.score ?? NumerologyEngine.calculateLegacySynergy(userLifePath, conn.name, conn.birthdate);

                                return (
                                <Animated.View key={conn.id} entering={FadeInUp.delay(index * 100).springify()}>
                                    <TouchableOpacity
                                        activeOpacity={0.8}
                                        onPress={() => openReading(conn)}
                                        onLongPress={() => handleDeleteConnection(conn)}
                                    >
                                        <View style={styles.synergyCard}>
                                            <View style={styles.cardContent}>
                                                <View style={styles.cardLeft}>
                                                    <MysticalText variant="h2" style={styles.cardName} numberOfLines={1}>{conn.name}</MysticalText>
                                                    <MysticalText variant="caption" style={styles.cardCosmicMeta}>
                                                        {zodiac.glyph} {zodiac.sign} · 🔢 {lifePath}
                                                    </MysticalText>
                                                </View>
                                                <View style={styles.cardRight}>
                                                    <TouchableOpacity
                                                        activeOpacity={0.7}
                                                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                                        onPress={(e) => {
                                                            e.stopPropagation();
                                                            setSelectedConnForExplain(conn);
                                                        }}
                                                    >
                                                        <View style={styles.scoreContainer}>
                                                            <MysticalText variant="h2" style={styles.scoreText}>{synergy}%</MysticalText>
                                                        </View>
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                                                        style={styles.deleteBtn}
                                                        onPress={(e) => {
                                                            e.stopPropagation();
                                                            handleDeleteConnection(conn);
                                                        }}
                                                    >
                                                        <Trash2 color="rgba(255,255,255,0.4)" size={18} />
                                                    </TouchableOpacity>
                                                </View>
                                            </View>
                                            <MysticalText style={styles.cardBottomHint}>
                                                Tap to view deep relationship analysis →
                                            </MysticalText>
                                        </View>
                                    </TouchableOpacity>
                                </Animated.View>
                                );
                            })}
                        </View>
                    )}
                </ScrollView>

                <TouchableOpacity
                    style={styles.fab}
                    onPress={handleAddPress}
                    activeOpacity={0.9}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                    <View pointerEvents="none">
                        <UserPlus color="#d4af37" size={28} />
                    </View>
                </TouchableOpacity>

                <Modal
                    visible={modalVisible}
                    animationType="slide"
                    transparent
                    onRequestClose={closeModal}
                    statusBarTranslucent
                >
                    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                        <View style={[styles.modalOverlay, { paddingBottom: keyboardHeight > 0 ? keyboardHeight : TAB_BAR_HEIGHT + insets.bottom }]}>
                                <TouchableWithoutFeedback onPress={() => {}}>
                                    <View style={[styles.modalContentWrap, { maxHeight: modalSheetHeight }]}>
                                        <GlassCard style={styles.modalCard}>
                                            <ScrollView
                                                ref={addConnectionScrollRef}
                                                style={styles.modalScroll}
                                                contentContainerStyle={styles.modalScrollContent}
                                                keyboardShouldPersistTaps="handled"
                                                showsVerticalScrollIndicator={false}
                                                bounces={false}
                                            >
                                                <MysticalText variant="h2" style={styles.modalTitle}>{t('addConnection')}</MysticalText>

                                                <MysticalText variant="caption" style={styles.fieldLabel}>{t('connectionName')}</MysticalText>
                                                <TextInput
                                                    style={styles.input}
                                                    placeholder={t('connectionName')}
                                                    placeholderTextColor="rgba(255,255,255,0.4)"
                                                    value={name}
                                                    onChangeText={setName}
                                                    autoCapitalize="words"
                                                    onFocus={() => addConnectionScrollRef.current?.scrollTo({ y: 0, animated: true })}
                                                />

                                                <MysticalText variant="caption" style={styles.fieldLabel}>{t('connectionBirthdate')}</MysticalText>
                                                <TouchableOpacity
                                                    style={styles.dateTouchable}
                                                    onPress={() => {
                                                        Keyboard.dismiss();
                                                        setShowDatePicker((v) => !v);
                                                    }}
                                                    activeOpacity={0.8}
                                                >
                                                    <Calendar color={Colors.primary} size={20} />
                                                    <MysticalText variant="body" style={styles.dateDisplayText}>
                                                        {birthdate.toLocaleDateString(locale, { month: 'long', day: 'numeric', year: 'numeric' })}
                                                    </MysticalText>
                                                </TouchableOpacity>

                                                {showDatePicker && (
                                                    <View style={styles.datePickerWrap}>
                                                        <DateTimePicker
                                                            value={birthdate}
                                                            mode="date"
                                                            display={Platform.OS === 'android' ? 'default' : 'spinner'}
                                                            onChange={(_, d) => {
                                                                if (d) setBirthdate(d);
                                                                if (Platform.OS === 'android') setShowDatePicker(false);
                                                            }}
                                                            textColor="#fff"
                                                            themeVariant="dark"
                                                        />
                                                    </View>
                                                )}

                                                <MysticalText variant="caption" style={styles.fieldLabel}>{t('relationshipType')}</MysticalText>
                                                <View style={styles.relationshipRow}>
                                                    {RELATIONSHIP_OPTIONS.map(({ type, labelKey, Icon }) => (
                                                        <TouchableOpacity
                                                            key={type}
                                                            style={[styles.relationChip, relationshipType === type && styles.relationChipActive]}
                                                            onPress={() => {
                                                                Keyboard.dismiss();
                                                                setRelationshipType(type);
                                                            }}
                                                            activeOpacity={0.8}
                                                        >
                                                            <Icon color={relationshipType === type ? Colors.primary : Colors.textSecondary} size={18} />
                                                            <MysticalText variant="caption" style={[styles.relationLabel, relationshipType === type && styles.relationLabelActive]}>
                                                                {t(labelKey)}
                                                            </MysticalText>
                                                        </TouchableOpacity>
                                                    ))}
                                                </View>

                                                <View style={styles.modalActions}>
                                                    <Button title={t('cancel')} variant="outline" onPress={closeModal} style={styles.modalBtn} />
                                                    <Button title={t('saveConnection')} variant="primary" onPress={handleSaveConnection} style={styles.modalBtn} disabled={!name.trim()} />
                                                </View>
                                            </ScrollView>
                                        </GlassCard>
                                    </View>
                                </TouchableWithoutFeedback>
                        </View>
                    </TouchableWithoutFeedback>
                </Modal>

                {selectedConnBreakdown && selectedConnForExplain && (
                    <ScoreExplanationModal
                        visible={selectedConnForExplain !== null}
                        onClose={() => setSelectedConnForExplain(null)}
                        title={`${selectedConnForExplain.name} · ${t('scoreExplainTitleCompatibility') || 'Compatibility'}`}
                        score={selectedConnBreakdown.score}
                        tierLabel={selectedConnBreakdown.tierLabel}
                        formula={`LP ${selectedConnBreakdown.userLifePath} 🤝 LP ${selectedConnBreakdown.connLifePath}`}
                        items={[
                            {
                                label: t('scoreExplainBaseResonance') || 'Base Life Path Affinity',
                                value: `${selectedConnBreakdown.baseScore}%`,
                                note: `LP ${selectedConnBreakdown.userLifePath} + LP ${selectedConnBreakdown.connLifePath}`,
                            },
                            {
                                label: t('scoreExplainDestiny') || 'Destiny Resonance',
                                value: `${selectedConnBreakdown.destinyModifier >= 0 ? '+' : ''}${selectedConnBreakdown.destinyModifier}%`,
                                note: `${selectedConnForExplain.name} (${t('scoreExplainDestiny')} ${selectedConnBreakdown.connDestiny})`,
                                positive: selectedConnBreakdown.destinyModifier > 0 ? true : selectedConnBreakdown.destinyModifier < 0 ? false : null,
                            },
                            {
                                label: t('scoreExplainFineTune') || 'Harmonic Nuance',
                                value: `${selectedConnBreakdown.fineTune >= 0 ? '+' : ''}${selectedConnBreakdown.fineTune}%`,
                                positive: selectedConnBreakdown.fineTune > 0 ? true : selectedConnBreakdown.fineTune < 0 ? false : null,
                            },
                        ]}
                        explanation={selectedConnBreakdown.explanation}
                    />
                )}
            </SafeAreaView>
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollContent: { padding: 24, paddingBottom: 100 },
    header: { marginBottom: 24 },
    title: { marginBottom: 8 },
    subtitle: { opacity: 0.8 },
    loadingText: { textAlign: 'center', marginTop: 40 },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
        gap: 12,
    },
    emptyIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(212,175,55,0.1)',
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    emptyCta: {
        backgroundColor: '#8e24aa',
        paddingHorizontal: 24,
        paddingVertical: 14,
        borderRadius: 30,
        marginTop: 10,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.5)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyCtaText: {
        color: '#ffffff',
        fontSize: 16,
        fontWeight: '600',
    },
    emptyText: { opacity: 0.9 },
    emptySub: { opacity: 0.6, textAlign: 'center' },
    list: { gap: 12 },
    synergyCard: {
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 20,
        padding: 20,
        borderWidth: 1,
        borderColor: 'rgba(142, 36, 170, 0.4)',
        marginBottom: 4,
    },
    cardContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    cardLeft: { flex: 1, minWidth: 0 },
    cardRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    cardName: { fontWeight: '700', marginBottom: 4 },
    cardCosmicMeta: {
        opacity: 0.9,
        color: '#d4af37',
        marginTop: 6,
        fontSize: 13,
    },
    scoreContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: 'rgba(142, 36, 170, 0.2)',
        borderWidth: 1,
        borderColor: '#8e24aa',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
    },
    scoreText: {
        fontSize: 16,
        color: '#fff',
    },
    cardBottomHint: {
        marginTop: 16,
        fontSize: 11,
        color: 'rgba(212,175,55,0.7)',
        fontStyle: 'italic',
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.05)',
        paddingTop: 12,
    },
    deleteBtn: { padding: 8 },
    fab: {
        position: 'absolute',
        bottom: 88,
        right: 24,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#8e24aa',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#8e24aa',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 6,
        zIndex: 100,
        borderWidth: 1,
        borderColor: 'rgba(212,175,55,0.6)',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.82)',
        justifyContent: 'flex-end',
    },
    modalContentWrap: {
        width: '100%',
    },
    modalCard: {
        margin: 16,
        marginBottom: 16,
        padding: 0,
        overflow: 'hidden',
        backgroundColor: '#120d1a',
        borderColor: 'rgba(212, 175, 55, 0.25)',
    },
    modalScroll: {},
    modalScrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    modalTitle: { marginBottom: 14 },
    fieldLabel: { marginBottom: 4, opacity: 0.8 },
    input: {
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        borderRadius: 12,
        padding: 12,
        color: Colors.text,
        fontSize: 16,
        marginBottom: 14,
    },
    dateTouchable: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        marginBottom: 10,
    },
    dateDisplayText: { flex: 1 },
    datePickerWrap: {
        marginBottom: 14,
        alignItems: 'center',
    },
    relationshipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
    relationChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderWidth: 1,
        borderColor: 'transparent',
    },
    relationChipActive: { borderColor: Colors.primary, backgroundColor: 'rgba(212, 175, 55, 0.12)' },
    relationLabel: { color: Colors.textSecondary },
    relationLabelActive: { color: Colors.primary },
    modalActions: { flexDirection: 'row', gap: 12, marginTop: 8, marginBottom: 8 },
    modalBtn: { flex: 1 },
});
