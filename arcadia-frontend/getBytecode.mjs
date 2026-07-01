import { createPublicClient, http } from 'viem';
const client = createPublicClient({ transport: http('https://rpc.testnet.arc.network') });
client.getBytecode({ address: '0xCc9Acd05F25D3925089C8621fC0B19F3b2B9664c' }).then(console.log);
