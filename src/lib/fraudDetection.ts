import { getDatabase } from './database';
import { ObjectId } from 'mongodb';
import { GoogleGenerativeAI } from '@google/generative-ai';

interface FraudAlert {
    id: string;
    projectId?: string;
    userId?: string;
    alertType: 'duplicate_request' | 'suspicious_pattern' | 'document_inconsistency' | 'behavioral_anomaly' | 'location_mismatch';
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    evidenceData: any;
    status: 'active' | 'investigating' | 'resolved' | 'false_positive';
    detectedAt: Date;
    investigatedBy?: string;
    resolutionNotes?: string;
    riskScore: number; // 0-100
}

interface FraudPattern {
    userId: string;
    projectCount: number;
    averageTimeBetweenSubmissions: number; // in hours
    duplicateDocuments: number;
    suspiciousLocations: string[];
    unusualRequestAmounts: number[];
    failedVerifications: number;
    accountAge: number; // in days
}

interface BehavioralMetrics {
    loginFrequency: number;
    sessionDuration: number;
    documentsUploadedPerSession: number;
    requestSubmissionPattern: string;
    ipAddressChanges: number;
    deviceFingerprints: string[];
}

class FraudDetectionSystem {
    private genAI?: GoogleGenerativeAI;
    private model?: any;

