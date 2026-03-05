export const MDLCOIN_ABI = [
  {
    "type": "function",
    "name": "balanceOf",
    "inputs": [{ "name": "account", "type": "address" }],
    "outputs": [{ "name": "", "type": "uint256" }],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "decimals",
    "inputs": [],
    "outputs": [{ "name": "", "type": "uint8" }],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "symbol",
    "inputs": [],
    "outputs": [{ "name": "", "type": "string" }],
    "stateMutability": "view"
  }
] as const

export const MDLEDGER_ABI = [
  {
    "type": "function",
    "name": "recordBehavior",
    "inputs": [
      { "name": "description", "type": "string" },
      { "name": "meritValue", "type": "int256" },
      { "name": "demeritValue", "type": "int256" }
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "getSummary",
    "inputs": [{ "name": "user", "type": "address" }],
    "outputs": [
      { "name": "totalMerits", "type": "int256" },
      { "name": "totalDemerits", "type": "int256" },
      { "name": "recordCount", "type": "uint256" }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "getRecords",
    "inputs": [{ "name": "user", "type": "address" }],
    "outputs": [
      {
        "components": [
          { "name": "description", "type": "string" },
          { "name": "meritValue", "type": "int256" },
          { "name": "demeritValue", "type": "int256" },
          { "name": "timestamp", "type": "uint256" }
        ],
        "name": "",
        "type": "tuple[]"
      }
    ],
    "stateMutability": "view"
  }
] as const

export const CONTRACT_ADDRESSES = {
  MDLCoin: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
  MDLedgerV2: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
} as const
