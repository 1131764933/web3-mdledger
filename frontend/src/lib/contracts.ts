export const MDLCOIN_ABI = [
  "function balanceOf(address account) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
] as const

export const MDLEDGER_ABI = [
  "function recordBehavior(string description, int256 meritValue, int256 demeritValue)",
  "function getSummary(address user) view returns (int256 totalMerits, int256 totalDemerits, uint256 recordCount)",
  "function getRecords(address user) view returns (tuple(string description, int256 meritValue, int256 demeritValue, uint256 timestamp)[])",
] as const

// Replace with deployed addresses after deployment
export const CONTRACT_ADDRESSES = {
  MDLCoin: '0x0000000000000000000000000000000000000000',
  MDLedgerV2: '0x0000000000000000000000000000000000000000',
} as const
