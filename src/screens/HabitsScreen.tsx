// HabitsScreen — habit creation, visual tracker (heat map), completion, stats
// Requirements: 8.1, 8.2, 8.3, 8.4

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ScrollView,
} from 'react-native';
import { useHabitStore } from '../stores/habitStore';
import { getWeeklyStats } from '../services/HabitService';
import type { Habit } from '../models';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateId(): string {
  return `habit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

const DAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

// ─── WeekHeatMap ──────────────────────────────────────────────────────────────

interface WeekHeatMapProps {
  habit: Habit;
}

function WeekHeatMap({ habit }: WeekHeatMapProps) {
  const stats = getWeeklyStats(habit);
  return (
    <View style={styles.heatMapRow}>
      {stats.map((s, i) => (
        <View key={s.date} style={styles.heatCell}>
          <View
            style={[
              styles.heatDot,
              s.completed ? styles.heatDotFilled : styles.heatDotEmpty,
            ]}
          />
          <Text style={styles.heatLabel}>{DAY_LABELS[i]}</Text>
        </View>
      ))}
    </View>
  );
}

// ─── HabitCard ────────────────────────────────────────────────────────────────

interface HabitCardProps {
  habit: Habit;
  onComplete: (id: string) => void;
  onDelete: (habit: Habit) => void;
}

function HabitCard({ habit, onComplete, onDelete }: HabitCardProps) {
  const today = todayStr();
  const completedToday = habit.completedDates.includes(today);
  const progress = habit.targetDays > 0
    ? Math.min(habit.completedDates.length / habit.targetDays, 1)
    : 0;

  return (
    <View style={styles.habitCard}>
      <View style={styles.habitHeader}>
        <Text style={styles.habitName}>{habit.name}</Text>
        <TouchableOpacity onPress={() => onDelete(habit)} style={styles.deleteBtn}>
          <Text style={styles.deleteBtnText}>✕</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.habitMeta}>
        <Text style={styles.habitFreq}>
          {habit.frequency === 'daily' ? 'Ежедневно' : 'Еженедельно'}
        </Text>
        <Text style={styles.habitStreak}>🔥 {habit.streak} дней</Text>
      </View>

      {/* Progress bar */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` as any }]} />
      </View>
      <Text style={styles.progressText}>
        {habit.completedDates.length} / {habit.targetDays} дней
      </Text>

      {/* Weekly heat map */}
      <WeekHeatMap habit={habit} />

      {/* Complete today button */}
      <TouchableOpacity
        style={[styles.completeBtn, completedToday && styles.completeBtnDone]}
        onPress={() => !completedToday && onComplete(habit.id)}
        disabled={completedToday}
      >
        <Text style={[styles.completeBtnText, completedToday && styles.completeBtnTextDone]}>
          {completedToday ? '✓ Выполнено сегодня' : 'Отметить выполненной'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── CreateHabitModal ─────────────────────────────────────────────────────────

interface CreateHabitModalProps {
  visible: boolean;
  onSave: (name: string, frequency: Habit['frequency'], targetDays: number) => void;
  onCancel: () => void;
}

function CreateHabitModal({ visible, onSave, onCancel }: CreateHabitModalProps) {
  const [name, setName] = useState('');
  const [frequency, setFrequency] = useState<Habit['frequency']>('daily');
  const [targetDays, setTargetDays] = useState('30');

  function reset() {
    setName('');
    setFrequency('daily');
    setTargetDays('30');
  }

  function handleSave() {
    if (!name.trim()) {
      Alert.alert('Ошибка', 'Введите название привычки');
      return;
    }
    const days = parseInt(targetDays, 10);
    if (isNaN(days) || days <= 0) {
      Alert.alert('Ошибка', 'Введите корректное количество дней');
      return;
    }
    onSave(name.trim(), frequency, days);
    reset();
  }

  function handleCancel() {
    reset();
    onCancel();
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Новая привычка</Text>

          <Text style={styles.fieldLabel}>Название</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Зарядка, чтение, медитация..."
          />

          <Text style={styles.fieldLabel}>Частота</Text>
          <View style={styles.freqRow}>
            {(['daily', 'weekly'] as Habit['frequency'][]).map((f) => (
              <TouchableOpacity
                key={f}
                style={[styles.freqBtn, frequency === f && styles.freqBtnActive]}
                onPress={() => setFrequency(f)}
              >
                <Text style={[styles.freqBtnText, frequency === f && styles.freqBtnTextActive]}>
                  {f === 'daily' ? 'Ежедневно' : 'Еженедельно'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Цель (дней)</Text>
          <TextInput
            style={styles.input}
            value={targetDays}
            onChangeText={setTargetDays}
            keyboardType="number-pad"
            placeholder="30"
          />

          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.btnSecondary} onPress={handleCancel}>
              <Text style={styles.btnSecondaryText}>Отмена</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnPrimary} onPress={handleSave}>
              <Text style={styles.btnPrimaryText}>Создать</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ─── HabitsScreen ─────────────────────────────────────────────────────────────

export default function HabitsScreen() {
  const { habits, isLoaded, loadFromDb, addHabit, removeHabit, markCompleted } = useHabitStore();
  const [createVisible, setCreateVisible] = useState(false);

  useEffect(() => {
    if (!isLoaded) {
      loadFromDb();
    }
  }, [isLoaded]);

  async function handleCreate(
    name: string,
    frequency: Habit['frequency'],
    targetDays: number,
  ) {
    setCreateVisible(false);
    const habit: Habit = {
      id: generateId(),
      name,
      frequency,
      targetDays,
      completedDates: [],
      streak: 0,
      createdAt: new Date().toISOString(),
    };
    await addHabit(habit);
  }

  async function handleComplete(id: string) {
    await markCompleted(id, todayStr());
  }

  function handleDelete(habit: Habit) {
    Alert.alert('Удалить привычку', `Удалить «${habit.name}»?`, [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Удалить', style: 'destructive', onPress: () => removeHabit(habit.id) },
    ]);
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.addButton} onPress={() => setCreateVisible(true)}>
        <Text style={styles.addButtonText}>+ Новая привычка</Text>
      </TouchableOpacity>

      <FlatList
        data={habits}
        keyExtractor={(h) => h.id}
        renderItem={({ item }) => (
          <HabitCard habit={item} onComplete={handleComplete} onDelete={handleDelete} />
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            Нет привычек. Нажмите «+ Новая привычка» чтобы начать.
          </Text>
        }
        contentContainerStyle={styles.listContent}
      />

      <CreateHabitModal
        visible={createVisible}
        onSave={handleCreate}
        onCancel={() => setCreateVisible(false)}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  listContent: { padding: 16, paddingBottom: 32 },
  empty: { textAlign: 'center', color: '#888', marginTop: 40, paddingHorizontal: 24 },

  addButton: {
    backgroundColor: '#6200EE',
    margin: 16,
    marginBottom: 8,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  addButtonText: { color: '#fff', fontWeight: '600', fontSize: 15 },

  // Habit card
  habitCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  habitHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  habitName: { flex: 1, fontSize: 17, fontWeight: '600', color: '#1a1a1a' },
  deleteBtn: { padding: 4 },
  deleteBtnText: { color: '#aaa', fontSize: 14 },
  habitMeta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  habitFreq: { fontSize: 13, color: '#888' },
  habitStreak: { fontSize: 13, color: '#FF9800', fontWeight: '600' },

  // Progress
  progressTrack: {
    height: 6,
    backgroundColor: '#f0f0f0',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: '#6200EE' },
  progressText: { fontSize: 12, color: '#888', marginBottom: 10 },

  // Heat map
  heatMapRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  heatCell: { alignItems: 'center', gap: 4 },
  heatDot: { width: 28, height: 28, borderRadius: 6 },
  heatDotFilled: { backgroundColor: '#6200EE' },
  heatDotEmpty: { backgroundColor: '#f0f0f0' },
  heatLabel: { fontSize: 10, color: '#aaa' },

  // Complete button
  completeBtn: {
    backgroundColor: '#6200EE',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  completeBtnDone: { backgroundColor: '#e8f5e9' },
  completeBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  completeBtnTextDone: { color: '#4CAF50' },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 24 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
  fieldLabel: { fontSize: 13, color: '#555', marginBottom: 4, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
    fontSize: 16,
  },
  freqRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  freqBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  freqBtnActive: { backgroundColor: '#6200EE', borderColor: '#6200EE' },
  freqBtnText: { fontSize: 14, color: '#555' },
  freqBtnTextActive: { color: '#fff', fontWeight: '600' },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 24,
  },
  btnPrimary: {
    backgroundColor: '#6200EE',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  btnPrimaryText: { color: '#fff', fontWeight: 'bold' },
  btnSecondary: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  btnSecondaryText: { color: '#555' },
});
