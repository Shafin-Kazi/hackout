import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { fraudDetectionSystem } from '@/lib/fraudDetection';
import { getDatabase } from '@/lib/database';
import { ObjectId } from 'mongodb';

// GET /api/fraud/alerts - Get fraud alerts (government and admin only)
export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Only government and admin users can view fraud alerts
        if (session.user.role !== 'government' && session.user.role !== 'admin') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { searchParams } = new URL(request.url);
        const limit = parseInt(searchParams.get('limit') || '50');
        const severity = searchParams.get('severity');
        const status = searchParams.get('status');

        // Get active alerts
        let alerts = await fraudDetectionSystem.getActiveAlerts(limit);

        // Filter by severity if specified
        if (severity) {
            alerts = alerts.filter(alert => alert.severity === severity);
        }

        // Filter by status if specified
        if (status) {
            alerts = alerts.filter(alert => alert.status === status);
        }

        // Get fraud statistics
        const statistics = await fraudDetectionSystem.getFraudStatistics();

        return NextResponse.json({
            alerts,
            statistics,
            totalAlerts: alerts.length,
        });
    } catch (error) {
        console.error('Error fetching fraud alerts:', error);
        return NextResponse.json(
            { error: 'Failed to fetch fraud alerts' },
            { status: 500 }
        );
    }
}

// POST /api/fraud/analyze - Run fraud analysis on specific user or project
export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        if (session.user.role !== 'government' && session.user.role !== 'admin') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { userId, projectId, analysisType } = await request.json();

        if (!userId && !projectId) {
            return NextResponse.json(
                { error: 'Either userId or projectId is required' },
                { status: 400 }
            );
        }

        let alerts: any[] = [];
        const db = await getDatabase();

        if (userId) {
            // Analyze specific user
            alerts = await fraudDetectionSystem.analyzeUserBehavior(userId);

            // Create audit log
            await db.collection('auditLogs').insertOne({
                userId: new ObjectId(session.user.id),
                action: 'analyze',
                entityType: 'user',
                entityId: new ObjectId(userId),
                details: {
                    analysisType: 'fraud_detection',
                    alertsGenerated: alerts.length,
                    triggeredBy: session.user.id,
                },
                ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
                userAgent: request.headers.get('user-agent') || 'unknown',
                timestamp: new Date(),
            });
        }

        if (projectId) {
            // Get project and analyze its owner
            const project = await db.collection('projects').findOne({
                _id: new ObjectId(projectId),
            });

            if (!project) {
                return NextResponse.json(
                    { error: 'Project not found' },
                    { status: 404 }
                );
            }

            const projectAlerts = await fraudDetectionSystem.analyzeUserBehavior(
                project.userId.toString()
            );
            alerts.push(...projectAlerts);

            // Also run project-specific fraud check
            const fraudCheck = await fraudDetectionSystem.checkProjectSubmission(
                project,
                project.userId.toString()
            );

            // Create audit log
            await db.collection('auditLogs').insertOne({
                userId: new ObjectId(session.user.id),
                action: 'analyze',
                entityType: 'project',
                entityId: new ObjectId(projectId),
                details: {
                    analysisType: 'fraud_detection',
                    riskScore: fraudCheck.riskScore,
                    recommendation: fraudCheck.recommendation,
                    alertsGenerated: alerts.length,
                    triggeredBy: session.user.id,
                },
                ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
                userAgent: request.headers.get('user-agent') || 'unknown',
                timestamp: new Date(),
            });
        }

        return NextResponse.json({
            alerts,
            analysisCompleted: true,
            analysisType: analysisType || 'standard',
            analyzedAt: new Date().toISOString(),
        });
    } catch (error) {
        console.error('Error running fraud analysis:', error);
        return NextResponse.json(
            { error: 'Failed to run fraud analysis' },
            { status: 500 }
        );
    }
}

// PUT /api/fraud/alerts - Update alert status (investigate, resolve, etc.)
export async function PUT(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        if (session.user.role !== 'government' && session.user.role !== 'admin') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { alertId, status, notes } = await request.json();

        if (!alertId || !status) {
            return NextResponse.json(
                { error: 'Alert ID and status are required' },
                { status: 400 }
            );
        }

        const validStatuses = ['active', 'investigating', 'resolved', 'false_positive'];
        if (!validStatuses.includes(status)) {
            return NextResponse.json(
                { error: 'Invalid status' },
                { status: 400 }
            );
        }

        const success = await fraudDetectionSystem.updateAlertStatus(
            alertId,
            status,
            session.user.id,
            notes
        );

        if (!success) {
            return NextResponse.json(
                { error: 'Failed to update alert' },
                { status: 404 }
            );
        }

        // Create audit log
        const db = await getDatabase();
        await db.collection('auditLogs').insertOne({
            userId: new ObjectId(session.user.id),
            action: 'update',
            entityType: 'fraudAlert',
            entityId: new ObjectId(alertId),
            details: {
                newStatus: status,
                notes: notes || null,
                investigator: session.user.id,
            },
            ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
            userAgent: request.headers.get('user-agent') || 'unknown',
            timestamp: new Date(),
        });

        return NextResponse.json({
            success: true,
            alertId,
            newStatus: status,
            updatedBy: session.user.id,
        });
    } catch (error) {
        console.error('Error updating fraud alert:', error);
        return NextResponse.json(
            { error: 'Failed to update fraud alert' },
            { status: 500 }
        );
    }
}
