import { createPublicClient, http, encodeFunctionData, stringToHex, pad } from 'viem';
import { defineChain } from 'viem';

const arcTestnet = defineChain({
  id: 5042002,
  name: 'Arc Testnet',
  network: 'arc-testnet',
  nativeCurrency: { name: 'USDC', symbol: 'USDC', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.testnet.arc.network'] } },
});

const publicClient = createPublicClient({
  chain: arcTestnet,
  transport: http('https://rpc.testnet.arc.network')
});

const targetAddress = '0x60f5bda825dafb1993ad85be7395ac8f67dbf431';
const registryAddress = '0xc36daa183b115b32f35169670928b5aab638b336'; 
const memoAddress = '0x5294E9927c3306DcBaDb03fe70b92e01cCede505';

const memoABI = [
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
];

const registryABI = [
  {
    "inputs": [
      { "internalType": "string", "name": "_metadataURI", "type": "string" }
    ],
    "name": "registerAgent",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
];

async function main() {
  const innerData = encodeFunctionData({
    abi: registryABI,
    functionName: 'registerAgent',
    args: ['ipfs://my-agent-metadata']
  });

  const memoDataEncoded = encodeFunctionData({
    abi: memoABI,
    functionName: 'memo',
    args: [registryAddress, innerData, pad(stringToHex("RegisterAgent"), { size: 32 }), "0x"]
  });

  console.log("Simulating with value...");
  try {
    const { request } = await publicClient.simulateContract({
      account: targetAddress,
      address: memoAddress,
      abi: memoABI,
      functionName: 'memo',
      args: [registryAddress, innerData, pad(stringToHex("RegisterAgent"), { size: 32 }), "0x"],
      value: 10000000000000000n // 0.01 USDC
    });
    console.log("Success! No revert detected.");
  } catch (err) {
    console.error("Reverted!");
    console.dir(err, { depth: null });
  }
}

main();
