import { ObjectId } from 'mongodb';

// User types
export interface User {
    _id?: ObjectId;
    email: string;
    password: string;
    name: string;
    role: 'user' | 'government' | 'auditor' | 'admin';
    organization?: string;
    phone?: string;
    verified: boolean;
    walletAddress?: string;
    createdAt: Date;
    updatedAt: Date;
}

// Project types
export interface Project {
    _id?: ObjectId;
    userId: ObjectId;
    title: string;
    description: string;
    category: 'production' | 'storage' | 'transportation' | 'utilization';
    location: {
        address: string;
        city: string;
        state: string;
        pincode: string;
        coordinates: {
            lat: number;
            lng: number;
        };
    };
    estimatedCost: number;
    requestedSubsidy: number;
    timeline: {
        startDate: Date;
        endDate: Date;
        milestones: Milestone[];
    };
    documents: Document[];
    status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'completed';
    contractAddress?: string;
    submittedAt?: Date;
    reviewedAt?: Date;
    approvedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

// Milestone types
export interface Milestone {
    _id?: ObjectId;
    title: string;
    description: string;
    targetDate: Date;
    completionPercentage: number;
    subsidyPercentage: number;
    status: 'pending' | 'in_progress' | 'completed' | 'verified';
    evidence?: Document[];
    verifiedAt?: Date;
    verifiedBy?: ObjectId;
}

// Document types
export interface Document {
    _id?: ObjectId;
    name: string;
    type: string;
    url: string;
    size: number;
    uploadedAt: Date;
    verified: boolean;
}

// Subsidy Request types
export interface SubsidyRequest {
    _id?: ObjectId;
    projectId: ObjectId;
    userId: ObjectId;
    milestoneId: ObjectId;
    amount: number;
    status: 'pending' | 'processing' | 'approved' | 'disbursed' | 'rejected';
    evidence: Document[];
    transactionHash?: string;
    disbursedAt?: Date;
    rejectionReason?: string;
    createdAt: Date;
    updatedAt: Date;
}

// Audit Log types
export interface AuditLog {
    _id?: ObjectId;
    action: string;
    entityType: 'user' | 'project' | 'subsidy' | 'milestone';
    entityId: ObjectId;
    userId: ObjectId;
    details: Record<string, any>;
    ipAddress: string;
    userAgent: string;
    timestamp: Date;
}

// Transaction types
export interface Transaction {
    _id?: ObjectId;
    projectId: ObjectId;
    userId: ObjectId;
    subsidyRequestId: ObjectId;
    amount: number;
    type: 'subsidy_disbursement' | 'fee_payment' | 'refund';
    status: 'pending' | 'completed' | 'failed';
    transactionHash?: string;
    blockNumber?: number;
    gasUsed?: number;
    gasFee?: number;
    fromAddress: string;
    toAddress: string;
    createdAt: Date;
    completedAt?: Date;
}

// Notification types
export interface Notification {
    _id?: ObjectId;
    userId: ObjectId;
    title: string;
    message: string;
    type: 'info' | 'success' | 'warning' | 'error';
    category: 'project' | 'subsidy' | 'milestone' | 'system';
    read: boolean;
    actionUrl?: string;
    createdAt: Date;
    readAt?: Date;
}

// Analytics types
export interface Analytics {
    _id?: ObjectId;
    date: Date;
    metrics: {
        totalProjects: number;
        approvedProjects: number;
        totalSubsidyRequested: number;
        totalSubsidyDisbursed: number;
        avgProcessingTime: number;
        userGrowth: number;
        completionRate: number;
    };
    createdAt: Date;
}
