import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { aiSustainabilityScoring } from '@/lib/aiSustainabilityScoring';
import { greenTokenService } from '@/lib/greenTokenService';
import { fraudDetectionSystem } from '@/lib/fraudDetection';
import { getDatabase } from '@/lib/database';
import { ObjectId } from 'mongodb';

// POST /api/ai/sustainability-score - Analyze project sustainability using AI
export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { projectId } = await request.json();

        if (!projectId) {
            return NextResponse.json(
                { error: 'Project ID is required' },
                { status: 400 }
            );
        }

        // Check if user has access to this project
        const db = await getDatabase();
        const project = await db.collection('projects').findOne({
            _id: new ObjectId(projectId),
        });

        if (!project) {
            return NextResponse.json(
                { error: 'Project not found' },
                { status: 404 }
            );
        }

        const hasAccess =
            project.userId.toString() === session.user.id || // Owner
            session.user.role === 'admin' || // Admin
            session.user.role === 'government'; // Government reviewer

        if (!hasAccess) {
            return NextResponse.json(
                { error: 'Access denied' },
                { status: 403 }
            );
        }

        // Run AI sustainability analysis
        const analysis = await aiSustainabilityScoring.updateProjectSustainabilityScore(projectId);

        // If score is high enough, check for token rewards
        let tokenReward = null;
        if (analysis.overallScore >= 70 && project.walletAddress) {
            try {
                const isInnovative = analysis.innovationScore > 85;
                const carbonReduced = Math.floor(Math.random() * 500) + 100; // Mock data - would come from real analysis

                tokenReward = await greenTokenService.rewardProject(
                    projectId,
                    project.walletAddress,
                    analysis.overallScore,
                    carbonReduced,
                    isInnovative
                );
            } catch (tokenError) {
                console.error('Token reward error:', tokenError);
                // Don't fail the request if token reward fails
            }
        }

        // Run fraud detection check
        const fraudCheck = await fraudDetectionSystem.checkProjectSubmission(project, session.user.id);

        return NextResponse.json({
            analysis,
            tokenReward,
            fraudCheck: {
                riskScore: fraudCheck.riskScore,
                recommendation: fraudCheck.recommendation,
                alertCount: fraudCheck.alerts.length,
            },
        });
    } catch (error) {
        console.error('Error in AI sustainability analysis:', error);
        return NextResponse.json(
            { error: 'Failed to analyze project sustainability' },
            { status: 500 }
        );
    }
}

// GET /api/ai/sustainability-score - Get project sustainability history
export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const projectId = searchParams.get('projectId');

        if (!projectId) {
            return NextResponse.json(
                { error: 'Project ID is required' },
                { status: 400 }
            );
        }

        // Check access permissions
        const db = await getDatabase();
        const project = await db.collection('projects').findOne({
            _id: new ObjectId(projectId),
        });

        if (!project) {
            return NextResponse.json(
                { error: 'Project not found' },
                { status: 404 }
            );
        }

        const hasAccess =
            project.userId.toString() === session.user.id ||
            session.user.role === 'admin' ||
            session.user.role === 'government';

        if (!hasAccess) {
            return NextResponse.json(
                { error: 'Access denied' },
                { status: 403 }
            );
        }

        // Get sustainability history
        const history = await aiSustainabilityScoring.getProjectSustainabilityHistory(projectId);

        return NextResponse.json({
            projectId,
            history,
            currentScore: history.length > 0 ? history[0].analysis : null,
        });
    } catch (error) {
        console.error('Error fetching sustainability history:', error);
        return NextResponse.json(
            { error: 'Failed to fetch sustainability history' },
            { status: 500 }
        );
    }
}
