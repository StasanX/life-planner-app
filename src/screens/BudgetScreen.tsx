// BudgetScreen — budget management UI
// Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6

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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBudgetStore } from '../stores/budgetStore';
import { BudgetError } from '../services/BudgetValidation';
import type { BudgetEntry, Need } from '../models';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateId(): string {
  return `budget-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const NEED_COLORS = ['#6200EE', '#03DAC6', '#FF6D00', '#E91E63', '#4CAF50', '#2196F3', '#FF9800'];

function pickColor(index: number): string {
  return NEED_COLORS[index % NEED_COLORS.length]!;
}

// ─── BalanceSummary ───────────────────────────────────────────────────────────

interface BalanceSummaryProps {
  total: number;
  allocated: number;
  available: number;
}

function BalanceSummary({ total, allocated, available }: BalanceSummaryProps) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryTitle}>Баланс</Text>
      <Text style={styles.summaryTotal}>{total.toFixed(2)} ₽</Text>
      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Распределено</Text>
          <Text style={[styles.summaryValue, { color: '#E91E63' }]}>{allocated.toFixed(2)} ₽</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Свободно</Text>
          <Text style={[styles.summaryValue, { color: '#4CAF50' }]}>{available.toFixed(2)} ₽</Text>
        </View>
      </View>
    </View>
  );
}

// ─── NeedCard ─────────────────────────────────────────────────────────────────

interface NeedCardProps {
  need: Need;
  available: number;
  onAllocate: (need: Need) => void;
  onSpend: (need: Need) => void;
  onDelete: (need: Need) => void;
}

function NeedCard({ need, available, onAllocate, onSpend, onDelete }: NeedCardProps) {
  const progress = need.allocated > 0 ? Math.min(need.spent / need.allocated, 1) : 0;

  return (
    <View style={styles.needCard}>
      <View style={styles.needHeader}>
        <View style={[styles.needDot, { backgroundColor: need.color }]} />
        <Text style={styles.needName}>{need.name}</Text>
        <TouchableOpacity onPress={() => onDelete(need)} style={styles.deleteBtn}>
          <Text style={styles.deleteBtnText}>✕</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.needAmounts}>
        <Text style={styles.needAllocated}>{need.allocated.toFixed(2)} ₽</Text>
        <Text style={styles.needSpent}>потрачено: {need.spent.toFixed(2)} ₽</Text>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${progress * 100}%` as any, backgroundColor: need.color },
          ]}
        />
      </View>

      <View style={styles.needBtns}>
        {available > 0 && (
          <TouchableOpacity style={styles.allocateBtn} onPress={() => onAllocate(need)}>
            <Text style={styles.allocateBtnText}>+ Пополнить</Text>
          </TouchableOpacity>
        )}
        {need.allocated > 0 && (
          <TouchableOpacity style={[styles.allocateBtn, styles.spendBtn]} onPress={() => onSpend(need)}>
            <Text style={[styles.allocateBtnText, styles.spendBtnText]}>− Потратить</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ─── AddFundsModal ────────────────────────────────────────────────────────────

interface AddFundsModalProps {
  visible: boolean;
  onSave: (amount: number, description: string) => void;
  onCancel: () => void;
}

function AddFundsModal({ visible, onSave, onCancel }: AddFundsModalProps) {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  function reset() {
    setAmount('');
    setDescription('');
  }

  function handleSave() {
    const parsed = parseFloat(amount.replace(',', '.'));
    if (isNaN(parsed) || parsed <= 0) {
      Alert.alert('Ошибка', 'Введите корректную сумму больше нуля');
      return;
    }
    onSave(parsed, description.trim() || 'Пополнение');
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
          <Text style={styles.modalTitle}>Добавить средства</Text>

          <Text style={styles.fieldLabel}>Сумма (₽)</Text>
          <TextInput
            style={styles.input}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />

          <Text style={styles.fieldLabel}>Описание</Text>
          <TextInput
            style={styles.input}
            value={description}
            onChangeText={setDescription}
            placeholder="Зарплата, подработка..."
          />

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

// ─── CreateNeedModal ──────────────────────────────────────────────────────────

interface CreateNeedModalProps {
  visible: boolean;
  needCount: number;
  onSave: (name: string, color: string) => void;
  onCancel: () => void;
}

function CreateNeedModal({ visible, needCount, onSave, onCancel }: CreateNeedModalProps) {
  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState(pickColor(needCount));

  useEffect(() => {
    setSelectedColor(pickColor(needCount));
  }, [needCount, visible]);

  function reset() {
    setName('');
  }

  function handleSave() {
    if (!name.trim()) {
      Alert.alert('Ошибка', 'Введите название нужды');
      return;
    }
    onSave(name.trim(), selectedColor);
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
          <Text style={styles.modalTitle}>Новая нужда</Text>

          <Text style={styles.fieldLabel}>Название</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Еда, транспорт, развлечения..."
          />

          <Text style={styles.fieldLabel}>Цвет</Text>
          <View style={styles.colorRow}>
            {NEED_COLORS.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.colorDot,
                  { backgroundColor: c },
                  selectedColor === c && styles.colorDotSelected,
                ]}
                onPress={() => setSelectedColor(c)}
              />
            ))}
          </View>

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

// ─── AllocateModal ────────────────────────────────────────────────────────────

interface AllocateModalProps {
  visible: boolean;
  need: Need | null;
  available: number;
  onSave: (needId: string, amount: number) => void;
  onCancel: () => void;
  title?: string;
}

function AllocateModal({ visible, need, available, onSave, onCancel, title }: AllocateModalProps) {
  const [amount, setAmount] = useState('');

  function reset() {
    setAmount('');
  }

  function handleSave() {
    if (!need) return;
    const parsed = parseFloat(amount.replace(',', '.'));
    if (isNaN(parsed) || parsed <= 0) {
      Alert.alert('Ошибка', 'Введите корректную сумму больше нуля');
      return;
    }
    if (parsed > available) {
      Alert.alert('Ошибка', `Недостаточно средств. Доступно: ${available.toFixed(2)} ₽`);
      return;
    }
    onSave(need.id, parsed);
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
          <Text style={styles.modalTitle}>{title ? `${title} «${need?.name}»` : `Пополнить «${need?.name}»`}</Text>
          <Text style={styles.availableHint}>Доступно: {available.toFixed(2)} ₽</Text>

          <Text style={styles.fieldLabel}>Сумма (₽)</Text>
          <TextInput
            style={styles.input}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />

          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.btnSecondary} onPress={handleCancel}>
              <Text style={styles.btnSecondaryText}>Отмена</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnPrimary} onPress={handleSave}>
              <Text style={styles.btnPrimaryText}>Выделить</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ─── HistoryItem ──────────────────────────────────────────────────────────────

function HistoryItem({ entry }: { entry: BudgetEntry }) {
  const date = new Date(entry.createdAt);
  const dateStr = `${date.getDate().toString().padStart(2, '0')}.${(date.getMonth() + 1)
    .toString()
    .padStart(2, '0')}.${date.getFullYear()}`;

  return (
    <View style={styles.historyItem}>
      <View style={styles.historyLeft}>
        <Text style={styles.historyDesc}>{entry.description}</Text>
        <Text style={styles.historyDate}>{dateStr}</Text>
      </View>
      <Text style={styles.historyAmount}>+{entry.amount.toFixed(2)} ₽</Text>
    </View>
  );
}

// ─── BudgetScreen ─────────────────────────────────────────────────────────────

type Tab = 'needs' | 'history';

export default function BudgetScreen() {
  const { entries, needs, isLoaded, loadFromDb, addFunds, editFunds, createNeed, allocateToNeed, spendFromNeed, removeNeed } =
    useBudgetStore();
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<Tab>('needs');
  const [addFundsVisible, setAddFundsVisible] = useState(false);
  const [editFundsTarget, setEditFundsTarget] = useState<BudgetEntry | null>(null);
  const [createNeedVisible, setCreateNeedVisible] = useState(false);
  const [allocateTarget, setAllocateTarget] = useState<Need | null>(null);
  const [spendTarget, setSpendTarget] = useState<Need | null>(null);

  useEffect(() => {
    if (!isLoaded) {
      loadFromDb();
    }
  }, [isLoaded]);

  // Derived values
  const total = entries.reduce((s, e) => s + e.amount, 0);
  const allocated = needs.reduce((s, n) => s + n.allocated, 0);
  const available = total - allocated;

  // ── Handlers ────────────────────────────────────────────────────────────────

  async function handleAddFunds(amount: number, description: string) {
    setAddFundsVisible(false);
    const entry: BudgetEntry = {
      id: generateId(),
      amount,
      description,
      createdAt: new Date().toISOString(),
    };
    await addFunds(entry);
  }

  async function handleCreateNeed(name: string, color: string) {
    setCreateNeedVisible(false);
    const need: Need = {
      id: generateId(),
      name,
      allocated: 0,
      spent: 0,
      color,
    };
    await createNeed(need);
  }

  async function handleAllocate(needId: string, amount: number) {
    setAllocateTarget(null);
    try {
      await allocateToNeed(needId, amount);
    } catch (err) {
      if (err instanceof BudgetError) {
        Alert.alert('Ошибка', err.message);
      }
    }
  }

  async function handleSpend(needId: string, amount: number) {
    setSpendTarget(null);
    await spendFromNeed(needId, amount);
  }

  async function handleEditFunds(entryId: string, newAmount: number) {
    setEditFundsTarget(null);
    await editFunds(entryId, newAmount);
  }

  function handleDeleteNeed(need: Need) {
    Alert.alert('Удалить нужду', `Удалить «${need.name}»?`, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: () => removeNeed(need.id),
      },
    ]);
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  const sortedEntries = [...entries].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <BalanceSummary total={total} allocated={allocated} available={available} />

      {/* Action buttons */}
      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.actionButton} onPress={() => setAddFundsVisible(true)}>
          <Text style={styles.actionButtonText}>+ Добавить средства</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.actionButtonSecondary]}
          onPress={() => setCreateNeedVisible(true)}
        >
          <Text style={[styles.actionButtonText, styles.actionButtonSecondaryText]}>
            + Нужда
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'needs' && styles.tabActive]}
          onPress={() => setActiveTab('needs')}
        >
          <Text style={[styles.tabText, activeTab === 'needs' && styles.tabTextActive]}>
            Нужды
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && styles.tabActive]}
          onPress={() => setActiveTab('history')}
        >
          <Text style={[styles.tabText, activeTab === 'history' && styles.tabTextActive]}>
            История
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {activeTab === 'needs' ? (
        <FlatList
          data={needs}
          keyExtractor={(n) => n.id}
          renderItem={({ item }) => (
            <NeedCard
              need={item}
              available={available}
              onAllocate={(n) => setAllocateTarget(n)}
              onSpend={(n) => setSpendTarget(n)}
              onDelete={handleDeleteNeed}
            />
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>
              Нет нужд. Нажмите «+ Нужда» чтобы создать категорию расходов.
            </Text>
          }
          contentContainerStyle={styles.listContent}
        />
      ) : (
        <FlatList
          data={sortedEntries}
          keyExtractor={(e) => e.id}
          renderItem={({ item }) => <HistoryItem entry={item} />}
          ListEmptyComponent={
            <Text style={styles.empty}>История пуста. Добавьте средства.</Text>
          }
          contentContainerStyle={styles.listContent}
        />
      )}

      {/* Modals */}
      <AddFundsModal
        visible={addFundsVisible}
        onSave={handleAddFunds}
        onCancel={() => setAddFundsVisible(false)}
      />
      <CreateNeedModal
        visible={createNeedVisible}
        needCount={needs.length}
        onSave={handleCreateNeed}
        onCancel={() => setCreateNeedVisible(false)}
      />
      <AllocateModal
        visible={allocateTarget !== null}
        need={allocateTarget}
        available={available}
        onSave={handleAllocate}
        onCancel={() => setAllocateTarget(null)}
      />
      <AllocateModal
        visible={spendTarget !== null}
        need={spendTarget}
        available={spendTarget?.allocated ?? 0}
        onSave={handleSpend}
        onCancel={() => setSpendTarget(null)}
        title="Потратить из"
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  listContent: { padding: 16, paddingBottom: 32 },
  empty: { textAlign: 'center', color: '#888', marginTop: 40, paddingHorizontal: 24 },

  // Summary card
  summaryCard: {
    backgroundColor: '#6200EE',
    margin: 16,
    borderRadius: 16,
    padding: 20,
  },
  summaryTitle: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginBottom: 4 },
  summaryTotal: { color: '#fff', fontSize: 36, fontWeight: 'bold', marginBottom: 16 },
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryDivider: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.3)' },
  summaryLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12 },
  summaryValue: { fontSize: 16, fontWeight: '600', marginTop: 2 },

  // Action row
  actionRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 8,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#6200EE',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  actionButtonText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  actionButtonSecondary: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#6200EE' },
  actionButtonSecondaryText: { color: '#6200EE' },

  // Tabs
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#e8e8e8',
    borderRadius: 10,
    padding: 3,
  },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  tabActive: { backgroundColor: '#fff' },
  tabText: { fontSize: 14, color: '#888' },
  tabTextActive: { color: '#6200EE', fontWeight: '600' },

  // Need card
  needCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  needHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  needDot: { width: 12, height: 12, borderRadius: 6, marginRight: 8 },
  needName: { flex: 1, fontSize: 16, fontWeight: '600', color: '#1a1a1a' },
  deleteBtn: { padding: 4 },
  deleteBtnText: { color: '#aaa', fontSize: 14 },
  needAmounts: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  needAllocated: { fontSize: 18, fontWeight: 'bold', color: '#1a1a1a' },
  needSpent: { fontSize: 13, color: '#888', alignSelf: 'flex-end' },
  progressTrack: {
    height: 6,
    backgroundColor: '#f0f0f0',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: { height: 6, borderRadius: 3 },
  allocateBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#f3eaff',
  },
  allocateBtnText: { color: '#6200EE', fontSize: 13, fontWeight: '600' },
  needBtns: { flexDirection: 'row', gap: 8 },
  spendBtn: { backgroundColor: '#fff3e0' },
  spendBtnText: { color: '#E65100' },

  // History
  historyItem: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  historyLeft: { flex: 1 },
  historyDesc: { fontSize: 15, color: '#1a1a1a' },
  historyDate: { fontSize: 12, color: '#888', marginTop: 2 },
  historyAmount: { fontSize: 16, fontWeight: 'bold', color: '#4CAF50' },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 24 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
  availableHint: { fontSize: 13, color: '#4CAF50', marginBottom: 12 },
  fieldLabel: { fontSize: 13, color: '#555', marginBottom: 4, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
    fontSize: 16,
  },
  colorRow: { flexDirection: 'row', gap: 10, marginTop: 6, flexWrap: 'wrap' },
  colorDot: { width: 32, height: 32, borderRadius: 16 },
  colorDotSelected: { borderWidth: 3, borderColor: '#1a1a1a' },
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
