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
    const { path: folderPath, folderName } = await req.json()
    
    if (folderName === undefined || folderName === '') {
      return NextResponse.json({ success: false, error: 'Folder name is required' }, { status: 400 })
    }
    
    // Validate folder name (no special characters except for allowed ones)
    if (!/^[\w\-. ]+$/.test(folderName)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid folder name. Only alphanumeric characters, hyphens, underscores, periods, and spaces are allowed.'
      }, { status: 400 })
    }
    
    // Prevent path traversal attacks
    if ((folderPath && folderPath.includes('..')) || folderName.includes('..')) {
      return NextResponse.json({ success: false, error: 'Invalid path' }, { status: 400 })
    }
    
    // Get project root path
    const projectPath = getProjectPath(userId, slug)
    
    // Construct the new folder path
    const newFolderRelativePath = folderPath ? `${folderPath}/${folderName}` : folderName
    const newFolderAbsolutePath = path.join(projectPath, newFolderRelativePath)
    
    // Check if folder already exists
    try {
      await fs.access(newFolderAbsolutePath)
      return NextResponse.json({ success: false, error: 'Folder already exists' }, { status: 400 })
    } catch (error) {
      // This is expected - the folder should not exist yet
    }
    
    // Create the folder
    await fs.mkdir(newFolderAbsolutePath, { recursive: true })
    
    return NextResponse.json({
      success: true,
      path: newFolderRelativePath
    })
  } catch (error) {
    console.error('Error creating folder:', error)
    return NextResponse.json({ success: false, error: 'Failed to create folder' }, { status: 500 })
  }
}