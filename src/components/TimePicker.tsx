// TimePicker — нативный выбор времени через системный диалог Android
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';

interface TimePickerProps {
  label: string;
  value: string; // "HH:MM" or ""
  onChange: (time: string) => void;
  error?: string;
  placeholder?: string;
}

function parseTime(t: string): Date {
  const now = new Date();
  if (!t || !/^\d{2}:\d{2}$/.test(t)) return now;
  const [h, m] = t.split(':').map(Number);
  now.setHours(h, m, 0, 0);
  return now;
}

function formatTime(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export default function TimePicker({ label, value, onChange, error, placeholder }: TimePickerProps) {
  const [show, setShow] = useState(false);

  const handleChange = (_: DateTimePickerEvent, selected?: Date) => {
    setShow(Platform.OS === 'ios');
    if (selected) {
      onChange(formatTime(selected));
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        style={[styles.button, error ? styles.buttonError : null]}
        onPress={() => setShow(true)}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <Text style={[styles.buttonText, !value && styles.placeholder]}>
          {value || placeholder || 'Выбрать время'}
        </Text>
        <Text style={styles.icon}>🕐</Text>
      </TouchableOpacity>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {show && (
        <DateTimePicker
          value={parseTime(value)}
          mode="time"
          is24Hour
          display="clock"
          onChange={handleChange}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#616161',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#FAFAFA',
  },
  buttonError: { borderColor: '#F44336' },
  buttonText: { fontSize: 16, color: '#212121' },
  placeholder: { color: '#9E9E9E' },
  icon: { fontSize: 18 },
  errorText: { fontSize: 12, color: '#F44336', marginTop: 4 },
});
