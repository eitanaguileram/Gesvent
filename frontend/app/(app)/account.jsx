import { useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert,
} from 'react-native';
import { router, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../store/AuthContext';
import { Colors } from '../../constants/colors';
import { deleteAccount } from '../../services/users.service';

const ROLE_LABEL = {
  admin:       'Administrador',
  coordinator: 'Coordinador',
  organizer:   'Organizador',
};

const ROLE_COLOR = {
  admin:       Colors.danger,
  coordinator: '#8E44AD',
  organizer:   '#2E86AB',
};

export default function AccountScreen() {
  const { user, logout } = useAuth();
  const navigation = useNavigation();

  useEffect(() => {
    navigation.setOptions({ title: 'Mi Cuenta' });
  }, []);

  function handleLogout() {
    logout();
    router.replace('/(auth)/login');
  }

  function handleDeleteAccount() {
    Alert.alert(
      'Eliminar cuenta',
      '¿Estás seguro? Esta acción no se puede deshacer y perderás todos tus datos.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount();
              logout();
              router.replace('/(auth)/login');
            } catch (err) {
              Alert.alert('Error', err.message || 'No se pudo eliminar la cuenta.');
            }
          },
        },
      ]
    );
  }

  const roleColor = ROLE_COLOR[user?.role] || Colors.primary;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* Avatar */}
      <View style={styles.avatarSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarTxt}>{user?.name?.charAt(0).toUpperCase() || '?'}</Text>
        </View>
        <Text style={styles.userName}>{user?.name}</Text>
        <View style={[styles.rolePill, { backgroundColor: roleColor }]}>
          <Text style={styles.rolePillTxt}>{ROLE_LABEL[user?.role] || user?.role}</Text>
        </View>
      </View>

      {/* Info */}
      <View style={styles.infoCard}>
        <Row icon="person-outline" label="Nombre" value={user?.name} />
        <View style={styles.divider} />
        <Row icon="mail-outline" label="Correo" value={user?.email} />
        <View style={styles.divider} />
        <Row icon="ribbon-outline" label="Rol" value={ROLE_LABEL[user?.role] || user?.role} />
      </View>

      {/* Acciones */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
        <Ionicons name="log-out-outline" size={18} color="#FFF" style={styles.btnIcon} />
        <Text style={styles.logoutTxt}>Salir</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteAccount} activeOpacity={0.8}>
        <Ionicons name="trash-outline" size={18} color={Colors.danger} style={styles.btnIcon} />
        <Text style={styles.deleteTxt}>Eliminar cuenta</Text>
      </TouchableOpacity>

    </ScrollView>
  );
}

function Row({ icon, label, value }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <Ionicons name={icon} size={16} color={Colors.textSecondary} />
        <Text style={styles.rowLabel}>{label}</Text>
      </View>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content:   { padding: 24, gap: 16, paddingBottom: 40 },

  avatarSection: { alignItems: 'center', gap: 10, paddingVertical: 8 },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: Colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarTxt:   { color: '#FFF', fontSize: 34, fontFamily: 'PlusJakartaSans_800ExtraBold' },
  userName:    { fontSize: 20, fontFamily: 'PlusJakartaSans_700Bold', color: Colors.textPrimary },
  rolePill: {
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 4,
  },
  rolePillTxt: { color: '#FFF', fontSize: 12, fontFamily: 'PlusJakartaSans_700Bold' },

  infoCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  row:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 },
  rowLeft:   { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowLabel:  { fontSize: 14, fontFamily: 'PlusJakartaSans_600SemiBold', color: Colors.textSecondary },
  rowValue:  { fontSize: 14, fontFamily: 'PlusJakartaSans_500Medium', color: Colors.textPrimary, flexShrink: 1, textAlign: 'right' },
  divider:   { height: 1, backgroundColor: Colors.border },

  logoutBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  logoutTxt: { color: '#FFF', fontSize: 15, fontFamily: 'PlusJakartaSans_700Bold' },

  deleteBtn: {
    borderWidth: 1.5,
    borderColor: Colors.danger,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  deleteTxt: { color: Colors.danger, fontSize: 15, fontFamily: 'PlusJakartaSans_700Bold' },
  btnIcon:   {},
});
