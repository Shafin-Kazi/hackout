// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title GreenHydrogenSubsidy
 * @dev Smart contract for managing green hydrogen project subsidies
 */
contract GreenHydrogenSubsidy is Ownable, ReentrancyGuard, Pausable {
    
    struct Project {
        string projectId;
        address beneficiary;
        uint256 totalSubsidy;
        uint256 disbursedAmount;
        uint8 milestonesCount;
        uint8 completedMilestones;
        bool isActive;
        uint256 createdAt;
    }
    
    struct Milestone {
        string projectId;
        uint8 milestoneIndex;
        uint256 subsidyAmount;
        bool isCompleted;
        bool isVerified;
        address verifiedBy;
        uint256 completedAt;
        string evidenceHash;
    }
    
    // Mappings
    mapping(string => Project) public projects;
    mapping(string => mapping(uint8 => Milestone)) public milestones;
    mapping(address => bool) public authorizedVerifiers;
    mapping(string => bool) public projectExists;
    
    // Events
    event ProjectCreated(
        string indexed projectId,
        address indexed beneficiary,
        uint256 totalSubsidy,
        uint8 milestonesCount
    );
    
    event MilestoneCompleted(
        string indexed projectId,
        uint8 indexed milestoneIndex,
        uint256 subsidyAmount,
        address indexed verifier
    );
    
    event SubsidyDisbursed(
        string indexed projectId,
        uint8 indexed milestoneIndex,
        address indexed beneficiary,
        uint256 amount
    );
    
    event VerifierAdded(address indexed verifier);
    event VerifierRemoved(address indexed verifier);
    
    // Modifiers
    modifier onlyVerifier() {
        require(authorizedVerifiers[msg.sender] || msg.sender == owner(), "Not authorized verifier");
        _;
    }
    
    modifier projectMustExist(string memory _projectId) {
        require(projectExists[_projectId], "Project does not exist");
        _;
    }
    
    modifier projectMustBeActive(string memory _projectId) {
        require(projects[_projectId].isActive, "Project is not active");
        _;
    }
    
    constructor() {
        authorizedVerifiers[msg.sender] = true;
    }
    
    /**
     * @dev Add authorized verifier
     */
    function addVerifier(address _verifier) external onlyOwner {
        require(_verifier != address(0), "Invalid verifier address");
        authorizedVerifiers[_verifier] = true;
        emit VerifierAdded(_verifier);
    }
    
    /**
     * @dev Remove authorized verifier
     */
    function removeVerifier(address _verifier) external onlyOwner {
        require(_verifier != owner(), "Cannot remove owner");
        authorizedVerifiers[_verifier] = false;
        emit VerifierRemoved(_verifier);
    }
    
    /**
     * @dev Create a new project
     */
    function createProject(
        string memory _projectId,
        address _beneficiary,
        uint256 _totalSubsidy,
        uint8 _milestonesCount,
        uint256[] memory _milestoneAmounts
    ) external onlyVerifier whenNotPaused {
        require(!projectExists[_projectId], "Project already exists");
        require(_beneficiary != address(0), "Invalid beneficiary address");
        require(_totalSubsidy > 0, "Total subsidy must be greater than 0");
        require(_milestonesCount > 0, "Must have at least one milestone");
        require(_milestoneAmounts.length == _milestonesCount, "Milestone amounts mismatch");
        
        // Verify total amount matches milestone amounts
        uint256 totalMilestoneAmounts = 0;
        for (uint8 i = 0; i < _milestonesCount; i++) {
            require(_milestoneAmounts[i] > 0, "Milestone amount must be greater than 0");
            totalMilestoneAmounts += _milestoneAmounts[i];
            
            // Initialize milestone
            milestones[_projectId][i] = Milestone({
                projectId: _projectId,
                milestoneIndex: i,
                subsidyAmount: _milestoneAmounts[i],
                isCompleted: false,
                isVerified: false,
                verifiedBy: address(0),
                completedAt: 0,
                evidenceHash: ""
            });
        }
        
        require(totalMilestoneAmounts == _totalSubsidy, "Total subsidy mismatch");
        
        // Create project
        projects[_projectId] = Project({
            projectId: _projectId,
            beneficiary: _beneficiary,
            totalSubsidy: _totalSubsidy,
            disbursedAmount: 0,
            milestonesCount: _milestonesCount,
            completedMilestones: 0,
            isActive: true,
            createdAt: block.timestamp
        });
        
        projectExists[_projectId] = true;
        
        emit ProjectCreated(_projectId, _beneficiary, _totalSubsidy, _milestonesCount);
    }
    
    /**
     * @dev Verify and complete a milestone
     */
    function verifyMilestone(
        string memory _projectId,
        uint8 _milestoneIndex,
        string memory _evidenceHash
    ) external onlyVerifier whenNotPaused 
       projectMustExist(_projectId) 
       projectMustBeActive(_projectId) {
        
        Project storage project = projects[_projectId];
        require(_milestoneIndex < project.milestonesCount, "Invalid milestone index");
        
        Milestone storage milestone = milestones[_projectId][_milestoneIndex];
        require(!milestone.isCompleted, "Milestone already completed");
        require(!milestone.isVerified, "Milestone already verified");
        
        // Mark milestone as verified and completed
        milestone.isCompleted = true;
        milestone.isVerified = true;
        milestone.verifiedBy = msg.sender;
        milestone.completedAt = block.timestamp;
        milestone.evidenceHash = _evidenceHash;
        
        project.completedMilestones++;
        
        emit MilestoneCompleted(_projectId, _milestoneIndex, milestone.subsidyAmount, msg.sender);
    }
    
    /**
     * @dev Disburse subsidy for completed milestone
     */
    function disburseSubsidy(
        string memory _projectId,
        uint8 _milestoneIndex
    ) external onlyVerifier whenNotPaused nonReentrant 
       projectMustExist(_projectId) 
       projectMustBeActive(_projectId) {
        
        Project storage project = projects[_projectId];
        require(_milestoneIndex < project.milestonesCount, "Invalid milestone index");
        
        Milestone storage milestone = milestones[_projectId][_milestoneIndex];
        require(milestone.isCompleted, "Milestone not completed");
        require(milestone.isVerified, "Milestone not verified");
        
        uint256 amount = milestone.subsidyAmount;
        require(address(this).balance >= amount, "Insufficient contract balance");
        
        project.disbursedAmount += amount;
        
        // Transfer funds to beneficiary
        (bool success, ) = project.beneficiary.call{value: amount}("");
        require(success, "Transfer failed");
        
        emit SubsidyDisbursed(_projectId, _milestoneIndex, project.beneficiary, amount);
    }
    
    /**
     * @dev Get project details
     */
    function getProject(string memory _projectId) external view returns (
        address beneficiary,
        uint256 totalSubsidy,
        uint256 disbursedAmount,
        uint8 milestonesCount,
        uint8 completedMilestones,
        bool isActive,
        uint256 createdAt
    ) {
        require(projectExists[_projectId], "Project does not exist");
        Project memory project = projects[_projectId];
        return (
            project.beneficiary,
            project.totalSubsidy,
            project.disbursedAmount,
            project.milestonesCount,
            project.completedMilestones,
            project.isActive,
            project.createdAt
        );
    }
    
    /**
     * @dev Get milestone details
     */
    function getMilestone(string memory _projectId, uint8 _milestoneIndex) external view returns (
        uint256 subsidyAmount,
        bool isCompleted,
        bool isVerified,
        address verifiedBy,
        uint256 completedAt,
        string memory evidenceHash
    ) {
        require(projectExists[_projectId], "Project does not exist");
        require(_milestoneIndex < projects[_projectId].milestonesCount, "Invalid milestone index");
        
        Milestone memory milestone = milestones[_projectId][_milestoneIndex];
        return (
            milestone.subsidyAmount,
            milestone.isCompleted,
            milestone.isVerified,
            milestone.verifiedBy,
            milestone.completedAt,
            milestone.evidenceHash
        );
    }
    
    /**
     * @dev Deactivate a project
     */
    function deactivateProject(string memory _projectId) external onlyVerifier 
       projectMustExist(_projectId) {
        projects[_projectId].isActive = false;
    }
    
    /**
     * @dev Deposit funds to contract
     */
    function deposit() external payable onlyOwner {
        require(msg.value > 0, "Deposit amount must be greater than 0");
    }
    
    /**
     * @dev Withdraw funds from contract
     */
    function withdraw(uint256 _amount) external onlyOwner nonReentrant {
        require(_amount <= address(this).balance, "Insufficient balance");
        (bool success, ) = owner().call{value: _amount}("");
        require(success, "Withdrawal failed");
    }
    
    /**
     * @dev Get contract balance
     */
    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }
    
    /**
     * @dev Pause contract
     */
    function pause() external onlyOwner {
        _pause();
    }
    
    /**
     * @dev Unpause contract
     */
    function unpause() external onlyOwner {
        _unpause();
    }
    
    /**
     * @dev Emergency withdraw all funds
     */
    function emergencyWithdraw() external onlyOwner nonReentrant whenPaused {
        uint256 balance = address(this).balance;
        (bool success, ) = owner().call{value: balance}("");
        require(success, "Emergency withdrawal failed");
    }
    
    // Fallback function to receive Ether
    receive() external payable {}
}
