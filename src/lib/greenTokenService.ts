import { ethers } from 'ethers';
import { getDatabase } from './database';
import { ObjectId } from 'mongodb';

interface TokenReward {
    projectId: string;
    beneficiaryAddress: string;
    sustainabilityScore: number;
    carbonReduced: number;
    isInnovative: boolean;
    baseReward: number;
    bonusReward: number;
    totalReward: number;
    transactionHash?: string;
    status: 'pending' | 'completed' | 'failed';
}

interface StakingPosition {
    userAddress: string;
    stakedAmount: number;
    stakingStart: Date;
    lastClaimTime: Date;
    totalRewardsEarned: number;
    pendingRewards: number;
}

// Green Hydrogen Token ABI (simplified for key functions)
const GREEN_TOKEN_ABI = [
    "function rewardProject(string projectId, address beneficiary, uint256 sustainabilityScore, uint256 carbonReduced, bool isInnovative) external",
    "function calculateBaseReward(uint256 score) public pure returns (uint256)",
    "function calculateBonusReward(uint256 carbonReduced, bool isInnovative) public pure returns (uint256)",
    "function getProjectReward(string projectId) external view returns (address, uint256, uint256, uint256, uint256, uint256, bool, uint256)",
    "function stakeTokens(uint256 amount) external",
    "function unstakeTokens(uint256 amount) external",
    "function calculateStakingRewards(address staker) public view returns (uint256)",
    "function claimStakingRewards() public",
    "function balanceOf(address account) public view returns (uint256)",
    "function transfer(address to, uint256 amount) public returns (bool)",
    "function totalSupply() public view returns (uint256)",
    "event ProjectRewarded(string indexed projectId, address indexed beneficiary, uint256 sustainabilityScore, uint256 totalReward)",
    "event TokensStaked(address indexed staker, uint256 amount)",
    "event TokensUnstaked(address indexed staker, uint256 amount)"
];

class GreenTokenService {
    private provider: ethers.JsonRpcProvider;
    private contract: ethers.Contract;
    private wallet: ethers.Wallet | null = null;

    constructor() {
        if (!process.env.ETHEREUM_RPC_URL) {
            throw new Error('ETHEREUM_RPC_URL is required');
        }

        this.provider = new ethers.JsonRpcProvider(process.env.ETHEREUM_RPC_URL);

        if (!process.env.GREEN_TOKEN_CONTRACT_ADDRESS) {
            throw new Error('GREEN_TOKEN_CONTRACT_ADDRESS is required');
        }

        this.contract = new ethers.Contract(
            process.env.GREEN_TOKEN_CONTRACT_ADDRESS,
            GREEN_TOKEN_ABI,
            this.provider
        );

        // Initialize wallet if private key is provided
        if (process.env.ETHEREUM_PRIVATE_KEY) {
            this.wallet = new ethers.Wallet(process.env.ETHEREUM_PRIVATE_KEY, this.provider);
            this.contract = new ethers.Contract(
                process.env.GREEN_TOKEN_CONTRACT_ADDRESS,
                GREEN_TOKEN_ABI,
                this.wallet
            );
        }
    }

    /**
     * Calculate token rewards based on sustainability score
     */
    async calculateTokenReward(
        sustainabilityScore: number,
        carbonReduced: number,
        isInnovative: boolean
    ): Promise<{ baseReward: number; bonusReward: number; totalReward: number }> {
        try {
            // Get rewards from smart contract
            const baseRewardBigInt = await this.contract.calculateBaseReward(sustainabilityScore);
            const bonusRewardBigInt = await this.contract.calculateBonusReward(carbonReduced, isInnovative);

            const baseReward = Number(ethers.formatEther(baseRewardBigInt));
            const bonusReward = Number(ethers.formatEther(bonusRewardBigInt));
            const totalReward = baseReward + bonusReward;

            return { baseReward, bonusReward, totalReward };
        } catch (error) {
            console.error('Error calculating token reward:', error);

            // Fallback calculation
            let baseReward = 0;
            if (sustainabilityScore >= 90) baseReward = 5000;
            else if (sustainabilityScore >= 80) baseReward = 2500;
            else if (sustainabilityScore >= 70) baseReward = 1000;

            const carbonBonus = Math.floor(carbonReduced / 100) * 500;
            const innovationBonus = isInnovative ? 1000 : 0;
            const bonusReward = carbonBonus + innovationBonus;

            return { baseReward, bonusReward, totalReward: baseReward + bonusReward };
        }
    }

