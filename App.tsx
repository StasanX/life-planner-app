import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initDatabase } from './src/services/DatabaseService';
import { requestPermissions } from './src/services/NotificationService';
import { ThemeProvider } from './src/contexts/ThemeContext';
import { useTaskStore } from './src/stores/taskStore';
import { useBudgetStore } from './src/stores/budgetStore';
import { useRewardStore } from './src/stores/rewardStore';
import { useHabitStore } from './src/stores/habitStore';
import { useSettingsStore } from './src/stores/settingsStore';
import { useAlarmStore } from './src/stores/alarmStore';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  const [ready, setReady] = useState(false);

  const loadTasks = useTaskStore((s) => s.loadFromDb);
  const loadBudget = useBudgetStore((s) => s.loadFromDb);
  const loadRewards = useRewardStore((s) => s.loadFromDb);
  const loadHabits = useHabitStore((s) => s.loadFromDb);
  const loadSettings = useSettingsStore((s) => s.loadFromDb);
  const loadAlarms = useAlarmStore((s) => s.loadFromDb);

  useEffect(() => {
    (async () => {
      await initDatabase();
      await Promise.all([
        loadTasks(),
        loadBudget(),
        loadRewards(),
        loadHabits(),
        loadSettings(),
        loadAlarms(),
      ]);
      // Request notification permissions on first launch
      await requestPermissions();
      setReady(true);
    })();
  }, []);

  if (!ready) {
    return (
      <SafeAreaProvider>
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#6200EE" />
          <StatusBar style="auto" />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppNavigator />
        <StatusBar style="auto" />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
});
