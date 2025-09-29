import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import prisma from '@/lib/prisma'
import path from 'path'
import fs from 'fs/promises'
import { getProjectPath } from '@/lib/file-utils'

export async function POST(req: NextRequest, { params }: { params: { slug: string } }) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    
    const userId = session.user.id
    const { slug } = params
    
    // Get project to verify ownership
    const project = await prisma.project.findFirst({
      where: {
        slug,
        userId
      }
    })
    
    if (!project) {
      return NextResponse.json({ success: false, error: 'Project not found' }, { status: 404 })
    }
    
    // Parse request body
    const { oldPath, newName } = await req.json()
    
    if (!oldPath || !newName) {
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 })
    }
    
    // Validate new name (no special characters except for allowed ones)
    if (!/^[\w\-. ]+$/.test(newName)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid name. Only alphanumeric characters, hyphens, underscores, periods, and spaces are allowed.'
      }, { status: 400 })
    }
    
    // Prevent path traversal attacks
    if (oldPath.includes('..')) {
      return NextResponse.json({ success: false, error: 'Invalid path' }, { status: 400 })
    }
    
    // Get project root path
    const projectPath = getProjectPath(userId, slug)
    
    // Construct absolute paths
    const oldAbsolutePath = path.join(projectPath, oldPath)
    
    // Check if old path exists
    try {
      await fs.access(oldAbsolutePath)
    } catch (error) {
      return NextResponse.json({ success: false, error: 'File or directory not found' }, { status: 404 })
    }
    
    // Get directory and file name from old path
    const directory = path.dirname(oldPath)
    const newPath = directory === '.' ? newName : `${directory}/${newName}`
    const newAbsolutePath = path.join(projectPath, newPath)
    
    // Check if new path already exists
    try {
      await fs.access(newAbsolutePath)
      return NextResponse.json({ success: false, error: 'A file or directory with this name already exists' }, { status: 400 })
    } catch (error) {
      // This is expected - the new path should not exist
    }
    
    // Rename file or directory
    await fs.rename(oldAbsolutePath, newAbsolutePath)
    
    return NextResponse.json({
      success: true,
      oldPath,
      newPath
    })
  } catch (error) {
    console.error('Error renaming file or directory:', error)
    return NextResponse.json({ success: false, error: 'Failed to rename file or directory' }, { status: 500 })
  }
}