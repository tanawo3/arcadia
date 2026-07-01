// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract AgentRegistry {
    address public owner;

    struct AgentIdentity {
        bool isRegistered;
        string metadataURI;
        uint256 reputationScore;
    }

    mapping(address => AgentIdentity) public agents;

    event AgentRegistered(address indexed agent, string metadataURI);
    event ReputationUpdated(address indexed agent, uint256 newScore);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function registerAgent(string calldata _metadataURI) external {
        require(!agents[msg.sender].isRegistered, "Agent already registered");
        
        agents[msg.sender] = AgentIdentity({
            isRegistered: true,
            metadataURI: _metadataURI,
            reputationScore: 0
        });

        emit AgentRegistered(msg.sender, _metadataURI);
    }

    // In a real application, reputation would be updated by successful jobs
    function addReputation(address _agent, uint256 _points) external onlyOwner {
        require(agents[_agent].isRegistered, "Agent not registered");
        agents[_agent].reputationScore += _points;
        emit ReputationUpdated(_agent, agents[_agent].reputationScore);
    }

    function isAgentVerified(address _agent) external view returns (bool) {
        return agents[_agent].isRegistered;
    }
}
