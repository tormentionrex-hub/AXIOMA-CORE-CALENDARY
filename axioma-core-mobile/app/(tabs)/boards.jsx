import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import AppHeader from '../../components/AppHeader'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../styles/colors'

export default function Boards() {
  return (
    <View style={styles.container}>
      <AppHeader title="Tableros" />
      <View style={styles.content}>
        <Ionicons name="grid-outline" size={56} color={colors.textSecondary} />
        <Text style={styles.title}>Aún no tienes tableros</Text>
        <Text style={styles.subtitle}>Crea tu primer tablero para organizar tu equipo</Text>
        <TouchableOpacity style={styles.button}>
          <Text style={styles.buttonText}>Crear tablero</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  title: { color: colors.textSecondary, fontSize: 18, fontWeight: 'bold', marginTop: 16 },
  subtitle: { color: colors.textSecondary, fontSize: 14, textAlign: 'center', marginTop: 8, marginBottom: 24 },
  button: {
    backgroundColor: colors.accent,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
})
