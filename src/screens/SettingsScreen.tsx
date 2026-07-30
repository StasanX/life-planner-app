// SettingsScreen — theme, accent color, language, export/import, notifications
// Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 7.4, 7.5

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSettingsStore } from '../stores/settingsStore';
import { useTaskStore } from '../stores/taskStore';
import { useBudgetStore } from '../stores/budgetStore';
import { useRewardStore } from '../stores/rewardStore';
import { useHabitStore } from '../stores/habitStore';
import type { SettingsStackParamList } from '../navigation/AppNavigator';

type Nav = StackNavigationProp<SettingsStackParamList, 'Settings'>;

// ─── Constants ────────────────────────────────────────────────────────────────

const ACCENT_COLORS = [
  '#6200EE', '#03DAC6', '#FF6B35', '#E91E63',
  '#2196F3', '#4CAF50', '#FF9800', '#9C27B0',
];

const THEME_OPTIONS: { value: 'light' | 'dark' | 'system'; label: string }[] = [
  { value: 'light', label: '☀️ Светлая' },
  { value: 'dark', label: '🌙 Тёмная' },
  { value: 'system', label: '⚙️ Системная' },
];

const LANG_OPTIONS: { value: 'ru' | 'en'; label: string }[] = [
  { value: 'ru', label: '🇷🇺 Русский' },
  { value: 'en', label: '🇬🇧 English' },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const navigation = useNavigation<Nav>();
  const { settings, updateSettings } = useSettingsStore();
  const insets = useSafeAreaInsets();
  const [pendingAccent, setPendingAccent] = useState(settings.accentColor);

  // stores for export/import
  const tasks = useTaskStore((s) => s.tasks);
  const freeTimeSlots = useTaskStore((s) => s.freeTimeSlots);
  const budgetEntries = useBudgetStore((s) => s.entries);
  const needs = useBudgetStore((s) => s.needs);
  const rewardTxs = useRewardStore((s) => s.transactions);
  const habits = useHabitStore((s) => s.habits);

  const taskStore = useTaskStore();
  const budgetStore = useBudgetStore();
  const rewardStore = useRewardStore();
  const habitStore = useHabitStore();

  // Requirement 7.4 — export data to JSON
  const handleExport = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      tasks,
      freeTimeSlots,
      budgetEntries,
      needs,
      rewardTransactions: rewardTxs,
      habits,
      settings,
    };
    const json = JSON.stringify(data, null, 2);
    // On a real device we'd use expo-sharing / expo-file-system.
    // Here we show the JSON in an alert so the user can copy it.
    Alert.alert(
      'Экспорт данных',
      'Данные готовы к экспорту. В реальном приложении файл будет сохранён через expo-file-system.',
      [
        { text: 'Показать JSON', onPress: () => Alert.alert('JSON', json.slice(0, 500) + '…') },
        { text: 'OK' },
      ],
    );
  };

  // Requirement 7.5 — import data from JSON
  const handleImport = () => {
    Alert.alert(
      'Импорт данных',
      'В реальном приложении здесь откроется выбор файла через expo-document-picker. Вставьте JSON вручную для тестирования.',
      [{ text: 'OK' }],
    );
  };

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={styles.content}
    >

      {/* Requirement 10.1 — theme */}
      <SectionHeader title="Тема оформления" />
      <View style={styles.card}>
        <View style={styles.segmentRow}>
          {THEME_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[
                styles.segment,
                settings.theme === opt.value && styles.segmentActive,
              ]}
              onPress={() => updateSettings({ theme: opt.value })}
            >
              <Text
                style={[
                  styles.segmentText,
                  settings.theme === opt.value && styles.segmentTextActive,
                ]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Requirement 10.2 — accent color */}
      <SectionHeader title="Акцентный цвет" />
      <View style={styles.card}>
        <View style={styles.colorRow}>
          {ACCENT_COLORS.map((color) => (
            <TouchableOpacity
              key={color}
              style={[
                styles.colorDot,
                { backgroundColor: color },
                pendingAccent === color && styles.colorDotSelected,
              ]}
              onPress={() => setPendingAccent(color)}
            />
          ))}
        </View>
        {pendingAccent !== settings.accentColor && (
          <TouchableOpacity
            style={[styles.saveColorBtn, { backgroundColor: pendingAccent }]}
            onPress={() => updateSettings({ accentColor: pendingAccent })}
          >
            <Text style={styles.saveColorBtnText}>Применить цвет</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Requirement 10.3 — language */}
      <SectionHeader title="Язык" />
      <View style={styles.card}>
        <View style={styles.segmentRow}>
          {LANG_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[
                styles.segment,
                settings.language === opt.value && styles.segmentActive,
              ]}
              onPress={() => updateSettings({ language: opt.value })}
            >
              <Text
                style={[
                  styles.segmentText,
                  settings.language === opt.value && styles.segmentTextActive,
                ]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Requirement 10.5 — notifications & vibration */}
      <SectionHeader title="Уведомления" />
      <View style={styles.card}>
        <SettingRow
          label="Push-уведомления"
          value={settings.notificationsEnabled}
          onToggle={(v) => updateSettings({ notificationsEnabled: v })}
        />
        <View style={styles.divider} />
        <SettingRow
          label="Вибрация"
          value={settings.vibrationEnabled}
          onToggle={(v) => updateSettings({ vibrationEnabled: v })}
        />
      </View>

      {/* Alarms navigation */}
      <SectionHeader title="Будильники" />
      <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('Alarms')}>
        <View style={styles.rowBetween}>
          <Text style={styles.rowLabel}>Управление будильниками</Text>
          <Text style={styles.arrow}>›</Text>
        </View>
      </TouchableOpacity>

      {/* Reward defaults */}
      <SectionHeader title="Награды по умолчанию" />
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.rowLabel}>Обязательная задача</Text>
          <Text style={styles.rowValue}>{settings.defaultRequiredReward} ₽</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.rowBetween}>
          <Text style={styles.rowLabel}>Дополнительная задача</Text>
          <Text style={styles.rowValue}>{settings.defaultOptionalReward} ₽</Text>
        </View>
      </View>

      {/* Requirement 7.4, 7.5 — export / import */}
      <SectionHeader title="Данные" />
      <View style={styles.card}>
        <TouchableOpacity style={styles.actionRow} onPress={handleExport}>
          <Text style={styles.actionIcon}>📤</Text>
          <Text style={styles.actionLabel}>Экспорт данных (JSON)</Text>
        </TouchableOpacity>
        <View style={styles.divider} />
        <TouchableOpacity style={styles.actionRow} onPress={handleImport}>
          <Text style={styles.actionIcon}>📥</Text>
          <Text style={styles.actionLabel}>Импорт данных (JSON)</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

function SettingRow({
  label,
  value,
  onToggle,
}: {
  label: string;
  value: boolean;
  onToggle: (v: boolean) => void;
}) {
  return (
    <View style={styles.rowBetween}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: '#ddd', true: '#6200EE' }}
        thumbColor={value ? '#fff' : '#f4f3f4'}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 16 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 20,
    marginBottom: 6,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segment: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: '#6200EE' },
  segmentText: { fontSize: 12, color: '#555', fontWeight: '500' },
  segmentTextActive: { color: '#fff', fontWeight: '700' },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingVertical: 4 },
  colorDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  colorDotSelected: {
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  saveColorBtn: {
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveColorBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  rowLabel: { fontSize: 15, color: '#1a1a1a' },
  rowValue: { fontSize: 15, color: '#6200EE', fontWeight: '600' },
  arrow: { fontSize: 20, color: '#ccc' },
  divider: { height: 1, backgroundColor: '#f0f0f0', marginVertical: 8 },
  actionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  actionIcon: { fontSize: 20, marginRight: 12 },
  actionLabel: { fontSize: 15, color: '#1a1a1a' },
});
