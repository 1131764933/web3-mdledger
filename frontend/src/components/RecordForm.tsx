import { useState } from 'react'
import { useWallet } from '../hooks/useWallet'
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { MDLEDGER_ABI, CONTRACT_ADDRESSES } from '../lib/contracts'

export function RecordForm() {
  const { isConnected } = useWallet()
  const [description, setDescription] = useState('')
  const [meritValue, setMeritValue] = useState('')
  const [demeritValue, setDemeritValue] = useState('')
  const [hash, setHash] = useState<`0x${string}` | undefined>()

  const { writeContractAsync, isPending } = useWriteContract()

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!description || (!meritValue && !demeritValue)) return

    try {
      const txHash = await writeContractAsync({
        address: CONTRACT_ADDRESSES.MDLedgerV2,
        abi: MDLEDGER_ABI,
        functionName: 'recordBehavior',
        args: [description, BigInt(meritValue || 0), BigInt(demeritValue || 0)],
      })
      setHash(txHash)
      if (txHash) {
        setDescription('')
        setMeritValue('')
        setDemeritValue('')
      }
    } catch (error) {
      console.error('Error recording:', error)
      alert('记录失败或已取消')
    }
  }

  if (!isConnected) return null

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">记录行为</h2>
        
        {isSuccess && (
          <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
            ✅ 记录成功！
          </div>
        )}
        
        {isConfirming && (
          <div className="mb-4 p-3 bg-yellow-100 border border-yellow-400 text-yellow-700 rounded">
            ⏳ 等待区块链确认...
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">描述</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="今天做了什么好事或坏事？"
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border p-2"
              required
              disabled={isPending || isConfirming}
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-green-600">功德值</label>
              <input
                type="number"
                value={meritValue}
                onChange={(e) => setMeritValue(e.target.value)}
                placeholder="0"
                min="0"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500 border p-2"
                disabled={isPending || isConfirming}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-red-600">过失值</label>
              <input
                type="number"
                value={demeritValue}
                onChange={(e) => setDemeritValue(e.target.value)}
                placeholder="0"
                min="0"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 border p-2"
                disabled={isPending || isConfirming}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending || isConfirming || !description}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPending ? '请在钱包确认...' : isConfirming ? '确认中...' : '提交记录'}
          </button>
        </form>
      </div>
    </div>
  )
}
