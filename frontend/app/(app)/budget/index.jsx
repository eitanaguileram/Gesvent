import { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { getBudget, deleteEntry } from '../../../services/budget.service';
import { getEvents } from '../../../services/events.service';
import { Colors } from '../../../constants/colors';

const TYPE_COLOR   = { income: Colors.success, expense: Colors.danger };
const TYPE_LABEL   = { income: 'Ingreso', expense: 'Egreso' };
const STATUS_COLOR = { pending: Colors.warning, paid: Colors.success, cancelled: '#9CA3AF' };
const STATUS_LABEL = { pending: 'Pendiente', paid: 'Pagado', cancelled: 'Cancelado' };

function SummaryCard({ summary }) {
  if (!summary) return null;
  const balance = Number(summary.balance);
  return (
    <View style={s.summaryCard}>
      <View style={s.summaryRow}>
        <SummaryCol label="Ingresos"   value={summary.total_income}   color={Colors.success} />
        <SummaryCol label="Egresos"    value={summary.total_expense}  color={Colors.danger} />
        <SummaryCol label="Pendientes" value={summary.pending_payments} color={Colors.warning} />
      </View>
      <View style={[s.balanceRow, { borderTopColor: Colors.border }]}>
        <Text style={s.balanceLabel}>Balance</Text>
        <Text style={[s.balanceValue, { color: balance >= 0 ? Colors.success : Colors.danger }]}>
          {balance >= 0 ? '+' : ''}${Number(balance).toFixed(2)}
        </Text>
      </View>
    </View>
  );
}

function SummaryCol({ label, value, color }) {
  return (
    <View style={s.summaryCol}>
      <Text style={[s.summaryValue, { color }]}>${Number(value || 0).toFixed(2)}</Text>
      <Text style={s.summaryLabel}>{label}</Text>
    </View>
  );
}

export default function BudgetScreen() {
  const navigation = useNavigation();
  const [entries,  setEntries]  = useState([]);
  const [summary,  setSummary]  = useState(null);
  const [events,   setEvents]   = useState([]);
  const [eventId,  setEventId]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState('all');

  useEffect(() => {
    navigation.setOptions({
      title: 'Presupuesto',
      headerRight: () => (
        <TouchableOpacity style={{ marginRight: 4 }} onPress={() => router.push('/(app)/budget/form')}>
          <Text style={{ color: Colors.accent, fontWeight: '700', fontSize: 15 }}>+ Nueva</Text>
        </TouchableOpacity>
      ),
    });
    getEvents().then(setEvents).catch(() => {});
  }, [navigation]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (eventId) params.event_id = eventId;
      const data = await getBudget(params);
      setEntries(data.entries);
      setSummary(data.summary);
    } catch (err) { Alert.alert('Error', err.message); }
    finally { setLoading(false); }
  }, [eventId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function handleDelete(id) {
    Alert.alert('Eliminar', '¿Eliminar este registro?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => {
        try { await deleteEntry(id); setEntries(p => p.filter(e => e.id !== id)); }
        catch (err) { Alert.alert('Error', err.message); }
      }},
    ]);
  }

  const displayed = filter === 'all' ? entries : entries.filter(e => e.type === filter);

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      {/* Filtro por evento */}
      <View style={s.eventFilter}>
        <TouchableOpacity style={[s.evBtn, !eventId && s.evBtnA]} onPress={() => setEventId(null)}>
          <Text style={[s.evBtnT, !eventId && s.evBtnTA]}>Todos</Text>
        </TouchableOpacity>
        {events.map(ev => (
          <TouchableOpacity key={ev.id} style={[s.evBtn, eventId === ev.id && s.evBtnA]} onPress={() => setEventId(ev.id)}>
            <Text style={[s.evBtnT, eventId === ev.id && s.evBtnTA]} numberOfLines={1}>{ev.title}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <SummaryCard summary={summary} />

      {/* Filtro tipo */}
      <View style={s.filterRow}>
        {['all','income','expense'].map(f => (
          <TouchableOpacity key={f} style={[s.filterBtn, filter === f && s.filterBtnA]} onPress={() => setFilter(f)}>
            <Text style={[s.filterTxt, filter === f && s.filterTxtA]}>{f === 'all' ? 'Todos' : TYPE_LABEL[f]}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        contentContainerStyle={s.content}
        data={displayed}
        keyExtractor={e => String(e.id)}
        renderItem={({ item: e }) => (
          <View style={[s.card, { borderLeftColor: TYPE_COLOR[e.type], borderLeftWidth: 4 }]}>
            <View style={s.cardRow}>
              <Text style={s.cardDesc} numberOfLines={1}>{e.description}</Text>
              <Text style={[s.cardAmount, { color: TYPE_COLOR[e.type] }]}>
                {e.type === 'income' ? '+' : '-'}${Number(e.amount).toFixed(2)}
              </Text>
            </View>
            {e.category ? <Text style={s.cardSub}>📁 {e.category}</Text> : null}
            <View style={s.cardFooter}>
              <View style={[s.statusBadge, { backgroundColor: STATUS_COLOR[e.status] }]}>
                <Text style={s.badgeTxt}>{STATUS_LABEL[e.status]}</Text>
              </View>
              <View style={s.cardActions}>
                <TouchableOpacity style={s.editBtn} onPress={() => router.push({ pathname: '/(app)/budget/form', params: { id: e.id } })}>
                  <Text style={s.editTxt}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.delBtn} onPress={() => handleDelete(e.id)}>
                  <Text style={s.delTxt}>✕</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={{ fontSize: 48 }}>💰</Text>
            <Text style={s.emptyTxt}>No hay registros de presupuesto</Text>
            <TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/(app)/budget/form')}>
              <Text style={{ color: '#FFF', fontWeight: '700' }}>Agregar registro</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  content:      { padding: 16, gap: 10, paddingBottom: 32 },
  center:       { flex: 1, justifyContent: 'center', alignItems: 'center' },
  eventFilter:  { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 10, gap: 8, flexWrap: 'wrap' },
  evBtn:        { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  evBtnA:       { backgroundColor: Colors.primary, borderColor: Colors.primary },
  evBtnT:       { fontSize: 12, color: Colors.textSecondary },
  evBtnTA:      { color: '#FFF', fontWeight: '700' },
  summaryCard:  { margin: 12, backgroundColor: Colors.surface, borderRadius: 12, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 5, elevation: 3 },
  summaryRow:   { flexDirection: 'row', justifyContent: 'space-around' },
  summaryCol:   { alignItems: 'center' },
  summaryValue: { fontSize: 18, fontWeight: '800' },
  summaryLabel: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  balanceRow:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTopWidth: 1 },
  balanceLabel: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  balanceValue: { fontSize: 20, fontWeight: '800' },
  filterRow:    { flexDirection: 'row', paddingHorizontal: 12, paddingBottom: 8, gap: 8 },
  filterBtn:    { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  filterBtnA:   { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterTxt:    { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  filterTxtA:   { color: '#FFF' },
  card:         { backgroundColor: Colors.surface, borderRadius: 12, padding: 14, gap: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 5, elevation: 3 },
  cardRow:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardDesc:     { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, flex: 1, marginRight: 8 },
  cardAmount:   { fontSize: 16, fontWeight: '800' },
  cardSub:      { fontSize: 12, color: Colors.textSecondary },
  cardFooter:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  statusBadge:  { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  badgeTxt:     { fontSize: 11, fontWeight: '700', color: '#FFF' },
  cardActions:  { flexDirection: 'row', gap: 6 },
  editBtn:      { backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 5 },
  editTxt:      { color: '#FFF', fontSize: 12, fontWeight: '600' },
  delBtn:       { backgroundColor: '#FEE2E2', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  delTxt:       { color: Colors.danger, fontSize: 13, fontWeight: '700' },
  empty:        { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyTxt:     { fontSize: 16, color: Colors.textSecondary },
  emptyBtn:     { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
});
