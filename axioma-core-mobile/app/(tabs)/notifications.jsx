import { View, Text, StyleSheet } from 'react-native'
import AppHeader from '../../components/AppHeader'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '../../styles/colors'

export default function Notifications() {
  return (
    <View style={styles.container}>
      <AppHeader title="Notificaciones" />
      <View style={styles.content}>
        <Ionicons name="notifications-outline" size={56} color={colors.textSecondary} />
        <Text style={styles.title}>Sin notificaciones</Text>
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
})
