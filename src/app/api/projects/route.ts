import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getDatabase } from '@/lib/database';
import { ObjectId } from 'mongodb';
import { Project, User } from '@/types/database';
import { notificationService } from '@/lib/notifications';
import { blockchainService } from '@/lib/blockchain';

// GET /api/projects - Get user's projects or all projects (for admin)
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
    const category = searchParams.get('category');
    const userId = searchParams.get('userId');

    const skip = (page - 1) * limit;

    // Build query
    let query: any = {};

    // If not admin, only show user's projects
    if (session.user.role !== 'admin' && session.user.role !== 'government') {
      query.userId = new ObjectId(session.user.id);
    } else if (userId) {
      query.userId = new ObjectId(userId);
    }

    if (status) query.status = status;
    if (category) query.category = category;

    // Get projects with pagination
    const [projects, total] = await Promise.all([
      db.collection('projects')
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      db.collection('projects').countDocuments(query),
    ]);

    // Get user details for each project
    const projectsWithUsers = await Promise.all(
      projects.map(async (project) => {
        const user = await db.collection('users').findOne({ _id: project.userId });
        return {
          ...project,
          user: user ? {
            name: user.name,
            email: user.email,
            organization: user.organization,
          } : null,
        };
      })
    );

    return NextResponse.json({
      projects: projectsWithUsers,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
      { status: 500 }
    );
  }
}

// POST /api/projects - Create new project
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const data = await request.json();
    const {
      title,
      description,
      category,
      location,
      estimatedCost,
      requestedSubsidy,
      timeline,
      documents,
    } = data;

    // Validation
    if (!title || !description || !category || !location || !estimatedCost || !requestedSubsidy) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    if (requestedSubsidy > estimatedCost * 0.8) {
      return NextResponse.json(
        { error: 'Requested subsidy cannot exceed 80% of estimated cost' },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const userId = new ObjectId(session.user.id);

    // Create project
    const project: Project = {
      userId,
      title,
      description,
      category,
      location: {
        address: location.address,
        city: location.city,
        state: location.state,
        pincode: location.pincode,
        coordinates: location.coordinates || { lat: 0, lng: 0 },
      },
      estimatedCost,
      requestedSubsidy,
      timeline: {
        startDate: new Date(timeline.startDate),
        endDate: new Date(timeline.endDate),
        milestones: timeline.milestones.map((m: any, index: number) => ({
          ...m,
          _id: new ObjectId(),
          targetDate: new Date(m.targetDate),
          completionPercentage: 0,
          status: 'pending',
        })),
      },
      documents: documents || [],
      status: 'draft',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection('projects').insertOne(project);

    // Get user details for notification
    const user = await db.collection('users').findOne({ _id: userId });

    // Send notification
    if (user) {
      await notificationService.sendNotificationWithEmail(
        userId,
        user.email,
        user.name,
        'project_submitted',
        {
          projectId: result.insertedId.toString(),
          projectTitle: title,
          requestedAmount: requestedSubsidy,
          actionUrl: `/dashboard/projects/${result.insertedId}`,
          notificationType: 'success',
          category: 'project',
        }
      );
    }

    return NextResponse.json(
      {
        message: 'Project created successfully',
        projectId: result.insertedId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating project:', error);
    return NextResponse.json(
      { error: 'Failed to create project' },
      { status: 500 }
    );
  }
}

// PUT /api/projects - Update project
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const data = await request.json();
    const { projectId, ...updateData } = data;

    if (!projectId) {
      return NextResponse.json(
        { error: 'Project ID is required' },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const userId = new ObjectId(session.user.id);

    // Check if user owns the project or is admin
    const project = await db.collection('projects').findOne({ _id: new ObjectId(projectId) });
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    if (
      !project.userId.equals(userId) &&
      session.user.role !== 'admin' &&
      session.user.role !== 'government'
    ) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Prevent updates if project is already submitted (unless admin)
    if (
      project.status !== 'draft' &&
      session.user.role !== 'admin' &&
      session.user.role !== 'government'
    ) {
      return NextResponse.json(
        { error: 'Cannot update submitted project' },
        { status: 400 }
      );
    }

    // Update project
    const result = await db.collection('projects').updateOne(
      { _id: new ObjectId(projectId) },
      {
        $set: {
          ...updateData,
          updatedAt: new Date(),
        },
      }
    );

    if (result.modifiedCount === 0) {
      return NextResponse.json(
        { error: 'Failed to update project' },
        { status: 400 }
      );
    }

    return NextResponse.json({ message: 'Project updated successfully' });
  } catch (error) {
    console.error('Error updating project:', error);
    return NextResponse.json(
      { error: 'Failed to update project' },
      { status: 500 }
    );
  }
}
