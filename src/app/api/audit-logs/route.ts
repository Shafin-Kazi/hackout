import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getDatabase } from '@/lib/database';
import { ObjectId } from 'mongodb';

// GET /api/audit-logs - Get audit logs with filtering and pagination
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only admin and government users can view audit logs
    if (session.user.role !== 'admin' && session.user.role !== 'government') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const db = await getDatabase();
    const { searchParams } = new URL(request.url);

    // Pagination
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    // Filters
    const action = searchParams.get('action');
    const userId = searchParams.get('userId');
    const entityType = searchParams.get('entityType');
    const entityId = searchParams.get('entityId');
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');

    // Build query
    let query: any = {};

    if (action) query.action = action;
    if (userId) query.userId = new ObjectId(userId);
    if (entityType) query.entityType = entityType;
    if (entityId) query.entityId = new ObjectId(entityId);

    if (dateFrom || dateTo) {
      query.timestamp = {};
      if (dateFrom) query.timestamp.$gte = new Date(dateFrom);
      if (dateTo) query.timestamp.$lte = new Date(dateTo);
    }

    // Get audit logs with pagination
    const [logs, total] = await Promise.all([
      db.collection('auditLogs')
        .find(query)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      db.collection('auditLogs').countDocuments(query),
    ]);

    // Get user details for each log
    const userIds = [...new Set(logs.map(log => log.userId?.toString()).filter(Boolean))];
    const users = await db.collection('users')
      .find({ _id: { $in: userIds.map(id => new ObjectId(id)) } })
      .project({ name: 1, email: 1, role: 1 })
      .toArray();

    const userMap = new Map(users.map(user => [user._id.toString(), user]));

    // Enrich logs with user information
    const enrichedLogs = logs.map(log => ({
      ...log,
      user: log.userId ? userMap.get(log.userId.toString()) || null : null,
    }));

    return NextResponse.json({
      logs: enrichedLogs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      filters: {
        action,
        userId,
        entityType,
        entityId,
        dateFrom,
        dateTo,
      },
    });
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch audit logs' },
      { status: 500 }
    );
  }
}

// POST /api/audit-logs - Create new audit log entry
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only system administrators can manually create audit logs
    if (session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const data = await request.json();
    const { action, entityType, entityId, details, ipAddress, userAgent } = data;

    // Validation
    if (!action || !entityType) {
      return NextResponse.json(
        { error: 'Action and entityType are required' },
        { status: 400 }
      );
    }

    const validActions = [
      'create', 'update', 'delete', 'approve', 'reject',
      'submit', 'verify', 'disburse', 'login', 'logout'
    ];

    const validEntityTypes = [
      'user', 'project', 'milestone', 'subsidyRequest',
      'document', 'transaction', 'notification'
    ];

    if (!validActions.includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      );
    }

    if (!validEntityTypes.includes(entityType)) {
      return NextResponse.json(
        { error: 'Invalid entity type' },
        { status: 400 }
      );
    }

    const db = await getDatabase();

    // Create audit log entry
    const auditLog = {
      userId: new ObjectId(session.user.id),
      action,
      entityType,
      entityId: entityId ? new ObjectId(entityId) : null,
      details: details || {},
      ipAddress: ipAddress || request.headers.get('x-forwarded-for') ||
        request.headers.get('x-real-ip') || 'unknown',
      userAgent: userAgent || request.headers.get('user-agent') || 'unknown',
      timestamp: new Date(),
    };

    const result = await db.collection('auditLogs').insertOne(auditLog);

    return NextResponse.json(
      {
        message: 'Audit log created successfully',
        logId: result.insertedId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating audit log:', error);
    return NextResponse.json(
      { error: 'Failed to create audit log' },
      { status: 500 }
    );
  }
}

// DELETE /api/audit-logs - Clean up old audit logs (data retention)
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only system administrators can delete audit logs
    if (session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const olderThanDays = parseInt(searchParams.get('olderThanDays') || '0');

    if (olderThanDays <= 0) {
      return NextResponse.json(
        { error: 'olderThanDays must be a positive number' },
        { status: 400 }
      );
    }

    // Don't allow deletion of logs newer than 30 days (safety measure)
    if (olderThanDays < 30) {
      return NextResponse.json(
        { error: 'Cannot delete logs newer than 30 days' },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const result = await db.collection('auditLogs').deleteMany({
      timestamp: { $lt: cutoffDate },
    });

    // Log the cleanup action
    await db.collection('auditLogs').insertOne({
      userId: new ObjectId(session.user.id),
      action: 'delete',
      entityType: 'auditLog',
      entityId: null,
      details: {
        deletedCount: result.deletedCount,
        olderThanDays,
        cutoffDate: cutoffDate.toISOString(),
      },
      ipAddress: request.headers.get('x-forwarded-for') ||
        request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      timestamp: new Date(),
    });

    return NextResponse.json({
      message: `Successfully deleted ${result.deletedCount} audit logs`,
      deletedCount: result.deletedCount,
      cutoffDate,
    });
  } catch (error) {
    console.error('Error deleting audit logs:', error);
    return NextResponse.json(
      { error: 'Failed to delete audit logs' },
      { status: 500 }
    );
  }
}
