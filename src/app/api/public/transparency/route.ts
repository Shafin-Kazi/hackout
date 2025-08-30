import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/database';
import { ObjectId } from 'mongodb';

// GET /api/public/transparency - Public transparency dashboard data (no auth required)
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const metric = searchParams.get('metric') || 'overview';
        const timeframe = searchParams.get('timeframe') || '12months';
        const category = searchParams.get('category');

        const db = await getDatabase();

        // Calculate date range based on timeframe
        const now = new Date();
        let startDate = new Date();

        switch (timeframe) {
            case '1month':
                startDate.setMonth(now.getMonth() - 1);
                break;
            case '6months':
                startDate.setMonth(now.getMonth() - 6);
                break;
            case '12months':
                startDate.setFullYear(now.getFullYear() - 1);
                break;
            case 'all':
                startDate = new Date('2020-01-01');
                break;
            default:
                startDate.setFullYear(now.getFullYear() - 1);
        }

        let responseData: any = {};

        switch (metric) {
            case 'overview':
                responseData = await getOverviewMetrics(db, startDate, category);
                break;
            case 'projects':
                responseData = await getProjectMetrics(db, startDate, category);
                break;
            case 'subsidies':
                responseData = await getSubsidyMetrics(db, startDate, category);
                break;
            case 'environmental':
                responseData = await getEnvironmentalImpact(db, startDate, category);
                break;
            case 'geographic':
                responseData = await getGeographicData(db, startDate, category);
                break;
            case 'leaderboard':
                responseData = await getLeaderboardData(db, startDate, category);
                break;
            case 'realtime':
                responseData = await getRealtimeMetrics(db);
                break;
            default:
                responseData = await getOverviewMetrics(db, startDate, category);
        }

        // Add metadata
        responseData.metadata = {
            lastUpdated: new Date().toISOString(),
            timeframe,
            category,
            dataSource: 'Green Hydrogen Subsidy Platform',
            disclaimer: 'This data is provided for transparency purposes. All monetary amounts are in USD.',
        };

        return NextResponse.json(responseData);
    } catch (error) {
        console.error('Error fetching transparency data:', error);
        return NextResponse.json(
            { error: 'Failed to fetch transparency data' },
            { status: 500 }
        );
    }
}

/**
 * Get overview metrics for public dashboard
 */
async function getOverviewMetrics(db: any, startDate: Date, category?: string | null) {
    const matchStage: any = {
        createdAt: { $gte: startDate }
    };

    if (category) {
        matchStage.category = category;
    }

    const [
        totalProjects,
        totalSubsidyDisbursed,
        avgProcessingTime,
        successRate,
        categoryBreakdown,
        monthlyTrends
    ] = await Promise.all([
        // Total projects
        db.collection('projects').countDocuments(matchStage),

        // Total subsidy disbursed
        db.collection('subsidyRequests').aggregate([
            { $match: { ...matchStage, status: 'disbursed' } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]).toArray(),

        // Average processing time
        db.collection('subsidyRequests').aggregate([
            {
                $match: {
                    ...matchStage,
                    status: 'disbursed',
                    disbursedAt: { $exists: true }
                }
            },
            {
                $project: {
                    processingTime: {
                        $divide: [
                            { $subtract: ['$disbursedAt', '$createdAt'] },
                            1000 * 60 * 60 * 24 // Convert to days
                        ]
                    }
                }
            },
            { $group: { _id: null, avgTime: { $avg: '$processingTime' } } }
        ]).toArray(),

        // Success rate
        db.collection('subsidyRequests').aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]).toArray(),

        // Category breakdown
        db.collection('projects').aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: '$category',
                    count: { $sum: 1 },
                    totalSubsidy: { $sum: '$requestedSubsidy' }
                }
            },
            { $sort: { count: -1 } }
        ]).toArray(),

        // Monthly trends
        db.collection('projects').aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    projectCount: { $sum: 1 },
                    totalSubsidy: { $sum: '$requestedSubsidy' }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ]).toArray()
    ]);

    const totalSubsidyAmount = totalSubsidyDisbursed[0]?.total || 0;
    const avgProcessingDays = avgProcessingTime[0]?.avgTime || 0;

    // Calculate success rate
    const statusCounts = successRate.reduce((acc: any, item: any) => {
        acc[item._id] = item.count;
        return acc;
    }, {});

    const totalRequests = Object.values(statusCounts).reduce((sum: number, count: any) => sum + count, 0);
    const successfulRequests = (statusCounts['disbursed'] || 0);
    const calculatedSuccessRate = totalRequests > 0 ? (successfulRequests / totalRequests) * 100 : 0;

    return {
        overview: {
            totalProjects,
            totalSubsidyDisbursed: totalSubsidyAmount,
            avgProcessingTime: Math.round(avgProcessingDays),
            successRate: Math.round(calculatedSuccessRate),
            activeProjects: statusCounts['approved'] || 0,
            pendingRequests: statusCounts['pending'] || 0
        },
        categoryBreakdown,
        monthlyTrends: monthlyTrends.map((trend: any) => ({
            date: `${trend._id.year}-${trend._id.month.toString().padStart(2, '0')}`,
            projects: trend.projectCount,
            subsidy: trend.totalSubsidy
        })),
        statusDistribution: successRate
    };
}

