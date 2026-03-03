import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { config } from './lib/config'
import { Header } from './components/Header'
import { Dashboard } from './components/Dashboard'

const queryClient = new QueryClient()

function App() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <div className="min-h-screen bg-gray-50">
          <Header />
          <main>
            <Dashboard />
          </main>
        </div>
      </QueryClientProvider>
    </WagmiProvider>
  )
}

export default App
