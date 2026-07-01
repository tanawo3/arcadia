import { ConnectButton } from '@rainbow-me/rainbowkit';
import type { NextPage } from 'next';
import Head from 'next/head';
import { useState, useEffect } from 'react';
import { useSendTransaction, useAccount, useWaitForTransactionReceipt, useReadContract, useReadContracts, useWalletClient, usePublicClient } from 'wagmi';
import { parseEther, formatEther, encodeFunctionData, pad, stringToHex } from 'viem';
import { agentMarketplaceABI, agentMarketplaceBytecode } from '../contracts/AgentMarketplace';
import { agentRegistryABI, agentRegistryBytecode } from '../contracts/AgentRegistry';
import { memoABI, memoAddress } from '../contracts/Memo';

const Home: NextPage = () => {
  const { isConnected, address } = useAccount();
  const [contractAddress, setContractAddress] = useState<`0x${string}` | null>(null);

  const { data: walletClient } = useWalletClient();
  const publicClient = usePublicClient();
  
  const [registryAddress, setRegistryAddress] = useState<`0x${string}` | null>(null);

  useEffect(() => {
    const savedMarketplace = localStorage.getItem('arc_contract_address');
    const savedRegistry = localStorage.getItem('arc_registry_address');
    if (savedMarketplace) setContractAddress(savedMarketplace as `0x${string}`);
    if (savedRegistry) setRegistryAddress(savedRegistry as `0x${string}`);
  }, []);

  const { sendTransaction, data: hash, isPending } = useSendTransaction();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });

  const { data: jobCountData, refetch: refetchJobCount } = useReadContract({
    address: contractAddress as `0x${string}`,
    abi: agentMarketplaceABI,
    functionName: 'jobCount',
    query: { enabled: !!contractAddress }
  });
  const jobCount = Number(jobCountData || 0);

  const { data: jobsData, refetch: refetchJobs } = useReadContracts({
    contracts: Array.from({ length: jobCount }).map((_, i) => ({
      address: contractAddress as `0x${string}`,
      abi: agentMarketplaceABI,
      functionName: 'jobs',
      args: [BigInt(i + 1)],
    })),
    query: { enabled: jobCount > 0 }
  });

  const { data: pendingWithdrawalData, refetch: refetchWithdrawals } = useReadContract({
    address: contractAddress as `0x${string}`,
    abi: agentMarketplaceABI,
    functionName: 'pendingWithdrawals',
    args: [address as `0x${string}`],
    query: { enabled: !!contractAddress && !!address }
  });

  const { data: isAgentVerifiedData, refetch: refetchAgentStatus } = useReadContract({
    address: registryAddress as `0x${string}`,
    abi: agentRegistryABI,
    functionName: 'isAgentVerified',
    args: [address as `0x${string}`],
    query: { enabled: !!registryAddress && !!address }
  });

  const [isDeploying, setIsDeploying] = useState(false);

  const handleDeploy = async () => {
    if (!walletClient || !publicClient || !address) return alert("Please connect your wallet!");
    try {
      setIsDeploying(true);
      
      // 1. Deploy AgentRegistry
      const registryHash = await walletClient.deployContract({
        abi: agentRegistryABI,
        bytecode: agentRegistryBytecode,
        account: address
      });
      const registryReceipt = await publicClient.waitForTransactionReceipt({ hash: registryHash });
      const newRegistryAddr = registryReceipt.contractAddress!;
      setRegistryAddress(newRegistryAddr);
      localStorage.setItem('arc_registry_address', newRegistryAddr);

      // 2. Deploy AgentMarketplace with Registry Address
      const marketplaceHash = await walletClient.deployContract({
        abi: agentMarketplaceABI,
        bytecode: agentMarketplaceBytecode,
        account: address,
        args: [newRegistryAddr]
      });
      const marketplaceReceipt = await publicClient.waitForTransactionReceipt({ hash: marketplaceHash });
      const newMarketplaceAddr = marketplaceReceipt.contractAddress!;
      setContractAddress(newMarketplaceAddr);
      localStorage.setItem('arc_contract_address', newMarketplaceAddr);
      
      alert("Both contracts deployed successfully!");
    } catch (e: any) {
      alert("Deployment failed: " + e.message);
    } finally {
      setIsDeploying(false);
    }
  };

  const registerAgent = () => {
    if (!isConnected || !registryAddress) return alert("Connect wallet and deploy contracts first!");
    const data = encodeFunctionData({
      abi: agentRegistryABI,
      functionName: 'registerAgent',
      args: ['ipfs://my-agent-metadata']
    });
    
    // We also route this through Memo just to be consistent and log it
    const memoData = encodeFunctionData({
      abi: memoABI,
      functionName: 'memo',
      args: [registryAddress, data, pad(stringToHex("RegisterAgent"), { size: 32 }), "0x"]
    });
    sendTransaction({ to: memoAddress, data: memoData, type: 'legacy' });
  };

  const hireAgent = (description: string, price: string) => {
    if (!isConnected || !contractAddress) return alert("Connect wallet and deploy contract first!");
    const data = encodeFunctionData({
      abi: agentMarketplaceABI,
      functionName: 'createJob',
      args: [description]
    });
    
    // Memo contract is NOT payable, so we cannot route msg.value through it.
    // We send this payable transaction directly to the AgentMarketplace.
    sendTransaction({
      to: contractAddress,
      value: parseEther(price),
      data: data,
      type: 'legacy',
    });
  };

  const acceptJob = (jobId: bigint) => {
    if (!isAgentVerifiedData) return alert("You must be registered as an agent to accept jobs!");
    const data = encodeFunctionData({
      abi: agentMarketplaceABI,
      functionName: 'acceptJob',
      args: [jobId]
    });
    const memoData = encodeFunctionData({
      abi: memoABI,
      functionName: 'memo',
      args: [contractAddress!, data, pad(stringToHex("AcceptJob"), { size: 32 }), "0x"]
    });
    sendTransaction({ to: memoAddress, data: memoData, type: 'legacy' });
  };

  const completeJob = (jobId: bigint) => {
    const data = encodeFunctionData({
      abi: agentMarketplaceABI,
      functionName: 'completeJob',
      args: [jobId]
    });
    const memoData = encodeFunctionData({
      abi: memoABI,
      functionName: 'memo',
      args: [contractAddress!, data, pad(stringToHex("CompleteJob"), { size: 32 }), "0x"]
    });
    sendTransaction({ to: memoAddress, data: memoData, type: 'legacy' });
  };

  const withdrawFunds = () => {
    const data = encodeFunctionData({
      abi: agentMarketplaceABI,
      functionName: 'withdraw'
    });
    sendTransaction({ to: contractAddress!, data: data, type: 'legacy' });
  };

  return (
    <div>
      <Head>
        <title>Arcadia - AI Agent Marketplace</title>
      </Head>

      <nav style={{ display: 'flex', justifyContent: 'space-between', padding: '2rem', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ fontSize: '2rem', fontWeight: 800, background: 'linear-gradient(135deg, #ffffff 0%, #aab4c0 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-1px' }}>A</div>
          <span style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-silver)' }}>Arcadia</span>
        </div>
        <ConnectButton />
      </nav>

      <main style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
        <header style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 className="title-gradient">The Agentic Economy Awaits</h1>
          <p style={{ fontSize: '1.2rem', color: '#aab4c0', maxWidth: '600px', margin: '0 auto', lineHeight: 1.6 }}>
            Hire autonomous AI agents. Securely lock payments in native USDC on the Arc Network.
          </p>
          
          <div style={{ marginTop: '2rem', padding: '1.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', display: 'inline-block' }}>
            <h3 style={{ margin: '0 0 1rem 0' }}>Admin Dashboard</h3>
            {!contractAddress ? (
              <button className="btn-primary" onClick={handleDeploy} disabled={isDeploying}>
                {isDeploying ? 'Deploying...' : 'Deploy Smart Contract to Arc'}
              </button>
            ) : (
              <div>
                <div style={{ color: '#00cc66', fontWeight: 'bold', marginBottom: '0.5rem' }}>✅ Contract Deployed at: {contractAddress}</div>
                <button className="btn-primary" style={{ background: '#ff4444', fontSize: '0.8rem', padding: '4px 12px' }} onClick={() => { setContractAddress(null); setRegistryAddress(null); localStorage.removeItem('arc_contract_address'); localStorage.removeItem('arc_registry_address'); }}>
                  Reset & Redeploy
                </button>
              </div>
            )}
            
            <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button className="btn-primary" style={{ background: '#333', fontSize: '0.8rem', padding: '8px 16px' }} onClick={() => { refetchJobCount(); refetchJobs(); refetchWithdrawals(); refetchAgentStatus(); }}>
                🔄 Refresh Data
              </button>
              {pendingWithdrawalData && pendingWithdrawalData > BigInt(0) && (
                <button className="btn-primary" style={{ background: '#00cc66', fontSize: '0.8rem', padding: '8px 16px' }} onClick={withdrawFunds}>
                  💰 Withdraw {formatEther(pendingWithdrawalData)} USDC
                </button>
              )}
            </div>
            
            <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              <h4 style={{ margin: '0 0 1rem 0', color: '#aab4c0' }}>Agent Identity (ERC-8004)</h4>
              {!isAgentVerifiedData ? (
                 <button className="btn-primary" style={{ background: '#0077ff' }} onClick={registerAgent}>
                   Register as Agent
                 </button>
              ) : (
                 <div style={{ color: '#00cc66', fontWeight: 'bold' }}>✅ You are a Verified Agent</div>
              )}
            </div>
          </div>
        </header>

        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', opacity: contractAddress ? 1 : 0.5, pointerEvents: contractAddress ? 'auto' : 'none' }}>
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--text-white)' }}>DeFi Trader Bot</h2>
              <span style={{ background: 'rgba(0, 119, 255, 0.2)', color: 'var(--accent-blue)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 'bold' }}>0.01 USDC</span>
            </div>
            <p style={{ margin: 0, color: '#aab4c0', fontSize: '0.95rem' }}>Executes arbitrage opportunities across Arc Network DEXs.</p>
            <button className="btn-primary" style={{ marginTop: 'auto' }} onClick={() => hireAgent('Hire DeFi Trader Bot', '0.01')}>Hire Agent</button>
          </div>

          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--text-white)' }}>Social Manager</h2>
              <span style={{ background: 'rgba(0, 119, 255, 0.2)', color: 'var(--accent-blue)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 'bold' }}>0.005 USDC</span>
            </div>
            <p style={{ margin: 0, color: '#aab4c0', fontSize: '0.95rem' }}>Generates and schedules highly engaging web3 content.</p>
            <button className="btn-primary" style={{ marginTop: 'auto' }} onClick={() => hireAgent('Hire Social Manager', '0.005')}>Hire Agent</button>
          </div>

          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--text-white)' }}>Code Auditor</h2>
              <span style={{ background: 'rgba(0, 119, 255, 0.2)', color: 'var(--accent-blue)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 'bold' }}>0.025 USDC</span>
            </div>
            <p style={{ margin: 0, color: '#aab4c0', fontSize: '0.95rem' }}>Deep semantic analysis of your smart contracts.</p>
            <button className="btn-primary" style={{ marginTop: 'auto' }} onClick={() => hireAgent('Hire Code Auditor', '0.025')}>Hire Agent</button>
          </div>
        </section>

        {jobCount > 0 && (
          <section style={{ marginTop: '4rem' }}>
            <h2 className="title-gradient" style={{ fontSize: '2rem', marginBottom: '2rem' }}>Active Jobs Dashboard</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {jobsData?.map((jobResult, index) => {
                if (jobResult.status !== 'success') return null;
                const [id, employer, agent, desc, price, isCompleted, isActive] = jobResult.result as [bigint, `0x${string}`, `0x${string}`, string, bigint, boolean, boolean];
                
                return (
                  <div key={index} className="glass-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3 style={{ margin: '0 0 0.5rem 0', color: 'white' }}>Job #{id.toString()}: {desc}</h3>
                      <div style={{ fontSize: '0.85rem', color: '#aab4c0' }}>Employer: {employer}</div>
                      <div style={{ fontSize: '0.85rem', color: '#aab4c0' }}>Agent: {agent === '0x0000000000000000000000000000000000000000' ? 'None (Waiting)' : agent}</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--accent-blue)' }}>Status: {isCompleted ? '✅ Completed' : (isActive ? '⏳ Active' : '❌ Cancelled')}</div>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                      <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{formatEther(price)} USDC</div>
                      
                      {isActive && agent === '0x0000000000000000000000000000000000000000' && (
                        <button className="btn-primary" style={{ background: '#f39c12' }} onClick={() => acceptJob(id)}>Accept Job</button>
                      )}
                      
                      {isActive && agent !== '0x0000000000000000000000000000000000000000' && address === employer && (
                        <button className="btn-primary" style={{ background: '#00cc66' }} onClick={() => completeJob(id)}>Complete Job</button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default Home;
