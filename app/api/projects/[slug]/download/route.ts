import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/session'
import { prisma } from '@/lib/db'
import { readFile } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  console.log('=== PDF Download API called ===')
  
  // Await params to get the slug value
  const { slug } = await params;
  console.log('Download requested for slug:', slug)
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request)
    let userId = session?.userId
    
    // If no session, check for the custom header set by middleware for PDF projects
    if (!session) {
      console.log('No session found, checking for custom header')
      const projectUserId = request.headers.get('x-project-user-id')
      
      if (projectUserId) {
        console.log('Using userId from custom header:', projectUserId)
        userId = projectUserId
      } else {
        console.log('No userId found in session or headers, checking if PDF is public')
        
        // For public PDF access, check if project exists and is PDF
        const project = await prisma.project.findFirst({
          where: {
            slug: slug,
            type: 'pdf'
          },
          select: {
            id: true,
            name: true,
            slug: true,
            type: true,
            fileName: true,
            userId: true,
            isPasswordProtected: true
          }
        })

        if (project) {
          console.log('Public PDF project found for download:', project.name)
          userId = project.userId
        } else {
          return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }
      }
    } else {
      console.log('Fetching project for download, user from session:', userId)
    }

    // Fetch project by slug
    const project = await prisma.project.findFirst({
      where: {
        slug: slug,
        userId: userId,
        type: 'pdf'
      },
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        fileName: true,
        fileSize: true,
        userId: true,
        isPasswordProtected: true
      }
    })

    if (!project) {
      console.log('PDF project not found for download')
      return NextResponse.json({ error: 'PDF not found' }, { status: 404 })
    }

    console.log('PDF project found for download:', project.name)

    // Construct the file path
    const filePath = join(process.cwd(), 'public', 'sites', project.userId, project.slug, project.fileName)
    
    // Check if file exists
    if (!existsSync(filePath)) {
      console.log('PDF file not found on disk:', filePath)
      return NextResponse.json({ error: 'PDF file not found' }, { status: 404 })
    }

    // Read the file
    const fileBuffer = await readFile(filePath)
    console.log('PDF file read successfully, size:', fileBuffer.length)

    // Create a safe filename
    const safeFileName = project.name ? 
      `${project.name.replace(/[^a-zA-Z0-9\-_\s]/g, '')}.pdf` : 
      `${project.slug}.pdf`

    // Return the file with proper headers
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeFileName}"`,
        'Content-Length': fileBuffer.length.toString(),
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    })

  } catch (error) {
    console.error('PDF download error:', error)
    return NextResponse.json(
      { error: 'Internal server error during download' },
      { status: 500 }
    )
  }
} 