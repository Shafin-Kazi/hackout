import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getDatabase } from '@/lib/database';
import { ObjectId } from 'mongodb';
import { SubsidyRequest } from '@/types/database';
import { notificationService } from '@/lib/notifications';
import { blockchainService } from '@/lib/blockchain';

// GET /api/subsidy-requests - Get subsidy requests
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDatabase();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const status = searchParams.get('status');
    const projectId = searchParams.get('projectId');

    const skip = (page - 1) * limit;

    // Build query
    let query: any = {};

    // If not admin/government, only show user's requests
    if (session.user.role !== 'admin' && session.user.role !== 'government') {
      query.userId = new ObjectId(session.user.id);
    }

    if (status) query.status = status;
    if (projectId) query.projectId = new ObjectId(projectId);

    // Get subsidy requests with pagination
    const [requests, total] = await Promise.all([
      db.collection('subsidyRequests')
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      db.collection('subsidyRequests').countDocuments(query),
    ]);

    // Get project and user details for each request
    const requestsWithDetails = await Promise.all(
      requests.map(async (request) => {
        const [project, user] = await Promise.all([
          db.collection('projects').findOne({ _id: request.projectId }),
          db.collection('users').findOne({ _id: request.userId }),
        ]);

        return {
          ...request,
          project: project ? {
            title: project.title,
            category: project.category,
          } : null,
          user: user ? {
            name: user.name,
            email: user.email,
            organization: user.organization,
          } : null,
        };
      })
    );

    return NextResponse.json({
      requests: requestsWithDetails,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching subsidy requests:', error);
    return NextResponse.json(
      { error: 'Failed to fetch subsidy requests' },
      { status: 500 }
    );
  }
}

