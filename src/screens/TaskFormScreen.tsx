// TaskFormScreen — Create / Edit a task
// Requirements: 1.1, 1.2, 1.3, 1.6, 5.1, 6.2

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTaskStore } from '../stores/taskStore';
import { validateTask, ValidationError } from '../services/TaskValidation';
import TimePicker from '../components/TimePicker';
import type { Task } from '../models';
import type { CalendarStackParamList } from '../navigation/AppNavigator';

type TaskFormRouteProp = RouteProp<CalendarStackParamList, 'TaskForm'>;
type TaskFormNavProp = StackNavigationProp<CalendarStackParamList, 'TaskForm'>;

type RepeatOption = 'daily' | 'weekly' | 'monthly' | null;
type NotifyOption = 5 | 10 | 15 | 30 | 60 | null;

interface FormErrors {
  title?: string;
  endTime?: string;
  reward?: string;
}

function generateId(): string {
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

interface FieldProps {
  label: string;
  error?: string;
  children: React.ReactNode;
}

function Field({ label, error, children }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

interface SegmentProps<T> {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}

function Segment<T>({ options, value, onChange }: SegmentProps<T>) {
  return (
    <View style={styles.segment}>
      {options.map((opt) => (
        <TouchableOpacity
          key={String(opt.value)}
          style={[styles.segmentBtn, value === opt.value && styles.segmentBtnActive]}
          onPress={() => onChange(opt.value)}
        >
          <Text style={[styles.segmentText, value === opt.value && styles.segmentTextActive]}>
            {opt.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function TaskFormScreen() {
  const navigation = useNavigation<TaskFormNavProp>();
  const route = useRoute<TaskFormRouteProp>();
  const { addTask, updateTask } = useTaskStore();
  const insets = useSafeAreaInsets();

  const existing = route.params?.task ?? null;
  const initialDate = route.params?.date ?? new Date().toISOString().slice(0, 10);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [date] = useState(existing?.date ?? initialDate);
  const [startTime, setStartTime] = useState(existing?.startTime ?? '');
  const [endTime, setEndTime] = useState(existing?.endTime ?? '');
  const [type, setType] = useState<'required' | 'optional'>(existing?.type ?? 'required');
  const [reward, setReward] = useState(existing?.reward != null ? String(existing.reward) : '');
  const [repeat, setRepeat] = useState<RepeatOption>(existing?.repeat ?? null);
  const [notifyBefore, setNotifyBefore] = useState<NotifyOption>(
    (existing?.notifyBefore as NotifyOption) ?? 15,
  );
  const [notifyEnabled, setNotifyEnabled] = useState(existing?.notifyBefore != null);
  const [errors, setErrors] = useState<FormErrors>({});

  const validate = useCallback((): boolean => {
    const errs: FormErrors = {};
    if (!title.trim()) errs.title = 'Название не может быть пустым';
    if (startTime && endTime && endTime <= startTime) {
      errs.endTime = 'Время окончания должно быть позже времени начала';
    }
    const rewardNum = Number(reward);
    if (reward !== '' && (isNaN(rewardNum) || rewardNum < 0)) {
      errs.reward = 'Награда должна быть неотрицательным числом';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }, [title, startTime, endTime, reward]);

  const handleSave = useCallback(async () => {
    if (!validate()) return;

    const task: Task = {
      id: existing?.id ?? generateId(),
      title: title.trim(),
      description: description.trim() || undefined,
      date,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
      type,
      reward: reward !== '' ? Number(reward) : 0,
      completed: existing?.completed ?? false,
      repeat: repeat ?? null,
      notifyBefore: notifyEnabled ? notifyBefore ?? 15 : undefined,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };

    try {
      validateTask(task);
      if (existing) {
        await updateTask(task);
      } else {
        await addTask(task);
      }
      navigation.goBack();
    } catch (e) {
      if (e instanceof ValidationError) {
        Alert.alert('Ошибка', e.message);
      } else {
        Alert.alert('Ошибка', 'Не удалось сохранить задачу');
      }
    }
  }, [validate, existing, title, description, date, startTime, endTime, type, reward, repeat, notifyEnabled, notifyBefore, addTask, updateTask, navigation]);

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
          <Text style={styles.cancelText}>Отмена</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{existing ? 'Редактировать' : 'Новая задача'}</Text>
        <TouchableOpacity onPress={handleSave} style={styles.headerBtn}>
          <Text style={styles.saveText}>Сохранить</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

        <Field label="Название *" error={errors.title}>
          <TextInput
            style={[styles.input, errors.title ? styles.inputError : null]}
            value={title}
            onChangeText={(v) => { setTitle(v); setErrors((e) => ({ ...e, title: undefined })); }}
            placeholder="Введите название задачи"
            placeholderTextColor="#9E9E9E"
            returnKeyType="next"
          />
        </Field>

        <Field label="Описание">
          <TextInput
            style={[styles.input, styles.inputMultiline]}
            value={description}
            onChangeText={setDescription}
            placeholder="Необязательное описание"
            placeholderTextColor="#9E9E9E"
            multiline
            numberOfLines={3}
          />
        </Field>

        <Field label="Дата">
          <View style={[styles.input, styles.readOnly]}>
            <Text style={styles.readOnlyText}>{date}</Text>
          </View>
        </Field>

        {/* Нативный выбор времени */}
        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <TimePicker
              label="Начало"
              value={startTime}
              onChange={(t) => { setStartTime(t); setErrors((e) => ({ ...e, endTime: undefined })); }}
              placeholder="Не задано"
            />
          </View>
          <View style={{ flex: 1 }}>
            <TimePicker
              label="Окончание"
              value={endTime}
              onChange={(t) => { setEndTime(t); setErrors((e) => ({ ...e, endTime: undefined })); }}
              error={errors.endTime}
              placeholder="Не задано"
            />
          </View>
        </View>

        <Field label="Тип задачи">
          <Segment
            options={[
              { label: 'Обязательная', value: 'required' as const },
              { label: 'Дополнительная', value: 'optional' as const },
            ]}
            value={type}
            onChange={setType}
          />
        </Field>

        <Field label="Награда (руб)" error={errors.reward}>
          <TextInput
            style={[styles.input, errors.reward ? styles.inputError : null]}
            value={reward}
            onChangeText={(v) => { setReward(v); setErrors((e) => ({ ...e, reward: undefined })); }}
            keyboardType="numeric"
            placeholder="Введите сумму награды"
            placeholderTextColor="#9E9E9E"
          />
        </Field>

        <Field label="Повторение">
          <Segment
            options={[
              { label: 'Нет', value: null as RepeatOption },
              { label: 'Ежедневно', value: 'daily' as RepeatOption },
              { label: 'Еженедельно', value: 'weekly' as RepeatOption },
              { label: 'Ежемесячно', value: 'monthly' as RepeatOption },
            ]}
            value={repeat}
            onChange={setRepeat}
          />
        </Field>

        <Field label="Напоминание">
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Включить напоминание</Text>
            <Switch value={notifyEnabled} onValueChange={setNotifyEnabled} />
          </View>
          {notifyEnabled && (
            <Segment
              options={[
                { label: '5 мин', value: 5 as NotifyOption },
                { label: '10 мин', value: 10 as NotifyOption },
                { label: '15 мин', value: 15 as NotifyOption },
                { label: '30 мин', value: 30 as NotifyOption },
                { label: '60 мин', value: 60 as NotifyOption },
              ]}
              value={notifyBefore}
              onChange={setNotifyBefore}
            />
          )}
        </Field>

        <View style={{ height: 40 }} />
      </ScrollView>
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
    backgroundColor: '#fff',
  },
  headerBtn: { minWidth: 72 },
  cancelText: { color: '#757575', fontSize: 16 },
  saveText: { color: '#6200EE', fontSize: 16, fontWeight: '700', textAlign: 'right' },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#212121' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  field: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', color: '#616161', marginBottom: 6, textTransform: 'uppercase' },
  errorText: { fontSize: 12, color: '#F44336', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#212121',
    backgroundColor: '#FAFAFA',
  },
  inputError: { borderColor: '#F44336' },
  inputMultiline: { minHeight: 80, textAlignVertical: 'top' },
  readOnly: { backgroundColor: '#F5F5F5' },
  readOnlyText: { fontSize: 15, color: '#757575' },
  row: { flexDirection: 'row' },
  segment: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  segmentBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    backgroundColor: '#FAFAFA',
  },
  segmentBtnActive: { backgroundColor: '#6200EE', borderColor: '#6200EE' },
  segmentText: { fontSize: 13, color: '#616161' },
  segmentTextActive: { color: '#fff', fontWeight: '600' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  switchLabel: { fontSize: 15, color: '#212121' },
});
