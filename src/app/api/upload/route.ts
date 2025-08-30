import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getDatabase } from '@/lib/database';
import { fileUploadService } from '@/lib/fileUpload';
import { ObjectId } from 'mongodb';

// POST /api/upload - Upload files to Cloudinary
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const files = formData.getAll('files') as File[];
    const projectId = formData.get('projectId') as string;
    const documentType = formData.get('documentType') as string;
    const category = formData.get('category') as string || 'general';

    // Validation
    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'No files provided' },
        { status: 400 }
      );
    }

    if (!documentType) {
      return NextResponse.json(
        { error: 'Document type is required' },
        { status: 400 }
      );
    }

    const validDocumentTypes = [
      'project_proposal',
      'environmental_assessment',
      'financial_statement',
      'progress_report',
      'milestone_evidence',
      'compliance_certificate',
      'other'
    ];

    if (!validDocumentTypes.includes(documentType)) {
      return NextResponse.json(
        { error: 'Invalid document type' },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const userId = new ObjectId(session.user.id);

    // If projectId is provided, verify project access
    if (projectId) {
      const project = await db.collection('projects').findOne({
        _id: new ObjectId(projectId),
      });

      if (!project) {
        return NextResponse.json(
          { error: 'Project not found' },
          { status: 404 }
        );
      }

      // Check permissions
      const hasAccess =
        project.userId.toString() === userId.toString() || // Owner
        session.user.role === 'admin' || // Admin
        session.user.role === 'government'; // Government reviewer

      if (!hasAccess) {
        return NextResponse.json(
          { error: 'Access denied to this project' },
          { status: 403 }
        );
      }
    }

    try {
      // Upload files to Cloudinary
      const uploadResults = await fileUploadService.uploadMultipleFiles(
        files,
        `green-hydrogen/${documentType}`
      );

      // Save document records to database
      const documents = await Promise.all(
        uploadResults.map(async (upload, index) => {
          const file = files[index];
          const document = {
            name: file.name,
            type: documentType,
            category,
            url: upload.url,
            publicId: upload.publicId,
            size: upload.size,
            format: upload.format,
            uploadedBy: userId,
            projectId: projectId ? new ObjectId(projectId) : null,
            uploadedAt: new Date(),
            version: 1,
            status: 'active',
            metadata: {
              originalName: upload.originalName,
              mimeType: file.type,
              width: null,
              height: null,
            },
          };

          const result = await db.collection('documents').insertOne(document);
          return { ...document, _id: result.insertedId };
        })
      );

      // Create audit log
      await db.collection('auditLogs').insertOne({
        userId,
        action: 'create',
        entityType: 'document',
        entityId: null,
        details: {
          documentCount: documents.length,
          documentType,
          projectId,
          fileNames: files.map(f => f.name),
        },
        ipAddress: request.headers.get('x-forwarded-for') ||
          request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        timestamp: new Date(),
      });

      return NextResponse.json(
        {
          message: 'Files uploaded successfully',
          documents: documents.map(doc => ({
            id: doc._id,
            name: doc.name,
            type: doc.type,
            url: doc.url,
            size: doc.size,
            format: doc.format,
            uploadedAt: doc.uploadedAt,
          })),
        },
        { status: 201 }
      );
    } catch (uploadError) {
      console.error('File upload error:', uploadError);
      return NextResponse.json(
        { error: 'Failed to upload files' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error in upload endpoint:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET /api/upload - Get uploaded documents
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const documentType = searchParams.get('documentType');
    const category = searchParams.get('category');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const db = await getDatabase();
    const userId = new ObjectId(session.user.id);
    const skip = (page - 1) * limit;

    // Build query
    let query: any = { status: 'active' };

    // If not admin/government, only show user's documents or project documents they have access to
    if (session.user.role !== 'admin' && session.user.role !== 'government') {
      if (projectId) {
        // Check project access
        const project = await db.collection('projects').findOne({
          _id: new ObjectId(projectId),
        });

        if (!project || project.userId.toString() !== userId.toString()) {
          return NextResponse.json(
            { error: 'Access denied to this project' },
            { status: 403 }
          );
        }

        query.projectId = new ObjectId(projectId);
      } else {
        query.uploadedBy = userId;
      }
    } else {
      // Admin/government can see all documents, optionally filtered by project
      if (projectId) {
        query.projectId = new ObjectId(projectId);
      }
    }

    if (documentType) query.type = documentType;
    if (category) query.category = category;

    // Get documents with pagination
    const [documents, total] = await Promise.all([
      db.collection('documents')
        .find(query)
        .sort({ uploadedAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      db.collection('documents').countDocuments(query),
    ]);

    // Get uploader details for each document
    const uploaderIds = [...new Set(documents.map(doc => doc.uploadedBy?.toString()).filter(Boolean))];
    const uploaders = await db.collection('users')
      .find({ _id: { $in: uploaderIds.map(id => new ObjectId(id)) } })
      .project({ name: 1, email: 1, organization: 1 })
      .toArray();

    const uploaderMap = new Map(uploaders.map(user => [user._id.toString(), user]));

    // Enrich documents with uploader information
    const enrichedDocuments = documents.map(doc => ({
      ...doc,
      uploader: doc.uploadedBy ? uploaderMap.get(doc.uploadedBy.toString()) || null : null,
    }));

    return NextResponse.json({
      documents: enrichedDocuments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching documents:', error);
    return NextResponse.json(
      { error: 'Failed to fetch documents' },
      { status: 500 }
    );
  }
}

// DELETE /api/upload - Delete a document
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const documentId = searchParams.get('documentId');

    if (!documentId) {
      return NextResponse.json(
        { error: 'Document ID is required' },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const userId = new ObjectId(session.user.id);

    // Get the document
    const document = await db.collection('documents').findOne({
      _id: new ObjectId(documentId),
      status: 'active',
    });

    if (!document) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      );
    }

    // Check permissions
    const canDelete =
      document.uploadedBy.toString() === userId.toString() || // Owner
      session.user.role === 'admin'; // Admin

    if (!canDelete) {
      return NextResponse.json(
        { error: 'Permission denied' },
        { status: 403 }
      );
    }

    try {
      // Delete from Cloudinary
      await fileUploadService.deleteFile(document.publicId);

      // Mark as deleted in database (soft delete)
      await db.collection('documents').updateOne(
        { _id: new ObjectId(documentId) },
        {
          $set: {
            status: 'deleted',
            deletedAt: new Date(),
            deletedBy: userId,
          },
        }
      );

      // Create audit log
      await db.collection('auditLogs').insertOne({
        userId,
        action: 'delete',
        entityType: 'document',
        entityId: new ObjectId(documentId),
        details: {
          documentName: document.name,
          documentType: document.type,
          projectId: document.projectId?.toString() || null,
        },
        ipAddress: request.headers.get('x-forwarded-for') ||
          request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        timestamp: new Date(),
      });

      return NextResponse.json({
        message: 'Document deleted successfully',
      });
    } catch (deleteError) {
      console.error('Error deleting file from Cloudinary:', deleteError);

      // Still mark as deleted in database even if Cloudinary delete fails
      await db.collection('documents').updateOne(
        { _id: new ObjectId(documentId) },
        {
          $set: {
            status: 'deleted',
            deletedAt: new Date(),
            deletedBy: userId,
          },
        }
      );

      return NextResponse.json({
        message: 'Document deleted from database (Cloudinary deletion failed)',
      });
    }
  } catch (error) {
    console.error('Error deleting document:', error);
    return NextResponse.json(
      { error: 'Failed to delete document' },
      { status: 500 }
    );
  }
}