/**
 * Get detailed project metrics
 */
async function getProjectMetrics(db: any, startDate: Date, category?: string | null) {
    const matchStage: any = {
        createdAt: { $gte: startDate }
    };

    if (category) {
        matchStage.category = category;
    }

    const [projectsByStatus, projectsByCategory, topProjects, innovationMetrics] = await Promise.all([
        // Projects by status
        db.collection('projects').aggregate([
            { $match: matchStage },
            { $group: { _id: '$status', count: { $sum: 1 } } }
        ]).toArray(),

        // Projects by category
        db.collection('projects').aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: '$category',
                    count: { $sum: 1 },
                    avgSubsidy: { $avg: '$requestedSubsidy' },
                    totalSubsidy: { $sum: '$requestedSubsidy' }
                }
            },
            { $sort: { count: -1 } }
        ]).toArray(),

        // Top projects by impact (public data only)
        db.collection('projects').aggregate([
            { $match: { ...matchStage, status: 'approved' } },
            {
                $project: {
                    title: 1,
                    category: 1,
                    requestedSubsidy: 1,
                    estimatedImpact: 1,
                    location: 1,
                    createdAt: 1
                }
            },
            { $sort: { requestedSubsidy: -1 } },
            { $limit: 10 }
        ]).toArray(),

        // Innovation metrics
        db.collection('sustainabilityAnalyses').aggregate([
            {
                $group: {
                    _id: null,
                    avgInnovationScore: { $avg: '$analysis.innovationScore' },
                    avgSustainabilityScore: { $avg: '$analysis.overallScore' },
                    totalProjects: { $sum: 1 }
                }
            }
        ]).toArray()
    ]);

    return {
        projectsByStatus,
        projectsByCategory,
        topProjects: topProjects.map(project => ({
            id: project._id.toString(),
            title: project.title,
            category: project.category,
            requestedSubsidy: project.requestedSubsidy,
            estimatedImpact: project.estimatedImpact,
            location: project.location?.city || 'Unknown',
            submittedAt: project.createdAt
        })),
        innovationMetrics: innovationMetrics[0] || {
            avgInnovationScore: 0,
            avgSustainabilityScore: 0,
            totalProjects: 0
        }
    };
}

/**
 * Get subsidy disbursement metrics
 */
