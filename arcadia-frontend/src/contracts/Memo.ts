export const memoAddress = "0x5294E9927c3306DcBaDb03fe70b92e01cCede505" as const;

export const memoABI = [
  {
    "inputs": [
      { "internalType": "address", "name": "target", "type": "address" },
      { "internalType": "bytes", "name": "callData", "type": "bytes" },
      { "internalType": "bytes32", "name": "memoId", "type": "bytes32" },
      { "internalType": "bytes", "name": "memoData", "type": "bytes" }
    ],
    "name": "memo",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  }
] as const;