    /**
     * Reward a project with green tokens
     */
    async rewardProject(
        projectId: string,
        beneficiaryAddress: string,
        sustainabilityScore: number,
        carbonReduced: number,
        isInnovative: boolean
    ): Promise<TokenReward> {
        if (!this.wallet) {
            throw new Error('Wallet not configured for token rewards');
        }

        const db = await getDatabase();

        try {
            // Calculate rewards
            const { baseReward, bonusReward, totalReward } = await this.calculateTokenReward(
                sustainabilityScore,
                carbonReduced,
                isInnovative
            );

            // Create token reward record
            const tokenReward: TokenReward = {
                projectId,
                beneficiaryAddress,
                sustainabilityScore,
                carbonReduced,
                isInnovative,
                baseReward,
                bonusReward,
                totalReward,
                status: 'pending',
            };

            // Store in database first
            const rewardResult = await db.collection('tokenRewards').insertOne({
                ...tokenReward,
                createdAt: new Date(),
                updatedAt: new Date(),
            });

            try {
                // Execute smart contract transaction
                const tx = await this.contract.rewardProject(
                    projectId,
                    beneficiaryAddress,
                    sustainabilityScore,
                    carbonReduced,
                    isInnovative
                );

                // Wait for transaction confirmation
                const receipt = await tx.wait();

                // Update record with transaction hash and success status
                await db.collection('tokenRewards').updateOne(
                    { _id: rewardResult.insertedId },
                    {
                        $set: {
                            transactionHash: receipt.hash,
                            status: 'completed',
                            updatedAt: new Date(),
                        },
                    }
                );

                tokenReward.transactionHash = receipt.hash;
                tokenReward.status = 'completed';

                // Create audit log
                await db.collection('auditLogs').insertOne({
                    userId: null,
                    action: 'reward',
                    entityType: 'token',
                    entityId: new ObjectId(projectId),
                    details: {
                        beneficiaryAddress,
                        sustainabilityScore,
                        totalReward,
                        transactionHash: receipt.hash,
                    },
                    ipAddress: 'system',
                    userAgent: 'blockchain-service',
                    timestamp: new Date(),
                });

                return tokenReward;
            } catch (contractError) {
                console.error('Smart contract error:', contractError);

                // Update record with failed status
                await db.collection('tokenRewards').updateOne(
                    { _id: rewardResult.insertedId },
                    {
                        $set: {
                            status: 'failed',
                            error: contractError instanceof Error ? contractError.message : 'Contract error',
                            updatedAt: new Date(),
                        },
                    }
                );

                tokenReward.status = 'failed';
                return tokenReward;
            }
        } catch (error) {
            console.error('Error rewarding project:', error);
            throw error;
        }
    }

    /**
     * Get project token reward details
     */
    async getProjectReward(projectId: string): Promise<any | null> {
        try {
            const rewardData = await this.contract.getProjectReward(projectId);

            if (rewardData[0] === ethers.ZeroAddress) {
                return null; // Project not rewarded yet
            }

            return {
                beneficiary: rewardData[0],
                sustainabilityScore: Number(rewardData[1]),
                baseReward: Number(ethers.formatEther(rewardData[2])),
                bonusReward: Number(ethers.formatEther(rewardData[3])),
                totalReward: Number(ethers.formatEther(rewardData[4])),
                carbonReduced: Number(rewardData[5]),
                isInnovative: rewardData[6],
                rewardedAt: new Date(Number(rewardData[7]) * 1000),
            };
        } catch (error) {
            console.error('Error getting project reward:', error);
            return null;
        }
    }

    /**
     * Get user's token balance
     */
    async getTokenBalance(address: string): Promise<number> {
        try {
            const balance = await this.contract.balanceOf(address);
            return Number(ethers.formatEther(balance));
        } catch (error) {
            console.error('Error getting token balance:', error);
            return 0;
        }
    }

    /**
     * Stake tokens for additional rewards
     */
    async stakeTokens(userAddress: string, amount: number): Promise<string> {
        if (!this.wallet) {
            throw new Error('Wallet not configured for staking');
        }

        try {
            const amountWei = ethers.parseEther(amount.toString());
            const tx = await this.contract.stakeTokens(amountWei);
            const receipt = await tx.wait();

            // Store staking record
            const db = await getDatabase();
            await db.collection('tokenStaking').insertOne({
                userAddress,
                amount,
                transactionHash: receipt.hash,
                action: 'stake',
                createdAt: new Date(),
            });

            return receipt.hash;
        } catch (error) {
            console.error('Error staking tokens:', error);
            throw error;
        }
    }

