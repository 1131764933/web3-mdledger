import { useWallet } from '../hooks/useWallet'
import { useReadContract } from 'wagmi'
import { MDLEDGER_ABI, CONTRACT_ADDRESSES } from '../lib/contracts'

interface Record {
  description: string
  meritValue: bigint
  demeritValue: bigint
  timestamp: bigint
}

export function RecordList() {
  const { isConnected, address } = useWallet()

  const { data: records } = useReadContract({
    address: CONTRACT_ADDRESSES.MDLedgerV2,
    abi: MDLEDGER_ABI,
    functionName: 'getRecords',
    args: address ? [address] : undefined,
  }) as { data?: Record[] }

  if (!isConnected || !records || records.length === 0) return null

  const formatDate = (timestamp: bigint) => {
    return new Date(Number(timestamp) * 1000).toLocaleString('zh-CN')
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">历史记录</h3>
        </div>
        <ul className="divide-y divide-gray-200">
          {records.slice().reverse().map((record, index) => (
            <li key={index} className="px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{record.description}</p>
                  <p className="text-xs text-gray-500 mt-1">{formatDate(record.timestamp)}</p>
                </div>
                <div className="flex items-center space-x-4">
                  {Number(record.meritValue) > 0 && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      功德 +{record.meritValue.toString()}
                    </span>
                  )}
                  {Number(record.demeritValue) > 0 && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      过失 -{record.demeritValue.toString()}
                    </span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