    constructor() {
        if (process.env.GEMINI_API_KEY) {
            this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            this.model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });
        }
    }

    /**
     * Analyze user behavior for fraud indicators
     */
    async analyzeUserBehavior(userId: string): Promise<FraudAlert[]> {
        const db = await getDatabase();
        const alerts: FraudAlert[] = [];

        try {
            // Gather user activity data
            const [user, projects, subsidyRequests, auditLogs, documents] = await Promise.all([
                db.collection('users').findOne({ _id: new ObjectId(userId) }),
                db.collection('projects').find({ userId: new ObjectId(userId) }).toArray(),
                db.collection('subsidyRequests').find({ userId: new ObjectId(userId) }).toArray(),
                db.collection('auditLogs').find({ userId: new ObjectId(userId) }).sort({ timestamp: -1 }).limit(100).toArray(),
                db.collection('documents').find({ uploadedBy: new ObjectId(userId) }).toArray(),
            ]);

            if (!user) {
                throw new Error('User not found');
            }

            // Calculate behavioral metrics
            const behavioralMetrics = this.calculateBehavioralMetrics(auditLogs);

            // Check for duplicate requests
            const duplicateAlerts = await this.checkDuplicateRequests(userId, projects, subsidyRequests);
            alerts.push(...duplicateAlerts);

            // Check for suspicious patterns
            const patternAlerts = await this.checkSuspiciousPatterns(userId, behavioralMetrics, projects);
            alerts.push(...patternAlerts);

            // Check document consistency
            const documentAlerts = await this.checkDocumentConsistency(userId, documents);
            alerts.push(...documentAlerts);

            // Check behavioral anomalies
            const behavioralAlerts = await this.checkBehavioralAnomalies(userId, behavioralMetrics);
            alerts.push(...behavioralAlerts);

            // Store alerts in database
            for (const alert of alerts) {
                await this.storeAlert(alert);
            }

            return alerts;
        } catch (error) {
            console.error('Error analyzing user behavior:', error);
            return [];
        }
    }

    /**
     * Check for duplicate subsidy requests
     */
    private async checkDuplicateRequests(
        userId: string,
        projects: any[],
        subsidyRequests: any[]
    ): Promise<FraudAlert[]> {
        const alerts: FraudAlert[] = [];
        const db = await getDatabase();

        // Check for duplicate project submissions
        const projectTitles = projects.map(p => p.title.toLowerCase().trim());
        const duplicateTitles = projectTitles.filter((title, index) =>
            projectTitles.indexOf(title) !== index
        );

        if (duplicateTitles.length > 0) {
            alerts.push({
                id: new ObjectId().toString(),
                projectId: undefined,
                userId,
                alertType: 'duplicate_request',
                severity: 'high',
                description: `User has submitted ${duplicateTitles.length} projects with duplicate titles`,
                evidenceData: { duplicateTitles },
                status: 'active',
                detectedAt: new Date(),
                riskScore: 85,
            });
        }

        // Check for rapid-fire submissions
        const recentRequests = subsidyRequests.filter(req =>
            new Date().getTime() - new Date(req.createdAt).getTime() < 24 * 60 * 60 * 1000 // Last 24 hours
        );

        if (recentRequests.length > 5) {
            alerts.push({
                id: new ObjectId().toString(),
                projectId: undefined,
                userId,
                alertType: 'suspicious_pattern',
                severity: 'medium',
                description: `Unusual submission frequency: ${recentRequests.length} requests in 24 hours`,
                evidenceData: { requestCount: recentRequests.length, timeframe: '24 hours' },
                status: 'active',
                detectedAt: new Date(),
                riskScore: 70,
            });
        }

        // Check for cross-user duplicate projects (global check)
        for (const project of projects) {
            const similarProjects = await db.collection('projects')
                .find({
                    $and: [
                        { userId: { $ne: new ObjectId(userId) } },
                        { $text: { $search: project.title } }
                    ]
                })
                .toArray();

            if (similarProjects.length > 0) {
                alerts.push({
                    id: new ObjectId().toString(),
                    projectId: project._id.toString(),
                    userId,
                    alertType: 'duplicate_request',
                    severity: 'critical',
                    description: `Project "${project.title}" appears similar to existing projects by other users`,
                    evidenceData: {
                        similarProjectIds: similarProjects.map(p => p._id.toString()),
                        similarityScore: 0.8
                    },
                    status: 'active',
                    detectedAt: new Date(),
                    riskScore: 95,
                });
            }
        }

        return alerts;
    }

    /**
     * Check for suspicious behavioral patterns
     */
    private async checkSuspiciousPatterns(
        userId: string,
        metrics: BehavioralMetrics,
        projects: any[]
    ): Promise<FraudAlert[]> {
        const alerts: FraudAlert[] = [];

        // Check for automation indicators
        if (metrics.sessionDuration < 5 && metrics.documentsUploadedPerSession > 10) {
            alerts.push({
                id: new ObjectId().toString(),
                userId,
                alertType: 'behavioral_anomaly',
                severity: 'high',
                description: 'Possible automated behavior detected: very short sessions with high document upload rate',
                evidenceData: {
                    avgSessionDuration: metrics.sessionDuration,
                    documentsPerSession: metrics.documentsUploadedPerSession
                },
                status: 'active',
                detectedAt: new Date(),
                riskScore: 88,
            });
        }

        // Check for IP address hopping
        if (metrics.ipAddressChanges > 10) {
            alerts.push({
                id: new ObjectId().toString(),
                userId,
                alertType: 'behavioral_anomaly',
                severity: 'medium',
                description: 'Unusual IP address changes detected, possible VPN/proxy usage',
                evidenceData: { ipAddressChanges: metrics.ipAddressChanges },
                status: 'active',
                detectedAt: new Date(),
                riskScore: 65,
            });
        }

        // Check for unrealistic project claims
        const totalSubsidyRequested = projects.reduce((sum, p) => sum + (p.requestedSubsidy || 0), 0);
        if (totalSubsidyRequested > 10000000) { // $10M threshold
            alerts.push({
                id: new ObjectId().toString(),
                userId,
                alertType: 'suspicious_pattern',
                severity: 'high',
                description: 'Unrealistically high total subsidy amount requested across projects',
                evidenceData: { totalSubsidyRequested },
                status: 'active',
                detectedAt: new Date(),
                riskScore: 80,
            });
        }

        return alerts;
    }

    /**
     * Check document consistency using AI
     */
    private async checkDocumentConsistency(userId: string, documents: any[]): Promise<FraudAlert[]> {
        const alerts: FraudAlert[] = [];

        if (!this.model || documents.length < 2) {
            return alerts;
        }

        try {
            // Group documents by project
            const documentsByProject = documents.reduce((acc, doc) => {
                const projectId = doc.projectId?.toString() || 'general';
                if (!acc[projectId]) acc[projectId] = [];
                acc[projectId].push(doc);
                return acc;
            }, {});

            for (const [projectId, projectDocs] of Object.entries(documentsByProject) as [string, any[]][]) {
                const prompt = `
Analyze these document metadata for consistency and fraud indicators:

Documents: ${JSON.stringify(projectDocs.map(d => ({
                    name: d.name,
                    type: d.type,
                    size: d.size,
                    uploadedAt: d.uploadedAt,
                    metadata: d.metadata
                })), null, 2)}

Check for:
1. Duplicate or similar documents
2. Inconsistent metadata
3. Suspicious file patterns
4. Timeline inconsistencies

Respond with JSON:
{
  "hasInconsistencies": boolean,
  "riskScore": number (0-100),
  "issues": ["array of issues found"],
  "recommendations": ["array of recommendations"]
}
`;

                const result = await this.model.generateContent(prompt);
                const response = await result.response;
                const analysisText = response.text();

                const cleanedText = analysisText.replace(/```json\n?|\n?```/g, '').trim();
                const analysis = JSON.parse(cleanedText);

                if (analysis.hasInconsistencies && analysis.riskScore > 60) {
                    alerts.push({
                        id: new ObjectId().toString(),
                        projectId: projectId !== 'general' ? projectId : undefined,
                        userId,
                        alertType: 'document_inconsistency',
                        severity: analysis.riskScore > 80 ? 'high' : 'medium',
                        description: `Document inconsistencies detected: ${analysis.issues.join(', ')}`,
                        evidenceData: {
                            analysis,
                            documentCount: projectDocs.length
                        },
                        status: 'active',
                        detectedAt: new Date(),
                        riskScore: analysis.riskScore,
                    });
                }
            }
        } catch (error) {
            console.error('AI document analysis error:', error);
        }

        return alerts;
    }

    /**
     * Check for behavioral anomalies
     */
    private checkBehavioralAnomalies(
        userId: string,
        metrics: BehavioralMetrics
    ): FraudAlert[] {
        const alerts: FraudAlert[] = [];

        // Check for bot-like behavior
        if (metrics.loginFrequency > 50 && metrics.sessionDuration < 2) {
            alerts.push({
                id: new ObjectId().toString(),
                userId,
                alertType: 'behavioral_anomaly',
                severity: 'high',
                description: 'Bot-like behavior: very frequent logins with extremely short sessions',
                evidenceData: {
                    loginFrequency: metrics.loginFrequency,
                    avgSessionDuration: metrics.sessionDuration
                },
                status: 'active',
                detectedAt: new Date(),
                riskScore: 90,
            });
        }

        // Check for multiple device usage
        if (metrics.deviceFingerprints.length > 10) {
            alerts.push({
                id: new ObjectId().toString(),
                userId,
                alertType: 'behavioral_anomaly',
                severity: 'medium',
                description: 'Account accessed from unusually high number of devices',
                evidenceData: { deviceCount: metrics.deviceFingerprints.length },
                status: 'active',
                detectedAt: new Date(),
                riskScore: 60,
            });
        }

        return alerts;
    }

    /**
     * Calculate behavioral metrics from audit logs
     */
    private calculateBehavioralMetrics(auditLogs: any[]): BehavioralMetrics {
        const sessions = new Map<string, { start: Date; actions: number }>();
        const ipAddresses = new Set<string>();
        const devices = new Set<string>();
        let totalDocumentsUploaded = 0;

        auditLogs.forEach(log => {
            // Track IP addresses
            if (log.ipAddress) ipAddresses.add(log.ipAddress);

            // Track devices
            if (log.userAgent) devices.add(log.userAgent);

            // Count document uploads
            if (log.action === 'create' && log.entityType === 'document') {
                totalDocumentsUploaded++;
            }

            // Track sessions (simplified by grouping by hour)
            const sessionKey = `${log.timestamp.getDate()}-${log.timestamp.getHours()}`;
            if (!sessions.has(sessionKey)) {
                sessions.set(sessionKey, { start: log.timestamp, actions: 0 });
            }
            sessions.get(sessionKey)!.actions++;
        });

        const sessionDurations = Array.from(sessions.values()).map(s => s.actions * 2); // Rough estimate: 2 minutes per action
        const avgSessionDuration = sessionDurations.length > 0
            ? sessionDurations.reduce((sum, d) => sum + d, 0) / sessionDurations.length
            : 0;

        return {
            loginFrequency: auditLogs.filter(l => l.action === 'login').length,
            sessionDuration: avgSessionDuration,
            documentsUploadedPerSession: sessions.size > 0 ? totalDocumentsUploaded / sessions.size : 0,
            requestSubmissionPattern: 'normal', // Simplified
            ipAddressChanges: ipAddresses.size,
            deviceFingerprints: Array.from(devices),
        };
    }

    /**
     * Store fraud alert in database
     */
    private async storeAlert(alert: FraudAlert): Promise<void> {
        try {
            const db = await getDatabase();
            await db.collection('fraudAlerts').insertOne({
                ...alert,
                _id: new ObjectId(alert.id),
                createdAt: new Date(),
                updatedAt: new Date(),
            });
        } catch (error) {
            console.error('Error storing fraud alert:', error);
        }
    }

    /**
     * Get active fraud alerts
     */
    async getActiveAlerts(limit: number = 50): Promise<FraudAlert[]> {
        try {
            const db = await getDatabase();
            const results = await db.collection('fraudAlerts')
                .find({ status: 'active' })
                .sort({ detectedAt: -1, riskScore: -1 })
                .limit(limit)
                .toArray();

            return results.map(r => ({
                id: r._id.toString(),
                projectId: r.projectId,
                userId: r.userId,
                alertType: r.alertType,
                severity: r.severity,
                description: r.description,
                evidenceData: r.evidenceData,
                status: r.status,
                detectedAt: r.detectedAt,
                investigatedBy: r.investigatedBy,
                resolutionNotes: r.resolutionNotes,
                riskScore: r.riskScore,
            }));
        } catch (error) {
            console.error('Error fetching fraud alerts:', error);
            return [];
        }
    }

    /**
     * Update alert status
     */
    async updateAlertStatus(
        alertId: string,
        status: FraudAlert['status'],
        investigatorId?: string,
        notes?: string
    ): Promise<boolean> {
        try {
            const db = await getDatabase();
            const updateData: any = {
                status,
                updatedAt: new Date(),
            };

            if (investigatorId) updateData.investigatedBy = investigatorId;
            if (notes) updateData.resolutionNotes = notes;

            const result = await db.collection('fraudAlerts').updateOne(
                { _id: new ObjectId(alertId) },
                { $set: updateData }
            );

            return result.modifiedCount > 0;
        } catch (error) {
            console.error('Error updating alert status:', error);
            return false;
        }
    }

    /**
     * Get fraud statistics
     */
    async getFraudStatistics(): Promise<any> {
        try {
            const db = await getDatabase();

            const [alertStats, riskDistribution, typeDistribution] = await Promise.all([
                db.collection('fraudAlerts').aggregate([
                    {
                        $group: {
                            _id: '$status',
                            count: { $sum: 1 },
                            avgRiskScore: { $avg: '$riskScore' }
                        }
                    }
                ]).toArray(),
                db.collection('fraudAlerts').aggregate([
                    {
                        $bucket: {
                            groupBy: '$riskScore',
                            boundaries: [0, 25, 50, 75, 90, 100],
                            default: 'other',
                            output: { count: { $sum: 1 } }
                        }
                    }
                ]).toArray(),
                db.collection('fraudAlerts').aggregate([
                    {
                        $group: {
                            _id: '$alertType',
                            count: { $sum: 1 },
                            avgRiskScore: { $avg: '$riskScore' }
                        }
                    }
                ]).toArray(),
            ]);

            return {
                alertStats: alertStats.reduce((acc, stat) => {
                    acc[stat._id] = { count: stat.count, avgRiskScore: stat.avgRiskScore };
                    return acc;
                }, {}),
                riskDistribution,
                typeDistribution,
                totalAlerts: alertStats.reduce((sum, stat) => sum + stat.count, 0),
            };
        } catch (error) {
            console.error('Error getting fraud statistics:', error);
            return {
                alertStats: {},
                riskDistribution: [],
                typeDistribution: [],
                totalAlerts: 0,
            };
        }
    }

    /**
     * Run comprehensive fraud check on project submission
     */
    async checkProjectSubmission(projectData: any, userId: string): Promise<{
        riskScore: number;
        alerts: FraudAlert[];
        recommendation: 'approve' | 'review' | 'reject';
    }> {
        const alerts = await this.analyzeUserBehavior(userId);

        // Calculate overall risk score
        const maxRiskScore = alerts.length > 0 ? Math.max(...alerts.map(a => a.riskScore)) : 0;
        const avgRiskScore = alerts.length > 0
            ? alerts.reduce((sum, a) => sum + a.riskScore, 0) / alerts.length
            : 0;

        const riskScore = Math.max(maxRiskScore, avgRiskScore);

        let recommendation: 'approve' | 'review' | 'reject' = 'approve';
        if (riskScore > 90) recommendation = 'reject';
        else if (riskScore > 70) recommendation = 'review';

        return { riskScore, alerts, recommendation };
    }
}

export const fraudDetectionSystem = new FraudDetectionSystem();
