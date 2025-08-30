import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { greenTokenService } from '@/lib/greenTokenService';
import { getDatabase } from '@/lib/database';
import { ObjectId } from 'mongodb';

// GET /api/tokens/balance - Get user's token balance and staking info
export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const userAddress = searchParams.get('address');

        const db = await getDatabase();
        const user = await db.collection('users').findOne({
            _id: new ObjectId(session.user.id),
        });

        if (!user) {
            return NextResponse.json(
                { error: 'User not found' },
                { status: 404 }
            );
        }

        const walletAddress = userAddress || user.walletAddress;

        if (!walletAddress) {
            return NextResponse.json({
                balance: 0,
                stakingPosition: null,
                rewardHistory: [],
                message: 'Wallet address not configured',
            });
        }

        // Get token balance and staking information
        const [balance, stakingPosition, rewardHistory] = await Promise.all([
            greenTokenService.getTokenBalance(walletAddress),
            greenTokenService.getStakingPosition(walletAddress),
            db.collection('tokenRewards')
                .find({ beneficiaryAddress: walletAddress })
                .sort({ createdAt: -1 })
                .limit(10)
                .toArray(),
        ]);

        return NextResponse.json({
            balance,
            stakingPosition,
            rewardHistory: rewardHistory.map(reward => ({
                projectId: reward.projectId,
                amount: reward.totalReward,
                sustainabilityScore: reward.sustainabilityScore,
                isInnovative: reward.isInnovative,
                carbonReduced: reward.carbonReduced,
                status: reward.status,
                transactionHash: reward.transactionHash,
                createdAt: reward.createdAt,
            })),
            walletAddress,
        });
    } catch (error) {
        console.error('Error fetching token balance:', error);
        return NextResponse.json(
            { error: 'Failed to fetch token balance' },
            { status: 500 }
        );
    }
}

// POST /api/tokens/stake - Stake tokens for additional rewards
export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { amount, action } = await request.json();

        if (!amount || amount <= 0) {
            return NextResponse.json(
                { error: 'Valid amount is required' },
                { status: 400 }
            );
        }

        if (!['stake', 'unstake'].includes(action)) {
            return NextResponse.json(
                { error: 'Invalid action. Must be "stake" or "unstake"' },
                { status: 400 }
            );
        }

        const db = await getDatabase();
        const user = await db.collection('users').findOne({
            _id: new ObjectId(session.user.id),
        });

        if (!user?.walletAddress) {
            return NextResponse.json(
                { error: 'Wallet address not configured' },
                { status: 400 }
            );
        }

        let transactionHash: string;

        if (action === 'stake') {
            transactionHash = await greenTokenService.stakeTokens(user.walletAddress, amount);
        } else {
            // For unstaking, we would need a different method
            throw new Error('Unstaking not yet implemented in this endpoint');
        }

        // Create audit log
        await db.collection('auditLogs').insertOne({
            userId: new ObjectId(session.user.id),
            action: 'stake',
            entityType: 'token',
            entityId: null,
            details: {
                amount,
                action,
                walletAddress: user.walletAddress,
                transactionHash,
            },
            ipAddress: request.headers.get('x-forwarded-for') ||
                request.headers.get('x-real-ip') || 'unknown',
            userAgent: request.headers.get('user-agent') || 'unknown',
            timestamp: new Date(),
        });

        return NextResponse.json({
            success: true,
            transactionHash,
            amount,
            action,
        });
    } catch (error) {
        console.error('Error staking tokens:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to stake tokens' },
            { status: 500 }
        );
    }
}
