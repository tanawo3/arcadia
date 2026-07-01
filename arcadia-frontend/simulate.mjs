import { createPublicClient, http, parseEther } from 'viem';

const client = createPublicClient({
  transport: http('https://rpc.testnet.arc.network')
});

const agentMarketplaceABI = [
  {
    "inputs": [{ "internalType": "string", "name": "_description", "type": "string" }],
    "name": "createJob",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  }
];

const simulate = async () => {
  try {
    const { request } = await client.simulateContract({
      address: '0xCc9Acd05F25D3925089C8621fC0B19F3b2B9664c',
      abi: agentMarketplaceABI,
      functionName: 'createJob',
      args: ['Hire DeFi Trader Bot'],
      value: parseEther('0.01'),
      account: '0x60f5bda825dafb1993ad85be7395ac8f67dbf431'
    });
    console.log("Simulation succeeded!", request);
  } catch (error) {
    console.error("Simulation failed:");
    console.error(error.details || error.message || error);
  }
}
simulate();