    /**
     * Calculate pending staking rewards
     */
    async calculateStakingRewards(userAddress: string): Promise<number> {
        try {
            const rewards = await this.contract.calculateStakingRewards(userAddress);
            return Number(ethers.formatEther(rewards));
        } catch (error) {
            console.error('Error calculating staking rewards:', error);
            return 0;
        }
    }

    /**
     * Get user's staking position
     */
    async getStakingPosition(userAddress: string): Promise<StakingPosition | null> {
        try {
            const db = await getDatabase();

            // Get staking history from database
            const stakingHistory = await db.collection('tokenStaking')
                .find({ userAddress })
                .sort({ createdAt: -1 })
                .toArray();

            if (stakingHistory.length === 0) {
                return null;
            }

            // Calculate current position
            let stakedAmount = 0;
            let stakingStart = stakingHistory[stakingHistory.length - 1].createdAt;
            let totalRewardsEarned = 0;

            stakingHistory.forEach(stake => {
                if (stake.action === 'stake') {
                    stakedAmount += stake.amount;
                } else if (stake.action === 'unstake') {
                    stakedAmount -= stake.amount;
                } else if (stake.action === 'claim') {
                    totalRewardsEarned += stake.amount;
                }
            });

            const pendingRewards = await this.calculateStakingRewards(userAddress);

            return {
                userAddress,
                stakedAmount,
                stakingStart,
                lastClaimTime: stakingHistory[0].createdAt,
                totalRewardsEarned,
                pendingRewards,
            };
        } catch (error) {
            console.error('Error getting staking position:', error);
            return null;
        }
    }

    /**
     * Get token statistics
     */
    async getTokenStatistics(): Promise<any> {
        try {
            const db = await getDatabase();

            // Get on-chain data
            const totalSupply = await this.contract.totalSupply();

            // Get database statistics
            const [totalRewards, uniqueBeneficiaries, averageScore] = await Promise.all([
                db.collection('tokenRewards').aggregate([
                    { $group: { _id: null, total: { $sum: '$totalReward' } } }
                ]).toArray(),
                db.collection('tokenRewards').distinct('beneficiaryAddress'),
                db.collection('tokenRewards').aggregate([
                    { $group: { _id: null, avgScore: { $avg: '$sustainabilityScore' } } }
                ]).toArray(),
            ]);

            return {
                totalSupply: Number(ethers.formatEther(totalSupply)),
                totalRewardsDistributed: totalRewards[0]?.total || 0,
                uniqueBeneficiaries: uniqueBeneficiaries.length,
                averageSustainabilityScore: averageScore[0]?.avgScore || 0,
                contractAddress: process.env.GREEN_TOKEN_CONTRACT_ADDRESS,
            };
        } catch (error) {
            console.error('Error getting token statistics:', error);
            return {
                totalSupply: 0,
                totalRewardsDistributed: 0,
                uniqueBeneficiaries: 0,
                averageSustainabilityScore: 0,
                contractAddress: process.env.GREEN_TOKEN_CONTRACT_ADDRESS,
            };
        }
    }

    /**
     * Get leaderboard of top performing projects
     */
    async getTokenLeaderboard(limit: number = 10): Promise<any[]> {
        try {
            const db = await getDatabase();

            return await db.collection('tokenRewards')
                .aggregate([
                    { $match: { status: 'completed' } },
                    {
                        $lookup: {
                            from: 'projects',
                            localField: 'projectId',
                            foreignField: '_id',
                            as: 'project'
                        }
                    },
                    { $unwind: '$project' },
                    {
                        $project: {
                            projectId: 1,
                            projectTitle: '$project.title',
                            beneficiaryAddress: 1,
                            sustainabilityScore: 1,
                            totalReward: 1,
                            carbonReduced: 1,
                            isInnovative: 1,
                            createdAt: 1,
                        }
                    },
                    { $sort: { sustainabilityScore: -1, totalReward: -1 } },
                    { $limit: limit }
                ])
                .toArray();
        } catch (error) {
            console.error('Error getting token leaderboard:', error);
            return [];
        }
    }
}

export const greenTokenService = new GreenTokenService();
