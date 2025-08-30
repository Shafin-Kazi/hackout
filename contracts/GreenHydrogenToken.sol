// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title GreenHydrogenToken (GHT)
 * @dev ERC20 token for rewarding exceptional green hydrogen projects
 */
contract GreenHydrogenToken is ERC20, Ownable, ReentrancyGuard, Pausable {
    
    // Token configuration
    uint256 public constant INITIAL_SUPPLY = 1_000_000_000 * 10**18; // 1 billion tokens
    uint256 public constant MAX_SUPPLY = 10_000_000_000 * 10**18; // 10 billion tokens max
    
    // Reward tiers based on sustainability scores
    uint256 public constant BRONZE_THRESHOLD = 70; // 70-79 score
    uint256 public constant SILVER_THRESHOLD = 80; // 80-89 score  
    uint256 public constant GOLD_THRESHOLD = 90;   // 90+ score
    
    // Reward amounts (in tokens)
    uint256 public constant BRONZE_REWARD = 1000 * 10**18;
    uint256 public constant SILVER_REWARD = 2500 * 10**18;
    uint256 public constant GOLD_REWARD = 5000 * 10**18;
    
    // Performance bonus multipliers
    uint256 public constant CARBON_REDUCTION_BONUS = 500 * 10**18; // Per 100 tons CO2 reduced
    uint256 public constant INNOVATION_BONUS = 1000 * 10**18; // For innovative solutions
    uint256 public constant EARLY_ADOPTER_BONUS = 750 * 10**18; // For early participants
    
    // Structs
    struct ProjectReward {
        string projectId;
        address beneficiary;
        uint256 sustainabilityScore;
        uint256 baseReward;
        uint256 bonusReward;
        uint256 totalReward;
        uint256 carbonReduced; // in tons
        bool isInnovative;
        uint256 rewardedAt;
    }
    
    struct StakingInfo {
        uint256 stakedAmount;
        uint256 stakingStart;
        uint256 rewardsEarned;
        uint256 lastClaimTime;
    }
    
    // Mappings
    mapping(string => ProjectReward) public projectRewards;
    mapping(address => StakingInfo) public stakingInfo;
    mapping(address => bool) public authorizedRewarders;
    mapping(string => bool) public rewardedProjects;
    
    // Staking configuration
    uint256 public stakingAPY = 1200; // 12% APY (basis points)
    uint256 public minimumStakeAmount = 100 * 10**18; // 100 tokens minimum
    uint256 public stakingRewardPool;
    
    // Events
    event ProjectRewarded(
        string indexed projectId,
        address indexed beneficiary,
        uint256 sustainabilityScore,
        uint256 totalReward
    );
    
    event TokensStaked(address indexed staker, uint256 amount);
    event TokensUnstaked(address indexed staker, uint256 amount);
    event StakingRewardsClaimed(address indexed staker, uint256 rewards);
    event RewarderAdded(address indexed rewarder);
    event RewarderRemoved(address indexed rewarder);
    
    // Modifiers
    modifier onlyRewarder() {
        require(authorizedRewarders[msg.sender] || msg.sender == owner(), "Not authorized rewarder");
        _;
    }
    
    modifier projectNotRewarded(string memory _projectId) {
        require(!rewardedProjects[_projectId], "Project already rewarded");
        _;
    }
    
    constructor() ERC20("Green Hydrogen Token", "GHT") {
        _mint(msg.sender, INITIAL_SUPPLY);
        stakingRewardPool = INITIAL_SUPPLY / 10; // 10% for staking rewards
        authorizedRewarders[msg.sender] = true;
    }
    
    /**
     * @dev Add authorized rewarder (e.g., the main subsidy contract)
     */
    function addRewarder(address _rewarder) external onlyOwner {
        require(_rewarder != address(0), "Invalid rewarder address");
        authorizedRewarders[_rewarder] = true;
        emit RewarderAdded(_rewarder);
    }
    
    /**
     * @dev Remove authorized rewarder
     */
    function removeRewarder(address _rewarder) external onlyOwner {
        require(_rewarder != owner(), "Cannot remove owner");
        authorizedRewarders[_rewarder] = false;
        emit RewarderRemoved(_rewarder);
    }
    
    /**
     * @dev Reward a project based on sustainability performance
     */
    function rewardProject(
        string memory _projectId,
        address _beneficiary,
        uint256 _sustainabilityScore,
        uint256 _carbonReduced,
        bool _isInnovative
    ) external onlyRewarder whenNotPaused nonReentrant projectNotRewarded(_projectId) {
        require(_beneficiary != address(0), "Invalid beneficiary");
        require(_sustainabilityScore > 0 && _sustainabilityScore <= 100, "Invalid score");
        
        uint256 baseReward = calculateBaseReward(_sustainabilityScore);
        uint256 bonusReward = calculateBonusReward(_carbonReduced, _isInnovative);
        uint256 totalReward = baseReward + bonusReward;
        
        // Ensure we don't exceed max supply
        require(totalSupply() + totalReward <= MAX_SUPPLY, "Would exceed max supply");
        
        // Mint tokens to beneficiary
        _mint(_beneficiary, totalReward);
        
        // Record the reward
        projectRewards[_projectId] = ProjectReward({
            projectId: _projectId,
            beneficiary: _beneficiary,
            sustainabilityScore: _sustainabilityScore,
            baseReward: baseReward,
            bonusReward: bonusReward,
            totalReward: totalReward,
            carbonReduced: _carbonReduced,
            isInnovative: _isInnovative,
            rewardedAt: block.timestamp
        });
        
        rewardedProjects[_projectId] = true;
        
        emit ProjectRewarded(_projectId, _beneficiary, _sustainabilityScore, totalReward);
    }
    
    /**
     * @dev Calculate base reward based on sustainability score
     */
    function calculateBaseReward(uint256 _score) public pure returns (uint256) {
        if (_score >= GOLD_THRESHOLD) {
            return GOLD_REWARD;
        } else if (_score >= SILVER_THRESHOLD) {
            return SILVER_REWARD;
        } else if (_score >= BRONZE_THRESHOLD) {
            return BRONZE_REWARD;
        }
        return 0; // No reward for scores below 70
    }
    
    /**
     * @dev Calculate bonus rewards
     */
    function calculateBonusReward(uint256 _carbonReduced, bool _isInnovative) public pure returns (uint256) {
        uint256 bonus = 0;
        
        // Carbon reduction bonus (per 100 tons)
        bonus += (_carbonReduced / 100) * CARBON_REDUCTION_BONUS;
        
        // Innovation bonus
        if (_isInnovative) {
            bonus += INNOVATION_BONUS;
        }
        
        return bonus;
    }
    
    /**
     * @dev Stake tokens to earn additional rewards
     */
    function stakeTokens(uint256 _amount) external whenNotPaused nonReentrant {
        require(_amount >= minimumStakeAmount, "Below minimum stake amount");
        require(balanceOf(msg.sender) >= _amount, "Insufficient balance");
        
        // Claim pending rewards first
        if (stakingInfo[msg.sender].stakedAmount > 0) {
            claimStakingRewards();
        }
        
        // Transfer tokens to contract
        _transfer(msg.sender, address(this), _amount);
        
        // Update staking info
        stakingInfo[msg.sender].stakedAmount += _amount;
        stakingInfo[msg.sender].stakingStart = block.timestamp;
        stakingInfo[msg.sender].lastClaimTime = block.timestamp;
        
        emit TokensStaked(msg.sender, _amount);
    }
    
    /**
     * @dev Unstake tokens
     */
    function unstakeTokens(uint256 _amount) external nonReentrant {
        require(stakingInfo[msg.sender].stakedAmount >= _amount, "Insufficient staked amount");
        
        // Claim rewards first
        claimStakingRewards();
        
        // Update staking info
        stakingInfo[msg.sender].stakedAmount -= _amount;
        
        // Transfer tokens back
        _transfer(address(this), msg.sender, _amount);
        
        emit TokensUnstaked(msg.sender, _amount);
    }
    
    /**
     * @dev Calculate pending staking rewards
     */
    function calculateStakingRewards(address _staker) public view returns (uint256) {
        StakingInfo memory info = stakingInfo[_staker];
        if (info.stakedAmount == 0) return 0;
        
        uint256 stakingDuration = block.timestamp - info.lastClaimTime;
        uint256 annualReward = (info.stakedAmount * stakingAPY) / 10000;
        uint256 reward = (annualReward * stakingDuration) / 365 days;
        
        return reward;
    }
    
    /**
     * @dev Claim staking rewards
     */
    function claimStakingRewards() public nonReentrant {
        uint256 rewards = calculateStakingRewards(msg.sender);
        require(rewards > 0, "No rewards to claim");
        require(stakingRewardPool >= rewards, "Insufficient reward pool");
        
        stakingRewardPool -= rewards;
        stakingInfo[msg.sender].rewardsEarned += rewards;
        stakingInfo[msg.sender].lastClaimTime = block.timestamp;
        
        _transfer(address(this), msg.sender, rewards);
        
        emit StakingRewardsClaimed(msg.sender, rewards);
    }
    
    /**
     * @dev Get project reward details
     */
    function getProjectReward(string memory _projectId) external view returns (
        address beneficiary,
        uint256 sustainabilityScore,
        uint256 baseReward,
        uint256 bonusReward,
        uint256 totalReward,
        uint256 carbonReduced,
        bool isInnovative,
        uint256 rewardedAt
    ) {
        ProjectReward memory reward = projectRewards[_projectId];
        return (
            reward.beneficiary,
            reward.sustainabilityScore,
            reward.baseReward,
            reward.bonusReward,
            reward.totalReward,
            reward.carbonReduced,
            reward.isInnovative,
            reward.rewardedAt
        );
    }
    
    /**
     * @dev Emergency functions
     */
    function pause() external onlyOwner {
        _pause();
    }
    
    function unpause() external onlyOwner {
        _unpause();
    }
    
    /**
     * @dev Update staking APY
     */
    function updateStakingAPY(uint256 _newAPY) external onlyOwner {
        require(_newAPY <= 5000, "APY too high"); // Max 50%
        stakingAPY = _newAPY;
    }
    
    /**
     * @dev Add tokens to staking reward pool
     */
    function addToStakingPool(uint256 _amount) external onlyOwner {
        require(balanceOf(msg.sender) >= _amount, "Insufficient balance");
        _transfer(msg.sender, address(this), _amount);
        stakingRewardPool += _amount;
    }
}
