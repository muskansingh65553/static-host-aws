import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/session'
import { prisma } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  console.log('=== Update Password API called ===')
  
  // Await params to get the slug value
  const { slug } = await params;
  console.log('Slug:', slug)
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request)
    if (!session) {
      console.log('No session found, unauthorized')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Parse request body
    const body = await request.json()
    const { isPasswordProtected, password } = body

    console.log('Updating password protection:', { isPasswordProtected, hasPassword: !!password })

    // Validate inputs
    if (isPasswordProtected && (!password || password.length < 6)) {
      console.log('Invalid password for protection')
      return NextResponse.json({ 
        error: 'Password must be at least 6 characters long when enabling protection' 
      }, { status: 400 })
    }

    // First try to find as a project
    const project = await prisma.project.findFirst({
      where: {
        slug: slug,
        userId: session.userId,
        type: 'pdf' // Only allow password protection for PDF files
      }
    })

    // If not found as project, try as PDF collection
    const collection = !project ? await prisma.pDFCollection.findFirst({
      where: {
        slug: slug,
        userId: session.userId
      }
    }) : null

    if (!project && !collection) {
      console.log('PDF project or collection not found or not owned by user')
      return NextResponse.json({ error: 'PDF project or collection not found' }, { status: 404 })
    }

    // Prepare update data
    let updateData: {
      isPasswordProtected: boolean
      passwordHash?: string | null
    } = {
      isPasswordProtected
    }

    // Hash password if protection is enabled
    if (isPasswordProtected && password) {
      console.log('Hashing new password')
      updateData.passwordHash = await bcrypt.hash(password, 12)
    } else if (!isPasswordProtected) {
      // Remove password hash if protection is disabled
      updateData.passwordHash = null
    }

    // Update project or collection in database
    if (project) {
      const updatedProject = await prisma.project.update({
        where: { id: project.id },
        data: updateData
      })

      console.log('Project password protection updated successfully')

      return NextResponse.json({
        success: true,
        message: isPasswordProtected 
          ? 'Password protection enabled successfully' 
          : 'Password protection disabled successfully',
        project: {
          id: updatedProject.id,
          isPasswordProtected: updatedProject.isPasswordProtected
        }
      })
    } else if (collection) {
      const updatedCollection = await prisma.pDFCollection.update({
        where: { id: collection.id },
        data: updateData
      })

      console.log('Collection password protection updated successfully')

      return NextResponse.json({
        success: true,
        message: isPasswordProtected 
          ? 'Password protection enabled successfully' 
          : 'Password protection disabled successfully',
        project: {
          id: updatedCollection.id,
          isPasswordProtected: updatedCollection.isPasswordProtected
        }
      })
    }

  } catch (error) {
    console.error('Password update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 