// TasksScreen — all tasks list with filter and complete toggle
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTaskStore } from '../stores/taskStore';
import { useRewardStore } from '../stores/rewardStore';
import type { Task, RewardTransaction } from '../models';

type Filter = 'all' | 'today' | 'pending' | 'done';

function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function taskColor(task: Task): string {
  if (task.completed) return '#4CAF50';
  return task.type === 'required' ? '#6200EE' : '#FF9800';
}

export default function TasksScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { tasks, removeTask, updateTask } = useTaskStore();
  const { addTransaction } = useRewardStore();
  const [filter, setFilter] = useState<Filter>('all');

  const today = toDateString(new Date());

  const filtered = tasks.filter((t) => {
    if (filter === 'today') return t.date === today;
    if (filter === 'pending') return !t.completed;
    if (filter === 'done') return t.completed;
    return true;
  }).sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return (a.startTime ?? '').localeCompare(b.startTime ?? '');
  });

  const handleComplete = useCallback(async (task: Task) => {
    if (task.completed) return;
    const updated = { ...task, completed: true };
    await updateTask(updated);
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

  const handleDelete = useCallback((task: Task) => {
    Alert.alert('Удалить задачу?', task.title, [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Удалить', style: 'destructive', onPress: () => removeTask(task.id) },
    ]);
  }, [removeTask]);

  const renderItem = ({ item }: { item: Task }) => (
    <View style={[styles.card, { borderLeftColor: taskColor(item) }]}>
      <View style={styles.cardTop}>
        <View style={styles.cardInfo}>
          <Text style={[styles.cardTitle, item.completed && styles.strikethrough]}>
            {item.title}
          </Text>
          <Text style={styles.cardDate}>
            {item.date}{item.startTime ? ` · ${item.startTime}` : ''}
            {item.endTime ? ` – ${item.endTime}` : ''}
          </Text>
          <Text style={styles.cardMeta}>
            {item.type === 'required' ? '⭐ Обязательная' : '○ Дополнительная'}
            {item.reward > 0 ? ` · +${item.reward} руб` : ''}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.checkBtn, item.completed && styles.checkBtnDone]}
          onPress={() => handleComplete(item)}
        >
          <Text style={styles.checkBtnText}>{item.completed ? '✓' : '○'}</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.cardActions}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => (navigation as any).navigate('CalendarTab', {
            screen: 'TaskForm',
            params: { task: item, date: item.date },
          })}
        >
          <Text style={styles.actionBtnText}>Изменить</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.actionBtnDanger]}
          onPress={() => handleDelete(item)}
        >
          <Text style={[styles.actionBtnText, styles.actionBtnDangerText]}>Удалить</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Text style={styles.title}>Задачи</Text>

      {/* Filter tabs */}
      <View style={styles.filterRow}>
        {([
          { key: 'all', label: 'Все' },
          { key: 'today', label: 'Сегодня' },
          { key: 'pending', label: 'Активные' },
          { key: 'done', label: 'Выполненные' },
        ] as { key: Filter; label: string }[]).map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterBtn, filter === f.key && styles.filterBtnActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(t) => t.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.empty}>Нет задач. Добавьте задачу через Календарь.</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  title: { fontSize: 24, fontWeight: 'bold', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  filterRow: { flexDirection: 'row', paddingHorizontal: 12, paddingBottom: 8, gap: 6 },
  filterBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#e8e8e8',
  },
  filterBtnActive: { backgroundColor: '#6200EE' },
  filterText: { fontSize: 12, color: '#555' },
  filterTextActive: { color: '#fff', fontWeight: '600' },
  list: { padding: 12, paddingBottom: 32 },
  empty: { textAlign: 'center', color: '#888', marginTop: 40, paddingHorizontal: 24 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    borderLeftWidth: 4,
    padding: 12,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start' },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: '#1a1a1a' },
  strikethrough: { textDecorationLine: 'line-through', color: '#9E9E9E' },
  cardDate: { fontSize: 12, color: '#888', marginTop: 2 },
  cardMeta: { fontSize: 12, color: '#aaa', marginTop: 2 },
  checkBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  checkBtnDone: { backgroundColor: '#4CAF50' },
  checkBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  cardActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#f0f0f0',
  },
  actionBtnText: { fontSize: 12, color: '#333' },
  actionBtnDanger: { backgroundColor: '#fff0f0' },
  actionBtnDangerText: { color: '#d32f2f' },
});