// POST /api/subsidy-requests - Submit subsidy request for milestone
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const data = await request.json();
    const { projectId, milestoneId, evidence } = data;

    // Validation
    if (!projectId || !milestoneId || !evidence || evidence.length === 0) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const userId = new ObjectId(session.user.id);

    // Verify project ownership
    const project = await db.collection('projects').findOne({
      _id: new ObjectId(projectId),
      userId,
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found or access denied' },
        { status: 404 }
      );
    }

    if (project.status !== 'approved') {
      return NextResponse.json(
        { error: 'Project must be approved before requesting subsidy' },
        { status: 400 }
      );
    }

    // Find the milestone
    const milestone = project.timeline.milestones.find(
      (m: any) => m._id.toString() === milestoneId
    );

    if (!milestone) {
      return NextResponse.json(
        { error: 'Milestone not found' },
        { status: 404 }
      );
    }

    if (milestone.status === 'completed') {
      return NextResponse.json(
        { error: 'Milestone already completed' },
        { status: 400 }
      );
    }

    // Check if there's already a pending request for this milestone
    const existingRequest = await db.collection('subsidyRequests').findOne({
      projectId: new ObjectId(projectId),
      milestoneId: new ObjectId(milestoneId),
      status: { $in: ['pending', 'processing'] },
    });

    if (existingRequest) {
      return NextResponse.json(
        { error: 'There is already a pending request for this milestone' },
        { status: 400 }
      );
    }

    // Calculate subsidy amount
    const subsidyAmount = (project.requestedSubsidy * milestone.subsidyPercentage) / 100;

    // Create subsidy request
    const subsidyRequest: SubsidyRequest = {
      projectId: new ObjectId(projectId),
      userId,
      milestoneId: new ObjectId(milestoneId),
      amount: subsidyAmount,
      status: 'pending',
      evidence,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection('subsidyRequests').insertOne(subsidyRequest);

    // Update milestone status
    await db.collection('projects').updateOne(
      {
        _id: new ObjectId(projectId),
        'timeline.milestones._id': new ObjectId(milestoneId),
      },
      {
        $set: {
          'timeline.milestones.$.status': 'in_progress',
          updatedAt: new Date(),
        },
      }
    );

    // Send notification to government reviewers
    const governmentUsers = await db.collection('users')
      .find({ role: 'government' })
      .toArray();

    for (const govUser of governmentUsers) {
      await notificationService.sendNotificationWithEmail(
        govUser._id,
        govUser.email,
        govUser.name,
        'subsidy_request_submitted',
        {
          projectTitle: project.title,
          milestoneTitle: milestone.title,
          requestedAmount: subsidyAmount,
          userName: govUser.name,
          actionUrl: `/dashboard/subsidy-requests/${result.insertedId}`,
          notificationType: 'info',
          category: 'subsidy',
        }
      );
    }

    return NextResponse.json(
      {
        message: 'Subsidy request submitted successfully',
        requestId: result.insertedId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating subsidy request:', error);
    return NextResponse.json(
      { error: 'Failed to create subsidy request' },
      { status: 500 }
    );
  }
}

// PUT /api/subsidy-requests - Update subsidy request status (approve/reject)
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only government and admin can approve/reject
    if (session.user.role !== 'government' && session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const data = await request.json();
    const { requestId, action, rejectionReason } = data;

    if (!requestId || !action) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      );
    }

    if (action === 'reject' && !rejectionReason) {
      return NextResponse.json(
        { error: 'Rejection reason is required' },
        { status: 400 }
      );
    }

    const db = await getDatabase();

    // Get the subsidy request
    const subsidyRequest = await db.collection('subsidyRequests').findOne({
      _id: new ObjectId(requestId),
    });

    if (!subsidyRequest) {
      return NextResponse.json(
        { error: 'Subsidy request not found' },
        { status: 404 }
      );
    }

    if (subsidyRequest.status !== 'pending') {
      return NextResponse.json(
        { error: 'Request has already been processed' },
        { status: 400 }
      );
    }

    // Get project and user details
    const [project, user] = await Promise.all([
      db.collection('projects').findOne({ _id: subsidyRequest.projectId }),
      db.collection('users').findOne({ _id: subsidyRequest.userId }),
    ]);

    if (!project || !user) {
      return NextResponse.json(
        { error: 'Project or user not found' },
        { status: 404 }
      );
    }

    if (action === 'approve') {
      try {
        // Process blockchain transaction
        const transactionHash = await blockchainService.disburseSubsidy(
          project._id.toString(),
          project.timeline.milestones.findIndex((m: any) =>
            m._id.toString() === subsidyRequest.milestoneId.toString()
          )
        );

        // Update subsidy request
        await db.collection('subsidyRequests').updateOne(
          { _id: new ObjectId(requestId) },
          {
            $set: {
              status: 'disbursed',
              transactionHash,
              disbursedAt: new Date(),
              updatedAt: new Date(),
            },
          }
        );

        // Update milestone status
        await db.collection('projects').updateOne(
          {
            _id: subsidyRequest.projectId,
            'timeline.milestones._id': subsidyRequest.milestoneId,
          },
          {
            $set: {
              'timeline.milestones.$.status': 'completed',
              'timeline.milestones.$.verifiedAt': new Date(),
              'timeline.milestones.$.verifiedBy': new ObjectId(session.user.id),
              updatedAt: new Date(),
            },
          }
        );

        // Find milestone title
        const milestone = project.timeline.milestones.find((m: any) =>
          m._id.toString() === subsidyRequest.milestoneId.toString()
        );

        // Send success notification
        await notificationService.sendNotificationWithEmail(
          subsidyRequest.userId,
          user.email,
          user.name,
          'milestone_completed',
          {
            projectTitle: project.title,
            milestoneTitle: milestone?.title || 'Milestone',
            disbursedAmount: subsidyRequest.amount,
            transactionHash,
            actionUrl: `/dashboard/projects/${project._id}`,
            notificationType: 'success',
            category: 'subsidy',
          }
        );

        return NextResponse.json({
          message: 'Subsidy approved and disbursed successfully',
          transactionHash,
        });
      } catch (blockchainError) {
        console.error('Blockchain transaction failed:', blockchainError);

        // Update request status to processing (manual intervention needed)
        await db.collection('subsidyRequests').updateOne(
          { _id: new ObjectId(requestId) },
          {
            $set: {
              status: 'processing',
              updatedAt: new Date(),
            },
          }
        );

        return NextResponse.json(
          { error: 'Blockchain transaction failed. Manual intervention required.' },
          { status: 500 }
        );
      }
    } else {
      // Reject request
      await db.collection('subsidyRequests').updateOne(
        { _id: new ObjectId(requestId) },
        {
          $set: {
            status: 'rejected',
            rejectionReason,
            updatedAt: new Date(),
          },
        }
      );

      // Update milestone status back to pending
      await db.collection('projects').updateOne(
        {
          _id: subsidyRequest.projectId,
          'timeline.milestones._id': subsidyRequest.milestoneId,
        },
        {
          $set: {
            'timeline.milestones.$.status': 'pending',
            updatedAt: new Date(),
          },
        }
      );

      // Send rejection notification
      await notificationService.sendNotificationWithEmail(
        subsidyRequest.userId,
        user.email,
        user.name,
        'subsidy_request_rejected',
        {
          projectTitle: project.title,
          rejectionReason,
          actionUrl: `/dashboard/projects/${project._id}`,
          notificationType: 'warning',
          category: 'subsidy',
        }
      );

      return NextResponse.json({
        message: 'Subsidy request rejected',
      });
    }
  } catch (error) {
    console.error('Error updating subsidy request:', error);
    return NextResponse.json(
      { error: 'Failed to update subsidy request' },
      { status: 500 }
    );
  }
}