async function getSubsidyMetrics(db: any, startDate: Date, category?: string | null) {
    const matchStage: any = {
        createdAt: { $gte: startDate }
    };

    const [
        disbursementsByMonth,
        disbursementsByCategory,
        averageAmounts,
        processingTimes
    ] = await Promise.all([
        // Monthly disbursements
        db.collection('subsidyRequests').aggregate([
            { $match: { ...matchStage, status: 'disbursed' } },
            {
                $group: {
                    _id: {
                        year: { $year: '$disbursedAt' },
                        month: { $month: '$disbursedAt' }
                    },
                    totalAmount: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ]).toArray(),

        // Disbursements by category (join with projects)
        db.collection('subsidyRequests').aggregate([
            { $match: { ...matchStage, status: 'disbursed' } },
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
                $group: {
                    _id: '$project.category',
                    totalAmount: { $sum: '$amount' },
                    count: { $sum: 1 },
                    avgAmount: { $avg: '$amount' }
                }
            }
        ]).toArray(),

        // Average amounts by milestone
        db.collection('subsidyRequests').aggregate([
            { $match: { ...matchStage, status: 'disbursed' } },
            {
                $group: {
                    _id: null,
                    avgAmount: { $avg: '$amount' },
                    minAmount: { $min: '$amount' },
                    maxAmount: { $max: '$amount' },
                    totalCount: { $sum: 1 }
                }
            }
        ]).toArray(),

        // Processing times
        db.collection('subsidyRequests').aggregate([
            {
                $match: {
                    ...matchStage,
                    status: 'disbursed',
                    disbursedAt: { $exists: true }
                }
            },
            {
                $project: {
                    processingDays: {
                        $divide: [
                            { $subtract: ['$disbursedAt', '$createdAt'] },
                            1000 * 60 * 60 * 24
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    avgProcessingTime: { $avg: '$processingDays' },
                    minProcessingTime: { $min: '$processingDays' },
                    maxProcessingTime: { $max: '$processingDays' }
                }
            }
        ]).toArray()
    ]);

    return {
        disbursementsByMonth: disbursementsByMonth.map(item => ({
            date: `${item._id.year}-${item._id.month.toString().padStart(2, '0')}`,
            amount: item.totalAmount,
            count: item.count
        })),
        disbursementsByCategory,
        averageAmounts: averageAmounts[0] || {
            avgAmount: 0,
            minAmount: 0,
            maxAmount: 0,
            totalCount: 0
        },
        processingTimes: processingTimes[0] || {
            avgProcessingTime: 0,
            minProcessingTime: 0,
            maxProcessingTime: 0
        }
    };
}

/**
 * Get environmental impact data
 */
async function getEnvironmentalImpact(db: any, startDate: Date, category?: string | null) {
    // This would integrate with sustainability analyses
    const [carbonReduction, environmentalScores] = await Promise.all([
        // Estimated carbon reduction from all projects
        db.collection('projects').aggregate([
            { $match: { createdAt: { $gte: startDate }, status: 'approved' } },
            {
                $group: {
                    _id: null,
                    totalCarbonReduction: { $sum: '$estimatedImpact.carbonReduction' },
                    totalProjects: { $sum: 1 },
                    avgCarbonReduction: { $avg: '$estimatedImpact.carbonReduction' }
                }
            }
        ]).toArray(),

        // Environmental scores from AI analysis
        db.collection('sustainabilityAnalyses').aggregate([
            { $match: { createdAt: { $gte: startDate } } },
            {
                $group: {
                    _id: null,
                    avgEnvironmentalScore: { $avg: '$analysis.environmentalImpactScore' },
                    avgOverallScore: { $avg: '$analysis.overallScore' },
                    totalAnalyses: { $sum: 1 }
                }
            }
        ]).toArray()
    ]);

    return {
        carbonReduction: carbonReduction[0] || {
            totalCarbonReduction: 0,
            totalProjects: 0,
            avgCarbonReduction: 0
        },
        environmentalScores: environmentalScores[0] || {
            avgEnvironmentalScore: 0,
            avgOverallScore: 0,
            totalAnalyses: 0
        },
        sustainabilityTrends: [] // Could be expanded with historical data
    };
}

/**
 * Get geographic distribution data
 */
async function getGeographicData(db: any, startDate: Date, category?: string | null) {
    const matchStage: any = {
        createdAt: { $gte: startDate }
    };

    if (category) {
        matchStage.category = category;
    }

    const [projectsByLocation, subsidyByRegion] = await Promise.all([
        // Projects by city/state
        db.collection('projects').aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: {
                        city: '$location.city',
                        state: '$location.state',
                        country: '$location.country'
                    },
                    count: { $sum: 1 },
                    totalSubsidy: { $sum: '$requestedSubsidy' }
                }
            },
            { $sort: { count: -1 } },
            { $limit: 20 }
        ]).toArray(),

        // Subsidy distribution by region
        db.collection('subsidyRequests').aggregate([
            { $match: { ...matchStage, status: 'disbursed' } },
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
                $group: {
                    _id: '$project.location.state',
                    totalDisbursed: { $sum: '$amount' },
                    projectCount: { $sum: 1 }
                }
            },
            { $sort: { totalDisbursed: -1 } }
        ]).toArray()
    ]);

    return {
        projectsByLocation: projectsByLocation.map(item => ({
            location: `${item._id.city || 'Unknown'}, ${item._id.state || 'Unknown'}`,
            country: item._id.country || 'Unknown',
            projectCount: item.count,
            totalSubsidy: item.totalSubsidy
        })),
        subsidyByRegion: subsidyByRegion.map(item => ({
            region: item._id || 'Unknown',
            totalDisbursed: item.totalDisbursed,
            projectCount: item.projectCount
        }))
    };
}

