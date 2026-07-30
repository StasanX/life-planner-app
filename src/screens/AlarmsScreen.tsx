// AlarmsScreen — create, edit, delete and toggle alarms
// Requirements: 6.4, 6.5, 6.6

import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Switch,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmStore } from '../stores/alarmStore';
import { scheduleAlarm, cancelAlarm, snoozeAlarm } from '../services/AlarmService';
import TimePicker from '../components/TimePicker';
import type { Alarm } from '../models';

const DAY_LABELS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const SNOOZE_OPTIONS: Array<5 | 10 | 15> = [5, 10, 15];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateId(): string {
  return `alarm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function emptyAlarm(): Alarm {
  return {
    id: generateId(),
    time: '08:00',
    label: '',
    enabled: true,
    days: [],
  };
}

// ─── AlarmFormModal ───────────────────────────────────────────────────────────

interface AlarmFormModalProps {
  visible: boolean;
  initial: Alarm;
  onSave: (alarm: Alarm) => void;
  onCancel: () => void;
}

function AlarmFormModal({ visible, initial, onSave, onCancel }: AlarmFormModalProps) {
  const [alarm, setAlarm] = useState<Alarm>(initial);

  // Reset form when modal opens with new initial value
  React.useEffect(() => {
    setAlarm(initial);
  }, [initial, visible]);

  function toggleDay(day: number) {
    setAlarm((prev) => ({
      ...prev,
      days: prev.days.includes(day)
        ? prev.days.filter((d) => d !== day)
        : [...prev.days, day].sort(),
    }));
  }

  function handleSave() {
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (!timeRegex.test(alarm.time)) {
      Alert.alert('Ошибка', 'Выберите время будильника');
      return;
    }
    onSave(alarm);
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>
            {initial.label ? 'Редактировать будильник' : 'Новый будильник'}
          </Text>

          <Text style={styles.label}>Время</Text>
          <TimePicker
            label=""
            value={alarm.time}
            onChange={(t) => setAlarm((prev) => ({ ...prev, time: t }))}
            placeholder="Выбрать время"
          />

          <Text style={styles.label}>Название</Text>
          <TextInput
            style={styles.input}
            value={alarm.label}
            onChangeText={(text) => setAlarm((prev) => ({ ...prev, label: text }))}
            placeholder="Будильник"
          />

          <Text style={styles.label}>Повторять</Text>
          <View style={styles.daysRow}>
            {DAY_LABELS.map((d, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.dayBtn, alarm.days.includes(i) && styles.dayBtnActive]}
                onPress={() => toggleDay(i)}
              >
                <Text style={[styles.dayBtnText, alarm.days.includes(i) && styles.dayBtnTextActive]}>
                  {d}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.btnSecondary} onPress={onCancel}>
              <Text style={styles.btnSecondaryText}>Отмена</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnPrimary} onPress={handleSave}>
              <Text style={styles.btnPrimaryText}>Сохранить</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ─── AlarmItem ────────────────────────────────────────────────────────────────

interface AlarmItemProps {
  alarm: Alarm;
  onToggle: (alarm: Alarm) => void;
  onEdit: (alarm: Alarm) => void;
  onDelete: (alarm: Alarm) => void;
  onSnooze: (alarm: Alarm) => void;
}

function AlarmItem({ alarm, onToggle, onEdit, onDelete, onSnooze }: AlarmItemProps) {
  const repeatLabel =
    alarm.days.length === 0
      ? 'Однократно'
      : alarm.days.map((d) => DAY_LABELS[d]).join(', ');

  return (
    <View style={styles.alarmCard}>
      <View style={styles.alarmMain}>
        <View>
          <Text style={styles.alarmTime}>{alarm.time}</Text>
          <Text style={styles.alarmLabel}>{alarm.label || 'Будильник'}</Text>
          <Text style={styles.alarmRepeat}>{repeatLabel}</Text>
        </View>
        <Switch
          value={alarm.enabled}
          onValueChange={() => onToggle(alarm)}
        />
      </View>

      <View style={styles.alarmActions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => onEdit(alarm)}>
          <Text style={styles.actionBtnText}>Изменить</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => onSnooze(alarm)}>
          <Text style={styles.actionBtnText}>Отложить</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.actionBtnDanger]} onPress={() => onDelete(alarm)}>
          <Text style={[styles.actionBtnText, styles.actionBtnDangerText]}>Удалить</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── AlarmsScreen ─────────────────────────────────────────────────────────────

export default function AlarmsScreen() {
  const { alarms, addAlarm, updateAlarm, removeAlarm } = useAlarmStore();
  const insets = useSafeAreaInsets();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingAlarm, setEditingAlarm] = useState<Alarm>(emptyAlarm());
  const [snoozeModalVisible, setSnoozeModalVisible] = useState(false);
  const [snoozeTarget, setSnoozeTarget] = useState<Alarm | null>(null);

  function openNew() {
    setEditingAlarm(emptyAlarm());
    setModalVisible(true);
  }

  function openEdit(alarm: Alarm) {
    setEditingAlarm(alarm);
    setModalVisible(true);
  }

  async function handleSave(alarm: Alarm) {
    setModalVisible(false);
    const isNew = !alarms.find((a: Alarm) => a.id === alarm.id);
    if (isNew) {
      await addAlarm(alarm);
    } else {
      await updateAlarm(alarm);
    }
    if (alarm.enabled) {
      await scheduleAlarm(alarm);
    } else {
      await cancelAlarm(alarm.id);
    }
  }

  async function handleToggle(alarm: Alarm) {
    const updated = { ...alarm, enabled: !alarm.enabled };
    await updateAlarm(updated);
    if (updated.enabled) {
      await scheduleAlarm(updated);
    } else {
      await cancelAlarm(updated.id);
    }
  }

  async function handleDelete(alarm: Alarm) {
    Alert.alert('Удалить будильник', `Удалить "${alarm.label || alarm.time}"?`, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          await cancelAlarm(alarm.id);
          await removeAlarm(alarm.id);
        },
      },
    ]);
  }

  function handleSnoozePress(alarm: Alarm) {
    setSnoozeTarget(alarm);
    setSnoozeModalVisible(true);
  }

  async function handleSnooze(minutes: 5 | 10 | 15) {
    setSnoozeModalVisible(false);
    if (snoozeTarget) {
      await snoozeAlarm(snoozeTarget, minutes);
    }
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Text style={styles.title}>Будильники</Text>

      <FlatList
        data={alarms}
        keyExtractor={(a) => a.id}
        renderItem={({ item }) => (
          <AlarmItem
            alarm={item}
            onToggle={handleToggle}
            onEdit={openEdit}
            onDelete={handleDelete}
            onSnooze={handleSnoozePress}
          />
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>Нет будильников. Нажмите «+» чтобы добавить.</Text>
        }
        contentContainerStyle={styles.list}
      />

      <TouchableOpacity style={styles.fab} onPress={openNew}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <AlarmFormModal
        visible={modalVisible}
        initial={editingAlarm}
        onSave={handleSave}
        onCancel={() => setModalVisible(false)}
      />

      {/* Snooze picker modal */}
      <Modal visible={snoozeModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Отложить на</Text>
            {SNOOZE_OPTIONS.map((m) => (
              <TouchableOpacity key={m} style={styles.snoozeBtn} onPress={() => handleSnooze(m)}>
                <Text style={styles.snoozeBtnText}>{m} минут</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.btnSecondary, { marginTop: 8 }]}
              onPress={() => setSnoozeModalVisible(false)}
            >
              <Text style={styles.btnSecondaryText}>Отмена</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  title: { fontSize: 24, fontWeight: 'bold', padding: 16, paddingBottom: 8 },
  list: { padding: 16, paddingBottom: 80 },
  empty: { textAlign: 'center', color: '#888', marginTop: 40 },

  alarmCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  alarmMain: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  alarmTime: { fontSize: 32, fontWeight: 'bold', color: '#1a1a1a' },
  alarmLabel: { fontSize: 14, color: '#555', marginTop: 2 },
  alarmRepeat: { fontSize: 12, color: '#888', marginTop: 2 },
  alarmActions: { flexDirection: 'row', marginTop: 12, gap: 8 },

  actionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  actionBtnText: { fontSize: 13, color: '#333' },
  actionBtnDanger: { backgroundColor: '#fff0f0' },
  actionBtnDangerText: { color: '#d32f2f' },

  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#6200EE',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 32 },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 16 },
  label: { fontSize: 13, color: '#555', marginBottom: 4, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
    fontSize: 16,
  },
  daysRow: { flexDirection: 'row', gap: 6, marginTop: 4 },
  dayBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#ccc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBtnActive: { backgroundColor: '#6200EE', borderColor: '#6200EE' },
  dayBtnText: { fontSize: 11, color: '#555' },
  dayBtnTextActive: { color: '#fff' },

  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 24 },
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

  snoozeBtn: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    alignItems: 'center',
  },
  snoozeBtnText: { fontSize: 16, color: '#333' },
});
