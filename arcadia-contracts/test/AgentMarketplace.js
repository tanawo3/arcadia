import { expect } from "chai";
import hre from "hardhat";
const { ethers } = hre;

describe("AgentMarketplace", function () {
  let marketplace;
  let owner, employer, agent;

  beforeEach(async function () {
    [owner, employer, agent] = await ethers.getSigners();

    const AgentMarketplace = await ethers.getContractFactory("AgentMarketplace");
    marketplace = await AgentMarketplace.deploy();
    await marketplace.waitForDeployment();
  });

  it("Should create a job successfully using native currency", async function () {
    const jobPrice = ethers.parseEther("100");

    await expect(marketplace.connect(employer).createJob("Build an AI bot", { value: jobPrice }))
      .to.emit(marketplace, "JobCreated")
      .withArgs(1, employer.address, "Build an AI bot", jobPrice);

    const job = await marketplace.jobs(1);
    expect(job.employer).to.equal(employer.address);
    expect(job.description).to.equal("Build an AI bot");
    expect(job.price).to.equal(jobPrice);
    expect(job.isActive).to.be.true;

    // Check balance of the contract
    expect(await ethers.provider.getBalance(await marketplace.getAddress())).to.equal(jobPrice);
  });

  it("Should allow an agent to accept a job", async function () {
    const jobPrice = ethers.parseEther("100");
    await marketplace.connect(employer).createJob("Build an AI bot", { value: jobPrice });

    await expect(marketplace.connect(agent).acceptJob(1))
      .to.emit(marketplace, "JobAccepted")
      .withArgs(1, agent.address);

    const job = await marketplace.jobs(1);
    expect(job.agent).to.equal(agent.address);
  });

  it("Should allow employer to complete a job and agent to withdraw funds", async function () {
    const jobPrice = ethers.parseEther("100");
    await marketplace.connect(employer).createJob("Build an AI bot", { value: jobPrice });
    await marketplace.connect(agent).acceptJob(1);

    await expect(marketplace.connect(employer).completeJob(1))
      .to.emit(marketplace, "JobCompleted")
      .withArgs(1, agent.address, jobPrice);

    const job = await marketplace.jobs(1);
    expect(job.isCompleted).to.be.true;
    expect(job.isActive).to.be.false;

    // Check pending withdrawals
    expect(await marketplace.pendingWithdrawals(agent.address)).to.equal(jobPrice);

    // Agent withdraws the funds
    const agentBalanceBefore = await ethers.provider.getBalance(agent.address);
    
    const tx = await marketplace.connect(agent).withdraw();
    const receipt = await tx.wait();
    const gasUsed = receipt.gasUsed * receipt.gasPrice;

    const agentBalanceAfter = await ethers.provider.getBalance(agent.address);
    expect(agentBalanceAfter - agentBalanceBefore + gasUsed).to.equal(jobPrice);
  });
});