/**
 * Get leaderboard data
 */
async function getLeaderboardData(db: any, startDate: Date, category?: string | null) {
    const matchStage: any = {
        createdAt: { $gte: startDate }
    };

    const [topPerformingProjects, innovativeProjects] = await Promise.all([
        // Top performing projects by sustainability score
        db.collection('sustainabilityAnalyses').aggregate([
            { $match: { createdAt: { $gte: startDate } } },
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
                    projectTitle: '$project.title',
                    projectCategory: '$project.category',
                    overallScore: '$analysis.overallScore',
                    carbonReductionScore: '$analysis.carbonReductionScore',
                    innovationScore: '$analysis.innovationScore',
                    verificationStatus: '$analysis.verificationStatus'
                }
            },
            { $sort: { overallScore: -1 } },
            { $limit: 10 }
        ]).toArray(),

        // Most innovative projects
        db.collection('sustainabilityAnalyses').aggregate([
            { $match: { createdAt: { $gte: startDate } } },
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
                    projectTitle: '$project.title',
                    projectCategory: '$project.category',
                    innovationScore: '$analysis.innovationScore',
                    overallScore: '$analysis.overallScore'
                }
            },
            { $sort: { innovationScore: -1 } },
            { $limit: 10 }
        ]).toArray()
    ]);

    return {
        topPerformingProjects,
        innovativeProjects
    };
}

/**
 * Get real-time metrics
 */
async function getRealtimeMetrics(db: any) {
    const last24Hours = new Date();
    last24Hours.setHours(last24Hours.getHours() - 24);

    const [recentActivity, currentStats] = await Promise.all([
        // Recent activity (last 24 hours)
        db.collection('auditLogs').aggregate([
            { $match: { timestamp: { $gte: last24Hours } } },
            {
                $group: {
                    _id: '$action',
                    count: { $sum: 1 }
                }
            }
        ]).toArray(),

        // Current system statistics
        Promise.all([
            db.collection('projects').countDocuments({ status: 'pending' }),
            db.collection('subsidyRequests').countDocuments({ status: 'pending' }),
            db.collection('projects').countDocuments({ status: 'approved' }),
            db.collection('fraudAlerts').countDocuments({ status: 'active' })
        ])
    ]);

    return {
        recentActivity: recentActivity.reduce((acc, item) => {
            acc[item._id] = item.count;
            return acc;
        }, {}),
        currentStats: {
            pendingProjects: currentStats[0],
            pendingRequests: currentStats[1],
            activeProjects: currentStats[2],
            activeFraudAlerts: currentStats[3]
        },
        lastUpdated: new Date().toISOString()
    };
}
