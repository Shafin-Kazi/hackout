// Mock data for demonstration
export interface Project {
    id: string;
    name: string;
    status: 'pending' | 'approved' | 'subsidy_released' | 'completed';
    hydrogenVolume: number;
    subsidyAmount: number;
    createdAt: string;
    lastMilestone?: string;
}

export interface SubsidyData {
    totalReceived: number;
    pendingMilestones: number;
    verifiedProjects: number;
    monthlyTrend: { month: string; amount: number }[];
}

export interface AuditLog {
    id: string;
    action: string;
    contractAddress: string;
    timestamp: string;
    status: 'success' | 'pending' | 'failed';
    details: string;
}

// Mock data
export const mockProjects: Project[] = [
    {
        id: '1',
        name: 'GreenH2 Production Plant Alpha',
        status: 'subsidy_released',
        hydrogenVolume: 15000,
        subsidyAmount: 750000,
        createdAt: '2024-01-15',
        lastMilestone: 'Phase 2 Production Milestone Verified',
    },
    {
        id: '2',
        name: 'Industrial Hydrogen Facility Beta',
        status: 'approved',
        hydrogenVolume: 8500,
        subsidyAmount: 425000,
        createdAt: '2024-02-20',
        lastMilestone: 'Initial Setup Completed',
    },
    {
        id: '3',
        name: 'Renewable H2 Initiative Gamma',
        status: 'pending',
        hydrogenVolume: 12000,
        subsidyAmount: 600000,
        createdAt: '2024-03-10',
    },
];

export const mockSubsidyData: SubsidyData = {
    totalReceived: 1175000,
    pendingMilestones: 3,
    verifiedProjects: 8,
    monthlyTrend: [
        { month: 'Jan', amount: 250000 },
        { month: 'Feb', amount: 425000 },
        { month: 'Mar', amount: 600000 },
        { month: 'Apr', amount: 750000 },
        { month: 'May', amount: 850000 },
        { month: 'Jun', amount: 1175000 },
    ],
};

export const mockAuditLogs: AuditLog[] = [
    {
        id: '1',
        action: 'Milestone Verified',
        contractAddress: '0x742d35Cc6634C0532925a3b8D27B81B6c4c4b69a',
        timestamp: '2024-06-15T10:30:00Z',
        status: 'success',
        details: 'Phase 2 production milestone verified for Project Alpha',
    },
    {
        id: '2',
        action: 'Subsidy Released',
        contractAddress: '0x742d35Cc6634C0532925a3b8D27B81B6c4c4b69a',
        timestamp: '2024-06-15T10:35:00Z',
        status: 'success',
        details: 'Automatic subsidy release of $375,000',
    },
    {
        id: '3',
        action: 'Project Registration',
        contractAddress: '0x8ba1f109551bD432803012645Hac136c863873cc',
        timestamp: '2024-06-10T14:20:00Z',
        status: 'success',
        details: 'New project registered: Industrial Hydrogen Facility Beta',
    },
    {
        id: '4',
        action: 'Milestone Verification Pending',
        contractAddress: '0x742d35Cc6634C0532925a3b8D27B81B6c4c4b69a',
        timestamp: '2024-06-12T09:15:00Z',
        status: 'pending',
        details: 'Awaiting verification of initial setup milestone',
    },
];

export const getStatusColor = (status: Project['status']) => {
    switch (status) {
        case 'pending':
            return 'bg-yellow-100 text-yellow-800';
        case 'approved':
            return 'bg-blue-100 text-blue-800';
        case 'subsidy_released':
            return 'bg-green-100 text-green-800';
        case 'completed':
            return 'bg-gray-100 text-gray-800';
        default:
            return 'bg-gray-100 text-gray-800';
    }
};

export const getStatusText = (status: Project['status']) => {
    switch (status) {
        case 'pending':
            return 'Pending Verification';
        case 'approved':
            return 'Approved';
        case 'subsidy_released':
            return 'Subsidy Released';
        case 'completed':
            return 'Completed';
        default:
            return 'Unknown';
    }
};
