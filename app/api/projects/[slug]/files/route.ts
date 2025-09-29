import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/session'
import { prisma } from '@/lib/db'
import { join, relative } from 'path'
import { readdir, stat } from 'fs/promises'
import { existsSync } from 'fs'

interface FileItem {
  name: string
  path: string
  type: 'file' | 'directory'
  size?: number
  extension?: string
  lastModified?: Date
}

export async function GET(request: NextRequest, { params }: { params: { slug: string } }) {
  console.log('=== Project Files List API called ===');
  console.log('Slug:', params.slug);
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request);
    if (!session) {
      console.log('No session found, unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get directory path from query params (optional)
    const { searchParams } = new URL(request.url);
    const dirPath = searchParams.get('path') || '';

    console.log('Listing files in directory:', dirPath || 'root');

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
    
    // Construct the full directory path
    const fullDirPath = join(projectPath, dirPath);
    
    // Security check: Make sure the directory is within the project directory
    if (!fullDirPath.startsWith(projectPath)) {
      console.log('Security violation: Attempted to access directory outside project directory');
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Check if directory exists
    if (!existsSync(fullDirPath)) {
      console.log('Directory not found:', fullDirPath);
      return NextResponse.json({ error: 'Directory not found' }, { status: 404 });
    }

    // Read directory contents
    const items = await readdir(fullDirPath);
    const filesList: FileItem[] = [];

    // Process each item in the directory
    for (const item of items) {
      const itemPath = join(fullDirPath, item);
      const itemStat = await stat(itemPath);
      const relativePath = join(dirPath, item);

      if (itemStat.isDirectory()) {
        filesList.push({
          name: item,
          path: relativePath,
          type: 'directory',
          lastModified: itemStat.mtime
        });
      } else {
        const extension = item.includes('.') ? item.split('.').pop()?.toLowerCase() : '';
        filesList.push({
          name: item,
          path: relativePath,
          type: 'file',
          size: itemStat.size,
          extension,
          lastModified: itemStat.mtime
        });
      }
    }

    // Sort: directories first, then files alphabetically
    filesList.sort((a, b) => {
      if (a.type === 'directory' && b.type === 'file') return -1;
      if (a.type === 'file' && b.type === 'directory') return 1;
      return a.name.localeCompare(b.name);
    });

    console.log(`Found ${filesList.length} items in directory`);

    return NextResponse.json({
      success: true,
      files: filesList,
      currentPath: dirPath
    });

  } catch (error) {
    console.error('Directory listing error:', error);
    return NextResponse.json(
      { error: 'Failed to list directory contents' },
      { status: 500 }
    );
  }
}