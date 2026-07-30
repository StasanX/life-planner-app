// RewardsScreen — reward balance, streak, record, and transaction history
// Requirements: 5.4, 5.5, 5.6

import React, { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
} from 'react-native';
import { useRewardStore } from '../stores/rewardStore';
import type { RewardTransaction } from '../models';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1)
    .toString()
    .padStart(2, '0')}.${d.getFullYear()} ${d.getHours().toString().padStart(2, '0')}:${d
    .getMinutes()
    .toString()
    .padStart(2, '0')}`;
}

function txTypeLabel(type: RewardTransaction['type']): string {
  switch (type) {
    case 'task': return 'Задача';
    case 'daily_bonus': return 'Ежедневный бонус';
    case 'streak_bonus': return 'Бонус серии';
    default: return 'Награда';
  }
}

function txTypeColor(type: RewardTransaction['type']): string {
  switch (type) {
    case 'daily_bonus': return '#FF9800';
    case 'streak_bonus': return '#E91E63';
    default: return '#4CAF50';
  }
}

// ─── BalanceCard ──────────────────────────────────────────────────────────────

interface BalanceCardProps {
  balance: number;
  streak: number;
  bestStreak: number;
}

function BalanceCard({ balance, streak, bestStreak }: BalanceCardProps) {
  return (
    <View style={styles.balanceCard}>
      <Text style={styles.balanceLabel}>Баланс наград</Text>
      <Text style={styles.balanceAmount}>{balance.toFixed(0)} ₽</Text>
      <View style={styles.streakRow}>
        <View style={styles.streakItem}>
          <Text style={styles.streakEmoji}>🔥</Text>
          <Text style={styles.streakValue}>{streak}</Text>
          <Text style={styles.streakLabel}>Серия</Text>
        </View>
        <View style={styles.streakDivider} />
        <View style={styles.streakItem}>
          <Text style={styles.streakEmoji}>🏆</Text>
          <Text style={styles.streakValue}>{bestStreak}</Text>
          <Text style={styles.streakLabel}>Рекорд</Text>
        </View>
      </View>
    </View>
  );
}

// ─── TransactionItem ──────────────────────────────────────────────────────────

function TransactionItem({ tx }: { tx: RewardTransaction }) {
  return (
    <View style={styles.txItem}>
      <View style={styles.txLeft}>
        <Text style={styles.txTitle}>{tx.taskTitle}</Text>
        <View style={styles.txMeta}>
          <View style={[styles.txBadge, { backgroundColor: txTypeColor(tx.type) + '22' }]}>
            <Text style={[styles.txBadgeText, { color: txTypeColor(tx.type) }]}>
              {txTypeLabel(tx.type)}
            </Text>
          </View>
          <Text style={styles.txDate}>{formatDate(tx.createdAt)}</Text>
        </View>
      </View>
      <Text style={[styles.txAmount, { color: txTypeColor(tx.type) }]}>
        +{tx.amount.toFixed(0)} ₽
      </Text>
    </View>
  );
}

// ─── RewardsScreen ────────────────────────────────────────────────────────────

export default function RewardsScreen() {
  const { transactions, balance, streak, bestStreak, isLoaded, loadFromDb } = useRewardStore();

  useEffect(() => {
    if (!isLoaded) {
      loadFromDb();
    }
  }, [isLoaded]);

  const sorted = [...transactions].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return (
    <View style={styles.container}>
      <BalanceCard balance={balance} streak={streak} bestStreak={bestStreak} />

      <Text style={styles.sectionTitle}>История начислений</Text>

      <FlatList
        data={sorted}
        keyExtractor={(tx) => tx.id}
        renderItem={({ item }) => <TransactionItem tx={item} />}
        ListEmptyComponent={
          <Text style={styles.empty}>
            Нет начислений. Выполняйте задачи, чтобы получать награды!
          </Text>
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  listContent: { padding: 16, paddingBottom: 32 },

  // Balance card
  balanceCard: {
    backgroundColor: '#6200EE',
    margin: 16,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  balanceLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginBottom: 4 },
  balanceAmount: { color: '#fff', fontSize: 40, fontWeight: 'bold', marginBottom: 16 },
  streakRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  streakItem: { flex: 1, alignItems: 'center' },
  streakDivider: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.3)' },
  streakEmoji: { fontSize: 22 },
  streakValue: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  streakLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12 },

  // Section title
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    paddingHorizontal: 16,
    marginBottom: 4,
  },

  // Transaction item
  txItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  txLeft: { flex: 1 },
  txTitle: { fontSize: 15, fontWeight: '500', color: '#1a1a1a', marginBottom: 4 },
  txMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  txBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  txBadgeText: { fontSize: 11, fontWeight: '600' },
  txDate: { fontSize: 11, color: '#aaa' },
  txAmount: { fontSize: 17, fontWeight: 'bold', marginLeft: 8 },

  empty: { textAlign: 'center', color: '#888', marginTop: 40, paddingHorizontal: 24 },
});
