// DayDetailScreen — Tasks and free time for a selected day
// Requirements: 2.2, 2.5, 3.1, 3.2, 1.4, 5.2, 5.3

import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Animated,
  Modal,
  TextInput,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTaskStore } from '../stores/taskStore';
import { useRewardStore } from '../stores/rewardStore';
import TimePicker from '../components/TimePicker';
import type { Task, FreeTimeSlot, RewardTransaction } from '../models';
import type { CalendarStackParamList } from '../navigation/AppNavigator';

type DayDetailRouteProp = RouteProp<CalendarStackParamList, 'DayDetail'>;
type DayDetailNavProp = StackNavigationProp<CalendarStackParamList, 'DayDetail'>;

function taskColor(task: Task): string {
  if (task.completed) return '#4CAF50';
  return task.type === 'required' ? '#6200EE' : '#FF9800';
}

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  const months = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
  ];
  return `${parseInt(d)} ${months[parseInt(m) - 1]} ${y}`;
}

function generateId(): string {
  return `slot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// ─── Free time modal ──────────────────────────────────────────────────────────

interface FreeTimeModalProps {
  visible: boolean;
  date: string;
  onSave: (slot: FreeTimeSlot) => void;
  onCancel: () => void;
}

function FreeTimeModal({ visible, date, onSave, onCancel }: FreeTimeModalProps) {
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [label, setLabel] = useState('');
  const [error, setError] = useState('');

  function reset() {
    setStartTime('');
    setEndTime('');
    setLabel('');
    setError('');
  }

  function handleSave() {
    if (!startTime || !endTime) {
      setError('Укажите время начала и окончания');
      return;
    }
    if (endTime <= startTime) {
      setError('Время окончания должно быть позже времени начала');
      return;
    }
    // Validate within 24h day
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    const startMins = sh * 60 + sm;
    const endMins = eh * 60 + em;
    if (startMins < 0 || endMins > 24 * 60) {
      setError('Время должно быть в пределах суток (00:00 – 24:00)');
      return;
    }
    const slot: FreeTimeSlot = {
      id: generateId(),
      date,
      startTime,
      endTime,
      label: label.trim() || undefined,
    };
    onSave(slot);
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
          <Text style={styles.modalTitle}>Свободное время</Text>
          <Text style={styles.modalDate}>{formatDate(date)}</Text>

          <View style={styles.timeRow}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <TimePicker label="Начало" value={startTime} onChange={(t) => { setStartTime(t); setError(''); }} />
            </View>
            <View style={{ flex: 1 }}>
              <TimePicker label="Окончание" value={endTime} onChange={(t) => { setEndTime(t); setError(''); }} />
            </View>
          </View>

          <Text style={styles.fieldLabel}>Название (необязательно)</Text>
          <TextInput
            style={styles.input}
            value={label}
            onChangeText={setLabel}
            placeholder="Отдых, прогулка..."
            placeholderTextColor="#9E9E9E"
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.btnSecondary} onPress={handleCancel}>
              <Text style={styles.btnSecondaryText}>Отмена</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnPrimary} onPress={handleSave}>
              <Text style={styles.btnPrimaryText}>Добавить</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ─── Task card ────────────────────────────────────────────────────────────────

interface TaskCardProps {
  task: Task;
  onPress: (task: Task) => void;
  onToggleComplete: (task: Task) => void;
}

function TaskCard({ task, onPress, onToggleComplete }: TaskCardProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const handleComplete = useCallback(() => {
    if (task.completed) return;
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.06, duration: 100, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start(() => onToggleComplete(task));
  }, [task, scale, onToggleComplete]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[styles.card, { borderLeftColor: taskColor(task) }]}
        onPress={() => onPress(task)}
      >
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, task.completed && styles.strikethrough]}>
            {task.title}
          </Text>
          <TouchableOpacity
            onPress={handleComplete}
            style={[styles.badge, task.completed ? styles.badgeDone : styles.badgePending]}
          >
            <Text style={styles.badgeText}>{task.completed ? '✓' : '○'}</Text>
          </TouchableOpacity>
        </View>
        {task.description ? (
          <Text style={styles.cardDesc} numberOfLines={2}>{task.description}</Text>
        ) : null}
        <View style={styles.cardMeta}>
          {task.startTime ? (
            <Text style={styles.metaText}>
              🕐 {task.startTime}{task.endTime ? ` – ${task.endTime}` : ''}
            </Text>
          ) : null}
          <View style={[styles.typeBadge, { backgroundColor: task.type === 'required' ? '#EDE7F6' : '#FFF3E0' }]}>
            <Text style={[styles.typeBadgeText, { color: task.type === 'required' ? '#6200EE' : '#E65100' }]}>
              {task.type === 'required' ? 'Обязательная' : 'Дополнительная'}
            </Text>
          </View>
          {task.reward > 0 && <Text style={styles.rewardText}>+{task.reward} ₽</Text>}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── Free time card ───────────────────────────────────────────────────────────

function FreeTimeCard({
  slot,
  onConvert,
  onRemove,
}: {
  slot: FreeTimeSlot;
  onConvert: (slot: FreeTimeSlot) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <View style={styles.freeCard}>
      <View style={styles.freeCardLeft}>
        <Text style={styles.freeCardTime}>🟣 {slot.startTime} – {slot.endTime}</Text>
        {slot.label ? <Text style={styles.freeCardLabel}>{slot.label}</Text> : null}
      </View>
      <View style={styles.freeCardActions}>
        <TouchableOpacity onPress={() => onConvert(slot)} style={styles.actionBtn}>
          <Text style={styles.actionBtnText}>→ Задача</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => onRemove(slot.id)} style={[styles.actionBtn, styles.removeBtn]}>
          <Text style={styles.removeBtnText}>✕</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function DayDetailScreen() {
  const route = useRoute<DayDetailRouteProp>();
  const navigation = useNavigation<DayDetailNavProp>();
  const { date } = route.params;
  const insets = useSafeAreaInsets();

  const { tasks, freeTimeSlots, removeFreeTimeSlot, updateTask, addFreeTimeSlot } = useTaskStore();
  const { addTransaction } = useRewardStore();
  const [freeTimeModalVisible, setFreeTimeModalVisible] = useState(false);

  const dayTasks = tasks
    .filter((t) => t.date === date)
    .sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''));

  const daySlots = freeTimeSlots
    .filter((s) => s.date === date)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const handleTaskPress = useCallback((task: Task) => {
    navigation.navigate('TaskForm', { task, date });
  }, [navigation, date]);

  const handleAddTask = useCallback(() => {
    navigation.navigate('TaskForm', { date });
  }, [navigation, date]);

  const handleConvertSlot = useCallback((slot: FreeTimeSlot) => {
    navigation.navigate('TaskForm', { date: slot.date });
  }, [navigation]);

  const handleRemoveSlot = useCallback((id: string) => {
    Alert.alert('Удалить свободное время?', undefined, [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Удалить', style: 'destructive', onPress: () => removeFreeTimeSlot(id) },
    ]);
  }, [removeFreeTimeSlot]);

  const handleToggleComplete = useCallback(async (task: Task) => {
    if (task.completed) return;
    const completed = { ...task, completed: true };
    await updateTask(completed);
    if (task.reward > 0) {
      const tx: RewardTransaction = {
        id: `reward-${task.id}-${Date.now()}`,
        taskId: task.id,
        taskTitle: task.title,
        amount: task.reward,
        type: 'task',
        createdAt: new Date().toISOString(),
      };
      await addTransaction(tx);
    }
  }, [updateTask, addTransaction]);

  const handleSaveFreeTime = useCallback(async (slot: FreeTimeSlot) => {
    setFreeTimeModalVisible(false);
    await addFreeTimeSlot(slot);
  }, [addFreeTimeSlot]);

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>‹ Назад</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{formatDate(date)}</Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.sectionTitle}>Задачи ({dayTasks.length})</Text>
        {dayTasks.length === 0 ? (
          <Text style={styles.emptyText}>Нет задач на этот день</Text>
        ) : (
          dayTasks.map((task) => (
            <TaskCard key={task.id} task={task} onPress={handleTaskPress} onToggleComplete={handleToggleComplete} />
          ))
        )}

        {daySlots.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 16 }]}>
              Свободное время ({daySlots.length})
            </Text>
            {daySlots.map((slot) => (
              <FreeTimeCard key={slot.id} slot={slot} onConvert={handleConvertSlot} onRemove={handleRemoveSlot} />
            ))}
          </>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB row */}
      <View style={[styles.fabRow, { bottom: insets.bottom + 16 }]}>
        <TouchableOpacity style={[styles.fab, styles.fabSecondary]} onPress={() => setFreeTimeModalVisible(true)}>
          <Text style={styles.fabText}>+ Свободное время</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.fab} onPress={handleAddTask}>
          <Text style={styles.fabText}>+ Задача</Text>
        </TouchableOpacity>
      </View>

      <FreeTimeModal
        visible={freeTimeModalVisible}
        date={date}
        onSave={handleSaveFreeTime}
        onCancel={() => setFreeTimeModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backBtn: { width: 64 },
  backBtnText: { color: '#6200EE', fontSize: 16 },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#212121' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: '#757575', marginBottom: 8, textTransform: 'uppercase' },
  emptyText: { color: '#9E9E9E', fontSize: 15, marginBottom: 8 },

  card: {
    borderLeftWidth: 4,
    borderRadius: 8,
    backgroundColor: '#FAFAFA',
    padding: 12,
    marginBottom: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 15, fontWeight: '600', color: '#212121', flex: 1 },
  strikethrough: { textDecorationLine: 'line-through', color: '#9E9E9E' },
  badge: { borderRadius: 12, width: 28, height: 28, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  badgeDone: { backgroundColor: '#4CAF50' },
  badgePending: { backgroundColor: '#E0E0E0' },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  cardDesc: { fontSize: 13, color: '#616161', marginTop: 4 },
  cardMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8, alignItems: 'center' },
  metaText: { fontSize: 12, color: '#9E9E9E' },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  typeBadgeText: { fontSize: 11, fontWeight: '600' },
  rewardText: { fontSize: 12, color: '#4CAF50', fontWeight: '600' },

  freeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F3E5F5',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  freeCardLeft: { flex: 1 },
  freeCardTime: { fontSize: 14, color: '#7B1FA2', fontWeight: '500' },
  freeCardLabel: { fontSize: 12, color: '#9C27B0', marginTop: 2 },
  freeCardActions: { flexDirection: 'row', gap: 8 },
  actionBtn: { backgroundColor: '#9C27B0', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  actionBtnText: { color: '#fff', fontSize: 12 },
  removeBtn: { backgroundColor: '#EF9A9A' },
  removeBtnText: { color: '#C62828', fontSize: 12 },

  fabRow: {
    position: 'absolute',
    right: 16,
    flexDirection: 'row',
    gap: 8,
  },
  fab: {
    backgroundColor: '#6200EE',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  fabText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  fabSecondary: { backgroundColor: '#9C27B0' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1a1a1a', marginBottom: 4 },
  modalDate: { fontSize: 13, color: '#888', marginBottom: 16 },
  timeRow: { flexDirection: 'row' },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#616161', marginBottom: 6, textTransform: 'uppercase' },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#212121',
    backgroundColor: '#FAFAFA',
    marginBottom: 8,
  },
  errorText: { fontSize: 12, color: '#F44336', marginBottom: 8 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 8 },
  btnPrimary: { backgroundColor: '#6200EE', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  btnPrimaryText: { color: '#fff', fontWeight: '700' },
  btnSecondary: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#ccc' },
  btnSecondaryText: { color: '#555' },
});
