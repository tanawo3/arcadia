import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("AgentMarketplaceModule", (m) => {
  // Deploy AgentMarketplace
  const marketplace = m.contract("AgentMarketplace");

  return { marketplace };
});
