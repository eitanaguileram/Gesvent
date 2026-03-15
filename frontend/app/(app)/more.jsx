import { useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { router, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../store/AuthContext';
import { Colors } from '../../constants/colors';
import TabBar from '../../components/TabBar';

const MODULES = [
  { key: 'tasks',     label: 'Tareas',          ionIcon: 'checkmark-circle-outline', route: '/(app)/tasks',         color: '#27AE60' },
  { key: 'inventory', label: 'Inventario',       ionIcon: 'cube-outline',             route: '/(app)/inventory',     color: '#16A085' },
  { key: 'budget',    label: 'Presupuesto',      ionIcon: 'wallet-outline',           route: '/(app)/budget',        color: '#C0392B' },
  { key: 'operative', label: 'Modo Operativo',   ionIcon: 'warning-outline',          route: '/(app)/operative',     color: '#E67E22' },
  { key: 'notifs',    label: 'Notificaciones',   ionIcon: 'notifications-outline',    route: '/(app)/notifications', color: '#2E86AB' },
];

export default function MoreScreen() {
  const { user } = useAuth();
  const navigation = useNavigation();

  useEffect(() => {
    navigation.setOptions({ title: 'Más opciones' });
  }, []);

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>

        <Text style={styles.sectionTitle}>Módulos</Text>
        {MODULES.map(mod => (
          <TouchableOpacity
            key={mod.key}
            style={styles.row}
            onPress={() => router.push(mod.route)}
            activeOpacity={0.8}
          >
            <View style={[styles.iconBox, { backgroundColor: mod.color + '22' }]}>
              <Ionicons name={mod.ionIcon} size={22} color={mod.color} />
            </View>
            <Text style={styles.label}>{mod.label}</Text>
            <Ionicons name="chevron-forward" size={18} color={Colors.muted} />
          </TouchableOpacity>
        ))}

        {user?.role === 'admin' && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Administración</Text>
            <TouchableOpacity
              style={styles.row}
              onPress={() => router.push('/(app)/admin/users')}
              activeOpacity={0.8}
            >
              <View style={[styles.iconBox, { backgroundColor: Colors.danger + '22' }]}>
                <Ionicons name="shield-checkmark-outline" size={22} color={Colors.danger} />
              </View>
              <Text style={styles.label}>Gestión de Usuarios</Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.muted} />
            </TouchableOpacity>
          </>
        )}

        <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Cuenta</Text>
        <TouchableOpacity
          style={styles.row}
          onPress={() => router.push('/(app)/account')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconBox, { backgroundColor: Colors.primary + '22' }]}>
            <Ionicons name="person-outline" size={22} color={Colors.primary} />
          </View>
          <Text style={styles.label}>Mi cuenta</Text>
          <Ionicons name="chevron-forward" size={18} color={Colors.muted} />
        </TouchableOpacity>

      </ScrollView>
      <TabBar active="more" />
    </View>
  );
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, paddingBottom: 16 },
  sectionTitle: {
    fontSize: 12, fontFamily: 'PlusJakartaSans_700Bold', color: Colors.textSecondary,
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8, marginLeft: 4,
  },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: Colors.surface, borderRadius: 12,
    padding: 14, marginBottom: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  iconBox: { width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  label:   { flex: 1, fontSize: 15, fontFamily: 'PlusJakartaSans_600SemiBold', color: Colors.textPrimary },
});
