import { useState } from 'react';
import {
  View, Text, TouchableOpacity, Modal, Platform, StyleSheet,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/colors';

/**
 * Props:
 *   value    — string 'HH:MM' or ''
 *   onChange — (timeString: string) => void
 *   error    — boolean
 */
export default function TimePickerInput({ value, onChange, error }) {
  const [show, setShow] = useState(false);

  function parseTime(str) {
    const d = new Date();
    if (str) {
      const [h, m] = str.split(':').map(Number);
      d.setHours(h, m, 0, 0);
    }
    return d;
  }

  function handleChange(event, selectedDate) {
    if (Platform.OS === 'android') {
      setShow(false);
      if (event.type === 'set' && selectedDate) {
        const h = String(selectedDate.getHours()).padStart(2, '0');
        const m = String(selectedDate.getMinutes()).padStart(2, '0');
        onChange(`${h}:${m}`);
      }
    } else {
      if (selectedDate) {
        const h = String(selectedDate.getHours()).padStart(2, '0');
        const m = String(selectedDate.getMinutes()).padStart(2, '0');
        onChange(`${h}:${m}`);
      }
    }
  }

  return (
    <>
      <TouchableOpacity
        style={[styles.btn, error && styles.btnError]}
        onPress={() => setShow(true)}
        activeOpacity={0.7}
      >
        <Ionicons name="time-outline" size={18} color={value ? Colors.textPrimary : Colors.muted} />
        <Text style={[styles.btnTxt, !value && styles.placeholder]}>
          {value || 'Seleccionar hora'}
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
          value={parseTime(value)}
          mode="time"
          is24Hour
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
                <Text style={styles.sheetTitle}>Seleccionar hora</Text>
                <TouchableOpacity onPress={() => setShow(false)}>
                  <Text style={styles.doneTxt}>Listo</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={parseTime(value)}
                mode="time"
                display="spinner"
                is24Hour
                onChange={handleChange}
                style={{ height: 200 }}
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
  overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 32,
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
