// CalendarScreen — Calendar with month/week/day views
// Requirements: 2.1, 2.2, 2.3, 2.4, 2.6

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTaskStore } from '../stores/taskStore';
import type { Task } from '../models';
import type { CalendarStackParamList } from '../navigation/AppNavigator';

type CalendarNavProp = StackNavigationProp<CalendarStackParamList, 'Calendar'>;
type ViewMode = 'month' | 'week' | 'day';

const SCREEN_WIDTH = Dimensions.get('window').width;

function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function taskColor(task: Task): string {
  if (task.completed) return '#4CAF50';
  return task.type === 'required' ? '#6200EE' : '#FF9800';
}

const DAY_NAMES_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const MONTH_NAMES = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

// ─── Week strip ───────────────────────────────────────────────────────────────

function WeekStrip({
  weekStart,
  tasks,
  selectedDate,
  onSelectDate,
}: {
  weekStart: Date;
  tasks: Task[];
  selectedDate: string;
  onSelectDate: (d: string) => void;
}) {
  const today = toDateString(new Date());
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <View style={styles.weekStrip}>
      {days.map((d, i) => {
        const ds = toDateString(d);
        const dayTasks = tasks.filter((t) => t.date === ds);
        const isToday = ds === today;
        const isSelected = ds === selectedDate;
        return (
          <TouchableOpacity
            key={ds}
            style={[styles.weekDay, isSelected && styles.weekDaySelected, isToday && !isSelected && styles.weekDayToday]}
            onPress={() => onSelectDate(ds)}
          >
            <Text style={[styles.weekDayName, isSelected && styles.weekDayTextSelected]}>
              {DAY_NAMES_SHORT[i]}
            </Text>
            <Text style={[styles.weekDayNum, isSelected && styles.weekDayTextSelected, isToday && !isSelected && styles.todayNum]}>
              {d.getDate()}
            </Text>
            <View style={styles.dotRow}>
              {dayTasks.slice(0, 3).map((t) => (
                <View key={t.id} style={[styles.dot, { backgroundColor: isSelected ? '#fff' : taskColor(t) }]} />
              ))}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── Day timeline ─────────────────────────────────────────────────────────────

function DayTimeline({
  date,
  tasks,
  onTaskPress,
  onAddTask,
}: {
  date: string;
  tasks: Task[];
  onTaskPress: (t: Task) => void;
  onAddTask: () => void;
}) {
  const dayTasks = tasks
    .filter((t) => t.date === date)
    .sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''));

  return (
    <ScrollView style={styles.timeline} contentContainerStyle={{ paddingBottom: 100 }}>
      {dayTasks.length === 0 ? (
        <View style={styles.emptyDay}>
          <Text style={styles.emptyDayText}>Нет задач на этот день</Text>
          <TouchableOpacity style={styles.addTaskBtn} onPress={onAddTask}>
            <Text style={styles.addTaskBtnText}>+ Добавить задачу</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {dayTasks.map((task) => (
            <TouchableOpacity
              key={task.id}
              style={[styles.taskItem, { borderLeftColor: taskColor(task) }]}
              onPress={() => onTaskPress(task)}
            >
              <View style={styles.taskTime}>
                {task.startTime ? <Text style={styles.taskTimeText}>{task.startTime}</Text> : null}
                {task.endTime ? <Text style={styles.taskTimeText}>{task.endTime}</Text> : null}
              </View>
              <View style={styles.taskInfo}>
                <Text style={[styles.taskTitle, task.completed && styles.taskCompleted]}>
                  {task.title}
                </Text>
                {task.description ? (
                  <Text style={styles.taskDesc} numberOfLines={1}>{task.description}</Text>
                ) : null}
                <View style={styles.taskMetaRow}>
                  <View style={[styles.taskTypeBadge, { backgroundColor: task.type === 'required' ? '#EDE7F6' : '#FFF3E0' }]}>
                    <Text style={[styles.taskTypeBadgeText, { color: task.type === 'required' ? '#6200EE' : '#E65100' }]}>
                      {task.type === 'required' ? 'Обязательная' : 'Дополнительная'}
                    </Text>
                  </View>
                  {task.reward > 0 && (
                    <Text style={styles.taskReward}>+{task.reward} ₽</Text>
                  )}
                  {task.completed && <Text style={styles.taskDone}>✓</Text>}
                </View>
              </View>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.addMoreBtn} onPress={onAddTask}>
            <Text style={styles.addMoreBtnText}>+ Добавить задачу</Text>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function CalendarScreen() {
  const navigation = useNavigation<CalendarNavProp>();
  const { tasks, freeTimeSlots, loadFromDb, isLoaded } = useTaskStore();
  const insets = useSafeAreaInsets();

  const today = toDateString(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [weekStart, setWeekStart] = useState<Date>(startOfWeek(new Date()));

  useEffect(() => {
    if (!isLoaded) loadFromDb();
  }, []);

  const markedDates = useMemo(() => {
    const marks: Record<string, any> = {};
    tasks.forEach((task) => {
      if (!marks[task.date]) marks[task.date] = { dots: [] };
      marks[task.date].dots.push({ color: taskColor(task), key: task.id });
    });
    freeTimeSlots.forEach((slot) => {
      if (!marks[slot.date]) marks[slot.date] = { dots: [] };
      marks[slot.date].dots.push({ color: '#9C27B0', key: slot.id });
    });
    const existing = marks[selectedDate] ?? {};
    marks[selectedDate] = { ...existing, selected: true, selectedColor: '#6200EE' };
    if (today !== selectedDate) {
      const todayMark = marks[today] ?? {};
      marks[today] = { ...todayMark, marked: true, dotColor: '#FF5722' };
    }
    return marks;
  }, [tasks, freeTimeSlots, selectedDate, today]);

  const handleDayPress = useCallback((day: DateData) => {
    setSelectedDate(day.dateString);
    if (viewMode === 'month') {
      navigation.navigate('DayDetail', { date: day.dateString });
    }
  }, [viewMode, navigation]);

  const handleTaskPress = useCallback((task: Task) => {
    navigation.navigate('DayDetail', { date: task.date });
  }, [navigation]);

  const handleAddTask = useCallback(() => {
    navigation.navigate('TaskForm', { date: selectedDate });
  }, [navigation, selectedDate]);

  const prevWeek = () => setWeekStart((w) => addDays(w, -7));
  const nextWeek = () => setWeekStart((w) => addDays(w, 7));

  const currentMonthLabel = useMemo(() => {
    const d = new Date(selectedDate);
    return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
  }, [selectedDate]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{currentMonthLabel}</Text>
        <TouchableOpacity
          style={styles.todayBtn}
          onPress={() => {
            setSelectedDate(today);
            setWeekStart(startOfWeek(new Date()));
          }}
        >
          <Text style={styles.todayBtnText}>Сегодня</Text>
        </TouchableOpacity>
      </View>

      {/* View mode tabs */}
      <View style={styles.tabs}>
        {(['month', 'week', 'day'] as ViewMode[]).map((mode) => (
          <TouchableOpacity
            key={mode}
            style={[styles.tab, viewMode === mode && styles.tabActive]}
            onPress={() => setViewMode(mode)}
          >
            <Text style={[styles.tabText, viewMode === mode && styles.tabTextActive]}>
              {mode === 'month' ? 'Месяц' : mode === 'week' ? 'Неделя' : 'День'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Month view */}
      {viewMode === 'month' && (
        <Calendar
          current={selectedDate}
          onDayPress={handleDayPress}
          markingType="multi-dot"
          markedDates={markedDates}
          enableSwipeMonths
          style={styles.calendar}
          theme={{
            todayTextColor: '#FF5722',
            selectedDayBackgroundColor: '#6200EE',
            selectedDayTextColor: '#fff',
            arrowColor: '#6200EE',
            monthTextColor: '#1a1a1a',
            textMonthFontWeight: '700',
            textMonthFontSize: 16,
            textDayFontSize: 14,
            textDayHeaderFontSize: 12,
            dayTextColor: '#1a1a1a',
            textDisabledColor: '#ccc',
            calendarBackground: '#fff',
            'stylesheet.calendar.header': {
              week: {
                marginTop: 4,
                flexDirection: 'row',
                justifyContent: 'space-around',
              },
            },
          }}
        />
      )}

      {/* Week view */}
      {viewMode === 'week' && (
        <View style={styles.weekContainer}>
          <View style={styles.weekNav}>
            <TouchableOpacity onPress={prevWeek} style={styles.navBtn}>
              <Text style={styles.navBtnText}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.weekNavLabel}>
              {toDateString(weekStart)} – {toDateString(addDays(weekStart, 6))}
            </Text>
            <TouchableOpacity onPress={nextWeek} style={styles.navBtn}>
              <Text style={styles.navBtnText}>›</Text>
            </TouchableOpacity>
          </View>
          <WeekStrip
            weekStart={weekStart}
            tasks={tasks}
            selectedDate={selectedDate}
            onSelectDate={(d) => { setSelectedDate(d); setViewMode('day'); }}
          />
          <DayTimeline
            date={selectedDate}
            tasks={tasks}
            onTaskPress={handleTaskPress}
            onAddTask={handleAddTask}
          />
        </View>
      )}

      {/* Day view */}
      {viewMode === 'day' && (
        <View style={styles.dayContainer}>
          <View style={styles.weekNav}>
            <TouchableOpacity
              onPress={() => setSelectedDate(toDateString(addDays(new Date(selectedDate), -1)))}
              style={styles.navBtn}
            >
              <Text style={styles.navBtnText}>‹</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('DayDetail', { date: selectedDate })}>
              <Text style={styles.weekNavLabel}>{selectedDate}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSelectedDate(toDateString(addDays(new Date(selectedDate), 1)))}
              style={styles.navBtn}
            >
              <Text style={styles.navBtnText}>›</Text>
            </TouchableOpacity>
          </View>
          <DayTimeline
            date={selectedDate}
            tasks={tasks}
            onTaskPress={handleTaskPress}
            onAddTask={handleAddTask}
          />
        </View>
      )}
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
    paddingVertical: 10,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#1a1a1a' },
  todayBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#EDE7F6',
  },
  todayBtnText: { color: '#6200EE', fontSize: 13, fontWeight: '600' },

  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    padding: 3,
  },
  tab: { flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: 'center' },
  tabActive: { backgroundColor: '#6200EE' },
  tabText: { color: '#888', fontSize: 13, fontWeight: '500' },
  tabTextActive: { color: '#fff', fontWeight: '700' },

  calendar: {
    borderRadius: 12,
    marginHorizontal: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },

  // Week strip
  weekContainer: { flex: 1 },
  weekNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  weekNavLabel: { fontSize: 13, color: '#424242', fontWeight: '500' },
  navBtn: { padding: 8 },
  navBtnText: { fontSize: 26, color: '#6200EE', lineHeight: 28 },

  weekStrip: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  weekDay: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 12,
  },
  weekDaySelected: { backgroundColor: '#6200EE' },
  weekDayToday: { backgroundColor: '#EDE7F6' },
  weekDayName: { fontSize: 11, color: '#888', marginBottom: 4 },
  weekDayNum: { fontSize: 17, color: '#1a1a1a', fontWeight: '600' },
  weekDayTextSelected: { color: '#fff' },
  todayNum: { color: '#6200EE' },
  dotRow: { flexDirection: 'row', marginTop: 4, gap: 2 },
  dot: { width: 5, height: 5, borderRadius: 3 },

  // Day view
  dayContainer: { flex: 1 },
  timeline: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
  emptyDay: { flex: 1, alignItems: 'center', paddingTop: 60 },
  emptyDayText: { color: '#9E9E9E', fontSize: 16, marginBottom: 16 },
  addTaskBtn: {
    backgroundColor: '#6200EE',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
  },
  addTaskBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  addMoreBtn: {
    marginTop: 12,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#6200EE',
  },
  addMoreBtnText: { color: '#6200EE', fontSize: 14, fontWeight: '600' },

  taskItem: {
    flexDirection: 'row',
    borderLeftWidth: 4,
    borderRadius: 8,
    backgroundColor: '#FAFAFA',
    marginVertical: 4,
    padding: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  taskTime: { width: 44, marginRight: 10, alignItems: 'center', justifyContent: 'center' },
  taskTimeText: { fontSize: 11, color: '#757575' },
  taskInfo: { flex: 1 },
  taskTitle: { fontSize: 15, color: '#212121', fontWeight: '500' },
  taskCompleted: { textDecorationLine: 'line-through', color: '#9E9E9E' },
  taskDesc: { fontSize: 12, color: '#757575', marginTop: 2 },
  taskMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  taskTypeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  taskTypeBadgeText: { fontSize: 11, fontWeight: '600' },
  taskReward: { fontSize: 12, color: '#4CAF50', fontWeight: '600' },
  taskDone: { fontSize: 14, color: '#4CAF50' },
});
