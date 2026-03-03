import { useWallet } from '../hooks/useWallet'

export function Header() {
  const { address, isConnected, isConnecting, balance, connectWallet, disconnectWallet, formatAddress } = useWallet()

  return (
    <header className="bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <h1 className="text-2xl font-bold text-gray-900">功过格</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            {isConnected && balance ? (
              <>
                <span className="text-sm text-gray-600">
                  {balance.formatted.slice(0, 6)} ETH
                </span>
                <span className="text-sm font-medium text-gray-900">
                  {formatAddress(address!)}
                </span>
                <button
                  onClick={disconnectWallet}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
                >
                  断开
                </button>
              </>
            ) : (
              <button
                onClick={connectWallet}
                disabled={isConnecting}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {isConnecting ? '连接中...' : '连接钱包'}
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
