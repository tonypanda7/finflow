import { Navigation } from './src/navigation'
import { AuthProvider } from './src/hooks/useauth'

export default function App() {
  return (
    <AuthProvider>
      <Navigation />
    </AuthProvider>
  )
}