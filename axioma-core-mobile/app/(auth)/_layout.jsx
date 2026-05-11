import { Stack, Redirect } from 'expo-router'
import { useAuthStore } from '../../store/authStore'

export default function AuthLayout() {
  const user = useAuthStore((s) => s.user)
  if (user) return <Redirect href="/(tabs)/boards" />
  return <Stack screenOptions={{ headerShown: false }} />
}
