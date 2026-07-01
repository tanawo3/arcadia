import { getDefaultConfig, Chain } from '@rainbow-me/rainbowkit';
import { localhost } from 'wagmi/chains';

export const arcTestnet = {
  id: 5042002,
  name: 'ARC Testnet',
  nativeCurrency: { name: 'USDC', symbol: 'USDC', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://rpc.testnet.arc.network'] },
  },
  blockExplorers: {
    default: { name: 'ArcScan', url: 'https://testnet.arcscan.app' },
  },
} as const satisfies Chain;

export const config = getDefaultConfig({
  appName: 'Arcadia',
  projectId: 'YOUR_PROJECT_ID',
  chains: [
    localhost,
    arcTestnet
  ],
  ssr: true,
});
