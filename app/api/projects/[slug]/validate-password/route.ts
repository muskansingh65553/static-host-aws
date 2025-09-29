import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { formatDate, formatFileSize } from '@/lib/date-utils'

export async function POST(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  console.log('=== PDF Password Validation API called ===')
  
  // Await params to get the slug value
  const { slug } = await params;
  console.log('Slug:', slug)
  
  try {
    // Parse request body
    const body = await request.json()
    const { password } = body

    if (!password) {
      console.log('No password provided')
      return NextResponse.json({ error: 'Password is required' }, { status: 400 })
    }

    console.log('Validating password for PDF:', slug)

    // Fetch project by slug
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
        fileSize: true,
        filePath: true,
        userId: true,
        isPasswordProtected: true,
        passwordHash: true,
        createdAt: true,
        updatedAt: true
      }
    })

    if (!project) {
      console.log('Project not found')
      return NextResponse.json({ error: 'PDF not found' }, { status: 404 })
    }

    // Check if the PDF is password protected
    if (!project.isPasswordProtected || !project.passwordHash) {
      console.log('PDF is not password protected')
      return NextResponse.json({ 
        success: true, 
        isProtected: false,
        project: {
          ...project,
          previewUrl: `/pdf/${project.slug}`,
          formattedSize: formatFileSize(project.fileSize),
          formattedDate: formatDate(project.createdAt)
        }
      })
    }

    // Validate password
    const isPasswordValid = await bcrypt.compare(password, project.passwordHash)

    if (!isPasswordValid) {
      console.log('Invalid password provided')
      return NextResponse.json({ 
        error: 'Invalid password. Please try again.' 
      }, { status: 401 })
    }

    console.log('Password validated successfully')

    // Return project details on successful validation
    return NextResponse.json({
      success: true,
      isProtected: true,
      project: {
        ...project,
        passwordHash: undefined, // Don't return the hash
        previewUrl: `/pdf/${project.slug}`,
        formattedSize: formatFileSize(project.fileSize),
        formattedDate: formatDate(project.createdAt)
      }
    })

  } catch (error) {
    console.error('Password validation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

 