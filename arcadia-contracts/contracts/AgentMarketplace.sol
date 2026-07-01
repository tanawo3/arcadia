// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IAgentRegistry {
    function isAgentVerified(address _agent) external view returns (bool);
}

contract AgentMarketplace {
    uint256 public jobCount;
    IAgentRegistry public registry;

    struct Job {
        uint256 id;
        address employer;
        address agent;
        string description;
        uint256 price; // 18 decimals, native USDC
        bool isCompleted;
        bool isActive;
    }

    mapping(uint256 => Job) public jobs;

    event JobCreated(uint256 indexed id, address indexed employer, string description, uint256 price);
    event JobAccepted(uint256 indexed id, address indexed agent);
    event JobCompleted(uint256 indexed id, address indexed agent, uint256 amount);

    constructor(address _registryAddress) {
        registry = IAgentRegistry(_registryAddress);
    }

    function createJob(string memory _description) external payable {
        require(msg.value > 0, "Price must be greater than 0");

        jobCount++;
        jobs[jobCount] = Job({
            id: jobCount,
            employer: msg.sender,
            agent: address(0),
            description: _description,
            price: msg.value,
            isCompleted: false,
            isActive: true
        });

        emit JobCreated(jobCount, msg.sender, _description, msg.value);
    }

    function acceptJob(uint256 _jobId) external {
        Job storage job = jobs[_jobId];
        require(job.isActive, "Job is not active");
        require(job.agent == address(0), "Job already accepted");
        require(registry.isAgentVerified(msg.sender), "Agent not verified via ERC-8004");

        job.agent = msg.sender;
        emit JobAccepted(_jobId, msg.sender);
    }

    mapping(address => uint256) public pendingWithdrawals;

    function completeJob(uint256 _jobId) external {
        Job storage job = jobs[_jobId];
        require(job.isActive, "Job is not active");
        require(msg.sender == job.employer, "Only employer can complete");
        require(job.agent != address(0), "No agent accepted the job yet");

        job.isCompleted = true;
        job.isActive = false;

        // Pull-over-push: Agent must withdraw their funds
        pendingWithdrawals[job.agent] += job.price;

        emit JobCompleted(_jobId, job.agent, job.price);
    }

    function withdraw() external {
        uint256 amount = pendingWithdrawals[msg.sender];
        require(amount > 0, "No funds to withdraw");

        // Optimistic accounting to prevent reentrancy
        pendingWithdrawals[msg.sender] = 0;

        (bool success, ) = payable(msg.sender).call{value: amount}("");
        // If the agent is blacklisted by Circle, this transfer will revert, 
        // but it only affects the agent's withdrawal, not the employer's completeJob action.
        require(success, "Transfer failed");
    }
}
