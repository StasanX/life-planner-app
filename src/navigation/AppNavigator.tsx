// AppNavigator — Bottom Tab + Stack navigators
// Requirements: 2.1

import React from 'react';
import { Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import CalendarScreen from '../screens/CalendarScreen';
import DayDetailScreen from '../screens/DayDetailScreen';
import TaskFormScreen from '../screens/TaskFormScreen';
import TasksScreen from '../screens/TasksScreen';
import BudgetScreen from '../screens/BudgetScreen';
import StatsScreen from '../screens/StatsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import AlarmsScreen from '../screens/AlarmsScreen';
import RewardsScreen from '../screens/RewardsScreen';
import HabitsScreen from '../screens/HabitsScreen';

import type { Task } from '../models';

// ─── Stack param lists ────────────────────────────────────────────────────────

export type CalendarStackParamList = {
  Calendar: undefined;
  DayDetail: { date: string };
  TaskForm: { date?: string; task?: Task };
};

export type TasksStackParamList = {
  Tasks: undefined;
};

export type BudgetStackParamList = {
  Budget: undefined;
};

export type StatsStackParamList = {
  Stats: undefined;
  Rewards: undefined;
  Habits: undefined;
};

export type SettingsStackParamList = {
  Settings: undefined;
  Alarms: undefined;
};

export type RootTabParamList = {
  CalendarTab: undefined;
  TasksTab: undefined;
  BudgetTab: undefined;
  StatsTab: undefined;
  SettingsTab: undefined;
};

// ─── Tab icon helper ──────────────────────────────────────────────────────────

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return (
    <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>
  );
}

// ─── Stack navigators ─────────────────────────────────────────────────────────

const CalendarStack = createStackNavigator<CalendarStackParamList>();
function CalendarStackNavigator() {
  return (
    <CalendarStack.Navigator screenOptions={{ headerShown: false }}>
      <CalendarStack.Screen name="Calendar" component={CalendarScreen} />
      <CalendarStack.Screen name="DayDetail" component={DayDetailScreen} />
      <CalendarStack.Screen name="TaskForm" component={TaskFormScreen} />
    </CalendarStack.Navigator>
  );
}

const TasksStack = createStackNavigator<TasksStackParamList>();
function TasksStackNavigator() {
  return (
    <TasksStack.Navigator screenOptions={{ headerShown: false }}>
      <TasksStack.Screen name="Tasks" component={TasksScreen} />
    </TasksStack.Navigator>
  );
}

const BudgetStack = createStackNavigator<BudgetStackParamList>();
function BudgetStackNavigator() {
  return (
    <BudgetStack.Navigator screenOptions={{ headerShown: false }}>
      <BudgetStack.Screen name="Budget" component={BudgetScreen} />
    </BudgetStack.Navigator>
  );
}

const StatsStack = createStackNavigator<StatsStackParamList>();
function StatsStackNavigator() {
  return (
    <StatsStack.Navigator screenOptions={{ headerShown: false }}>
      <StatsStack.Screen name="Stats" component={StatsScreen} />
      <StatsStack.Screen name="Rewards" component={RewardsScreen} />
      <StatsStack.Screen name="Habits" component={HabitsScreen} />
    </StatsStack.Navigator>
  );
}

const SettingsStack = createStackNavigator<SettingsStackParamList>();
function SettingsStackNavigator() {
  return (
    <SettingsStack.Navigator screenOptions={{ headerShown: false }}>
      <SettingsStack.Screen name="Settings" component={SettingsScreen} />
      <SettingsStack.Screen name="Alarms" component={AlarmsScreen} />
    </SettingsStack.Navigator>
  );
}

// ─── Bottom Tab Navigator ─────────────────────────────────────────────────────

const Tab = createBottomTabNavigator<RootTabParamList>();

export default function AppNavigator() {
  const insets = useSafeAreaInsets();

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            paddingBottom: insets.bottom > 0 ? insets.bottom : 8,
            height: 56 + (insets.bottom > 0 ? insets.bottom : 8),
          },
          tabBarActiveTintColor: '#6200EE',
          tabBarInactiveTintColor: '#888',
          tabBarLabelStyle: { fontSize: 11, marginBottom: 2 },
        }}
      >
        <Tab.Screen
          name="CalendarTab"
          component={CalendarStackNavigator}
          options={{
            title: 'Календарь',
            tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon emoji="📅" focused={focused} />,
          }}
        />
        <Tab.Screen
          name="TasksTab"
          component={TasksStackNavigator}
          options={{
            title: 'Задачи',
            tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon emoji="✅" focused={focused} />,
          }}
        />
        <Tab.Screen
          name="BudgetTab"
          component={BudgetStackNavigator}
          options={{
            title: 'Бюджет',
            tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon emoji="💰" focused={focused} />,
          }}
        />
        <Tab.Screen
          name="StatsTab"
          component={StatsStackNavigator}
          options={{
            title: 'Статистика',
            tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon emoji="📊" focused={focused} />,
          }}
        />
        <Tab.Screen
          name="SettingsTab"
          component={SettingsStackNavigator}
          options={{
            title: 'Настройки',
            tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon emoji="⚙️" focused={focused} />,
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
