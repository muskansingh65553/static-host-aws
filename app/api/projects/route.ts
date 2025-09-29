import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/session'
import { prisma } from '@/lib/db'
import { join } from 'path'
import { rm } from 'fs/promises'
import { formatDate, formatFileSize } from '@/lib/date-utils'

export async function GET(request: NextRequest) {
  console.log('=== Projects API called ===')
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request)
    if (!session) {
      console.log('No session found, unauthorized')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('Fetching projects for user:', session.userId)

    // Fetch user's projects
    const projects = await prisma.project.findMany({
      where: {
        userId: session.userId
      },
      orderBy: {
        createdAt: 'desc'
      },
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        fileName: true,
        fileSize: true,
        createdAt: true,
        updatedAt: true,
        isPasswordProtected: true
      }
    })

    // Fetch user's PDF collections
    const pdfCollections = await prisma.pDFCollection.findMany({
      where: {
        userId: session.userId
      },
      orderBy: {
        createdAt: 'desc'
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        createdAt: true,
        updatedAt: true,
        isPasswordProtected: true,
        pdfs: {
          select: {
            fileSize: true
          }
        }
      }
    })

    console.log('Found', projects.length, 'projects and', pdfCollections.length, 'PDF collections for user')

    // Add preview URLs to projects
    const projectsWithUrls = projects.map(project => ({
      ...project,
      previewUrl: project.type === 'pdf' ? `/pdf/${project.slug}` : `/p/${project.slug}`,
      formattedSize: formatFileSize(project.fileSize),
      formattedDate: formatDate(project.createdAt),
      itemType: 'project'
    }))

    // Add preview URLs to PDF collections
    const collectionsWithUrls = pdfCollections.map(collection => ({
      id: collection.id,
      name: collection.name,
      slug: collection.slug,
      type: 'pdf-collection',
      fileName: `${collection.pdfs.length} PDF files`,
      fileSize: collection.pdfs.reduce((total, pdf) => total + (pdf.fileSize || 0), 0),
      createdAt: collection.createdAt,
      updatedAt: collection.updatedAt,
      isPasswordProtected: collection.isPasswordProtected,
      previewUrl: `/pdf/${collection.slug}`,
      formattedSize: formatFileSize(collection.pdfs.reduce((total, pdf) => total + (pdf.fileSize || 0), 0)),
      formattedDate: formatDate(collection.createdAt),
      itemType: 'collection',
      fileCount: collection.pdfs.length
    }))

    // Combine and sort by creation date
    const allItems = [...projectsWithUrls, ...collectionsWithUrls].sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )

    return NextResponse.json({
      success: true,
      projects: allItems
    })

  } catch (error) {
    console.error('Projects fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  console.log('=== Delete Project API called ===')
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request)
    if (!session) {
      console.log('No session found, unauthorized')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const itemId = searchParams.get('id')
    const itemType = searchParams.get('type') || 'project'

    if (!itemId) {
      console.log('No item ID provided')
      return NextResponse.json({ error: 'Item ID required' }, { status: 400 })
    }

    console.log('Deleting', itemType, ':', itemId, 'for user:', session.userId)

    if (itemType === 'collection') {
      // Handle PDF collection deletion
      const collection = await prisma.pDFCollection.findFirst({
        where: {
          id: itemId,
          userId: session.userId
        },
        include: {
          pdfs: true
        }
      })

      if (!collection) {
        console.log('PDF collection not found or not owned by user')
        return NextResponse.json({ error: 'PDF collection not found' }, { status: 404 })
      }

      // Delete collection files from storage
      try {
        const collectionPath = join(process.cwd(), 'public', 'sites', session.userId, collection.slug)
        console.log('Deleting collection files from:', collectionPath)
        
        await rm(collectionPath, { recursive: true, force: true })
        console.log('Collection files deleted successfully')
      } catch (fileError) {
        console.error('Error deleting collection files:', fileError)
      }

      // Delete collection from database (this will cascade delete PDF files)
      const deletedCollection = await prisma.pDFCollection.deleteMany({
        where: {
          id: itemId,
          userId: session.userId
        }
      })

      if (deletedCollection.count === 0) {
        console.log('Collection not found in database')
        return NextResponse.json({ error: 'Collection not found in database' }, { status: 404 })
      }

      console.log('PDF collection deleted successfully')
      return NextResponse.json({
        success: true,
        message: 'PDF collection deleted successfully'
      })
    } else {
      // Handle regular project deletion
      const project = await prisma.project.findFirst({
        where: {
          id: itemId,
          userId: session.userId
        }
      })

      if (!project) {
        console.log('Project not found or not owned by user')
        return NextResponse.json({ error: 'Project not found' }, { status: 404 })
      }

    // Delete project files from storage
    try {
      // Get the project path
      const projectPath = join(process.cwd(), 'public', 'sites', session.userId, project.slug)
      console.log('Deleting project files from:', projectPath)
      
      // Delete the project directory recursively
      await rm(projectPath, { recursive: true, force: true })
      console.log('Project files deleted successfully')
    } catch (fileError) {
      console.error('Error deleting project files:', fileError)
      // Continue with database deletion even if file deletion fails
    }

      // Delete project from database
      const deletedProject = await prisma.project.deleteMany({
        where: {
          id: itemId,
          userId: session.userId
        }
      })

      if (deletedProject.count === 0) {
        console.log('Project not found in database')
        return NextResponse.json({ error: 'Project not found in database' }, { status: 404 })
      }

      console.log('Project deleted successfully from database and storage')

      return NextResponse.json({
        success: true,
        message: 'Project deleted successfully from database and storage'
      })
    }

  } catch (error) {
    console.error('Project deletion error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

