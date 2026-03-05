import { useWallet } from '../hooks/useWallet'
import { useReadContract } from 'wagmi'
import { MDLEDGER_ABI, CONTRACT_ADDRESSES } from '../lib/contracts'
import { RecordForm } from './RecordForm'
import { RecordList } from './RecordList'

export function Dashboard() {
  const { isConnected, address } = useWallet()

  const summary = useReadContract({
    address: CONTRACT_ADDRESSES.MDLedgerV2,
    abi: MDLEDGER_ABI,
    functionName: 'getSummary',
    args: address ? [address] : undefined,
  }) as { data?: [bigint, bigint, bigint] }

  const totalMerits = summary.data ? Number(summary.data[0]) : 0
  const totalDemerits = summary.data ? Number(summary.data[1]) : 0
  const recordCount = summary.data ? Number(summary.data[2]) : 0

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">欢迎使用功过格</h2>
        <p className="text-gray-600 mb-8">连接钱包开始记录你的日常行为</p>
      </div>
    )
  }

  return (
    <>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">仪表板</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white overflow-hidden rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">总功德</div>
            <div className="mt-2 text-3xl font-semibold text-green-600">{totalMerits}</div>
          </div>
          <div className="bg-white overflow-hidden rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">总过失</div>
            <div className="mt-2 text-3xl font-semibold text-red-600">{totalDemerits}</div>
          </div>
          <div className="bg-white overflow-hidden rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">记录次数</div>
            <div className="mt-2 text-3xl font-semibold text-blue-600">{recordCount}</div>
          </div>
        </div>
      </div>
      <RecordForm />
      <RecordList />
    </>
  )
}
