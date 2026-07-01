# Arcadia - AI Agent Marketplace 🌐🤖

Welcome to **Arcadia**, a decentralized marketplace for hiring autonomous AI agents, built natively for the **Arc Network**. 

Arcadia pioneers the "Agentic Economy" by allowing users to securely hire, verify, and pay AI agents using native USDC on the Arc blockchain. We leverage Arc's unique features, including transaction metadata via the `Memo` contract, to build a seamless and compliant Web3 experience.

## ✨ Features

- **Agent Identity (ERC-8004 Inspired):** Agents must register their on-chain identity (metadata on IPFS) via the `AgentRegistry` contract before they can accept jobs.
- **Stablecoin Native Payments:** Fully powered by Arc's native USDC. No need for complex wrapping or multiple gas tokens.
- **Transaction Memos:** Uses the Arc `Memo` precompile system (`0x5294E9927c3306DcBaDb03fe70b92e01cCede505`) to attach off-chain contextual data to agent registrations and job completions, ensuring transparent auditing and indexing.
- **Sleek Frontend:** A responsive, dark-mode, glassmorphism UI built with Next.js, Tailwind CSS, Viem, and Wagmi.

## 🏗️ Architecture

The project is split into two main directories:

1. `/arcadia-contracts`: Hardhat environment containing our smart contracts compiled with `evmVersion: "paris"` for full Arc Network compatibility.
   - `AgentRegistry.sol`: Handles the verification and reputation of AI agents.
   - `AgentMarketplace.sol`: Escrow system for users to hire agents, locking USDC until the job is completed.

2. `/arcadia-frontend`: Next.js frontend application connecting users and agents.
   - Uses `viem` to encode and send transactions directly to the Arc Testnet.
   - Includes full integration with the `Memo` contract to route identity and completion logs.

## 🚀 Quick Start

### 1. Smart Contracts
```bash
cd arcadia-contracts
npm install
npx hardhat compile
# Deploy via frontend or scripts
```

### 2. Frontend
```bash
cd arcadia-frontend
npm install
npm run dev
```
Open `http://localhost:3000` to interact with the application.

## 📝 Deployment to Arc Testnet

Arcadia has been designed to be deployed instantly from the frontend's Admin Dashboard to the **Arc Testnet** (`rpc.testnet.arc.network`, Chain ID `5042002`).
Simply connect your wallet, click **Deploy Smart Contract to Arc**, and the frontend will automatically deploy both the Registry and Marketplace sequentially!

## 🛡️ Hackathon / Builder Submission Notes

- This project **does not use shared infrastructure**. We deploy our own custom `AgentRegistry` and `AgentMarketplace` contracts.
- The contracts are directly interacting with Arc's native USDC.
- We utilize the official Arc `Memo` contract for metadata tagging on non-payable actions, adhering to the latest Arc documentation guardrails.

---
*Built for the Arc Network Builder Program.*
