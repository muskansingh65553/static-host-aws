import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/session'
import { prisma } from '@/lib/db'
import { join, dirname, basename } from 'path'
import { readFile, writeFile, unlink, mkdir } from 'fs/promises'
import { existsSync } from 'fs'

// GET: Read file content
export async function GET(request: NextRequest, { params }: { params: { slug: string } }) {
  console.log('=== Project File Read API called ===');
  console.log('Slug:', params.slug);
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request);
    if (!session) {
      console.log('No session found, unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get file path from query params
    const { searchParams } = new URL(request.url);
    const filePath = searchParams.get('path');

    if (!filePath) {
      console.log('No file path provided');
      return NextResponse.json({ error: 'File path is required' }, { status: 400 });
    }

    console.log('Reading file:', filePath);

    // Fetch project by slug to verify ownership
    const project = await prisma.project.findFirst({
      where: {
        slug: params.slug,
        userId: session.userId
      }
    });

    if (!project) {
      console.log('Project not found or not owned by user');
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Get the project root path
    const projectPath = join(process.cwd(), 'public', 'sites', project.userId, project.slug);
    
    // Construct the full file path
    const fullFilePath = join(projectPath, filePath);
    
    // Security check: Make sure the file is within the project directory
    if (!fullFilePath.startsWith(projectPath)) {
      console.log('Security violation: Attempted to access file outside project directory');
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Check if file exists
    if (!existsSync(fullFilePath)) {
      console.log('File not found:', fullFilePath);
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Read file content
    const content = await readFile(fullFilePath, 'utf-8');
    console.log('File read successfully');

    return NextResponse.json({
      success: true,
      content
    });

  } catch (error) {
    console.error('File read error:', error);
    return NextResponse.json(
      { error: 'Failed to read file' },
      { status: 500 }
    );
  }
}

// PUT: Update file content
export async function PUT(request: NextRequest, { params }: { params: { slug: string } }) {
  console.log('=== Project File Update API called ===');
  console.log('Slug:', params.slug);
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request);
    if (!session) {
      console.log('No session found, unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse request body
    const body = await request.json();
    const { path, content } = body;

    if (!path || content === undefined) {
      console.log('Missing required fields');
      return NextResponse.json({ error: 'Path and content are required' }, { status: 400 });
    }

    console.log('Updating file:', path);

    // Fetch project by slug to verify ownership
    const project = await prisma.project.findFirst({
      where: {
        slug: params.slug,
        userId: session.userId
      }
    });

    if (!project) {
      console.log('Project not found or not owned by user');
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Get the project root path
    const projectPath = join(process.cwd(), 'public', 'sites', project.userId, project.slug);
    
    // Construct the full file path
    const fullFilePath = join(projectPath, path);
    
    // Security check: Make sure the file is within the project directory
    if (!fullFilePath.startsWith(projectPath)) {
      console.log('Security violation: Attempted to access file outside project directory');
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Ensure directory exists
    const dirPath = dirname(fullFilePath);
    if (!existsSync(dirPath)) {
      await mkdir(dirPath, { recursive: true });
      console.log('Created directory:', dirPath);
    }

    // Write file content
    await writeFile(fullFilePath, content, 'utf-8');
    console.log('File updated successfully');

    // Update project's updatedAt timestamp
    await prisma.project.update({
      where: { id: project.id },
      data: { updatedAt: new Date() }
    });

    return NextResponse.json({
      success: true,
      message: 'File updated successfully'
    });

  } catch (error) {
    console.error('File update error:', error);
    return NextResponse.json(
      { error: 'Failed to update file' },
      { status: 500 }
    );
  }
}

// DELETE: Delete a file
export async function DELETE(request: NextRequest, { params }: { params: { slug: string } }) {
  console.log('=== Project File Delete API called ===');
  console.log('Slug:', params.slug);
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request);
    if (!session) {
      console.log('No session found, unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get file path from query params
    const { searchParams } = new URL(request.url);
    const filePath = searchParams.get('path');

    if (!filePath) {
      console.log('No file path provided');
      return NextResponse.json({ error: 'File path is required' }, { status: 400 });
    }

    console.log('Deleting file:', filePath);

    // Fetch project by slug to verify ownership
    const project = await prisma.project.findFirst({
      where: {
        slug: params.slug,
        userId: session.userId
      }
    });

    if (!project) {
      console.log('Project not found or not owned by user');
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Get the project root path
    const projectPath = join(process.cwd(), 'public', 'sites', project.userId, project.slug);
    
    // Construct the full file path
    const fullFilePath = join(projectPath, filePath);
    
    // Security check: Make sure the file is within the project directory
    if (!fullFilePath.startsWith(projectPath)) {
      console.log('Security violation: Attempted to access file outside project directory');
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Check if file exists
    if (!existsSync(fullFilePath)) {
      console.log('File not found:', fullFilePath);
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Delete file
    await unlink(fullFilePath);
    console.log('File deleted successfully');

    // Update project's updatedAt timestamp
    await prisma.project.update({
      where: { id: project.id },
      data: { updatedAt: new Date() }
    });

    return NextResponse.json({
      success: true,
      message: 'File deleted successfully'
    });

  } catch (error) {
    console.error('File delete error:', error);
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 }
    );
  }
}