import { useState } from 'react';
import {
  View, Text, TouchableOpacity, Modal, Platform, StyleSheet,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';

/**
 * Props:
 *   value      — string 'YYYY-MM-DD' or ''
 *   onChange   — (dateString: string) => void
 *   placeholder — string
 *   error      — boolean (show red border)
 */
export default function DatePickerInput({ value, onChange, placeholder = 'Seleccionar fecha', error }) {
  const [show, setShow] = useState(false);

  const dateObj = value ? new Date(value + 'T12:00:00') : new Date();

  function handleChange(event, selectedDate) {
    if (Platform.OS === 'android') {
      setShow(false);
      if (event.type === 'set' && selectedDate) {
        onChange(selectedDate.toISOString().split('T')[0]);
      }
    } else {
      if (selectedDate) {
        onChange(selectedDate.toISOString().split('T')[0]);
      }
    }
  }

  const displayValue = value
    ? new Date(value + 'T12:00:00').toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })
    : '';

  return (
    <>
      <TouchableOpacity
        style={[styles.btn, error && styles.btnError]}
        onPress={() => setShow(true)}
        activeOpacity={0.7}
      >
        <Ionicons name="calendar-outline" size={18} color={value ? Colors.textPrimary : Colors.muted} />
        <Text style={[styles.btnTxt, !value && styles.placeholder]}>
          {displayValue || placeholder}
        </Text>
        {value ? (
          <TouchableOpacity onPress={() => onChange('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close-circle" size={18} color={Colors.muted} />
          </TouchableOpacity>
        ) : (
          <Ionicons name="chevron-down" size={16} color={Colors.muted} />
        )}
      </TouchableOpacity>

      {Platform.OS === 'android' && show && (
        <DateTimePicker
          value={dateObj}
          mode="date"
          display="default"
          onChange={handleChange}
        />
      )}

      {Platform.OS === 'ios' && (
        <Modal visible={show} transparent animationType="slide" onRequestClose={() => setShow(false)}>
          <View style={styles.overlay}>
            <View style={styles.sheet}>
              <View style={styles.sheetHeader}>
                <TouchableOpacity onPress={() => setShow(false)}>
                  <Text style={styles.cancelTxt}>Cancelar</Text>
                </TouchableOpacity>
                <Text style={styles.sheetTitle}>Seleccionar fecha</Text>
                <TouchableOpacity onPress={() => setShow(false)}>
                  <Text style={styles.doneTxt}>Listo</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={dateObj}
                mode="date"
                display="spinner"
                onChange={handleChange}
                style={{ height: 200 }}
                locale="es-MX"
              />
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12,
  },
  btnError:    { borderColor: Colors.danger },
  btnTxt:      { flex: 1, fontSize: 15, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textPrimary },
  placeholder: { color: Colors.muted },
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingBottom: 32,
  },
  sheetHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  sheetTitle: { fontSize: 15, fontFamily: 'PlusJakartaSans_700Bold', color: Colors.textPrimary },
  cancelTxt:  { fontSize: 15, fontFamily: 'PlusJakartaSans_400Regular', color: Colors.textSecondary },
  doneTxt:    { fontSize: 15, fontFamily: 'PlusJakartaSans_700Bold', color: Colors.primary },
});
