import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/session'
import { prisma } from '@/lib/db'
import { formatDate, formatFileSize } from '@/lib/date-utils'

// GET - Fetch a specific PDF collection by slug
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  console.log('=== PDF Collection Details API called ===')
  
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

    console.log('Fetching PDF collection details for user from session:', session.userId)

    // Fetch the PDF collection with its PDFs
    const collection = await prisma.pDFCollection.findFirst({
      where: {
        slug: slug,
        userId: session.userId
      },
      include: {
        pdfs: {
          orderBy: {
            order: 'asc'
          }
        }
      }
    })

    if (!collection) {
      console.log('PDF collection not found')
      return NextResponse.json({ error: 'PDF collection not found' }, { status: 404 })
    }

    console.log('PDF collection found:', collection.name)
    console.log('PDF collection userId:', collection.userId)

    // Check if password is required
    const requiresPassword = collection.isPasswordProtected && !request.headers.get('x-password-validated')

    // Format the response
    const formattedCollection = {
      ...collection,
      formattedDate: formatDate(collection.createdAt),
      totalSize: collection.pdfs.reduce((sum, pdf) => sum + pdf.fileSize, 0),
      formattedTotalSize: formatFileSize(collection.pdfs.reduce((sum, pdf) => sum + pdf.fileSize, 0)),
      pdfCount: collection.pdfs.length,
      pdfs: collection.pdfs.map(pdf => ({
        ...pdf,
        formattedSize: formatFileSize(pdf.fileSize),
        formattedDate: formatDate(pdf.createdAt)
      }))
    }

    return NextResponse.json({
      success: true,
      collection: formattedCollection,
      requiresPassword
    })

  } catch (error) {
    console.error('PDF collection fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT - Update PDF collection
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  console.log('=== Update PDF Collection API called ===')
  
  // Await params to get the slug value
  const { slug } = await params;
  console.log('Slug:', slug)
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, description, isPasswordProtected, password } = body

    // Find the collection
    const collection = await prisma.pDFCollection.findFirst({
      where: {
        slug: slug,
        userId: session.userId
      }
    })

    if (!collection) {
      return NextResponse.json({ error: 'PDF collection not found' }, { status: 404 })
    }

    // Hash password if provided
    let passwordHash = collection.passwordHash
    if (isPasswordProtected && password) {
      const bcrypt = require('bcryptjs')
      passwordHash = await bcrypt.hash(password, 12)
    } else if (!isPasswordProtected) {
      passwordHash = null
    }

    // Update the collection
    const updatedCollection = await prisma.pDFCollection.update({
      where: { id: collection.id },
      data: {
        name: name || collection.name,
        description: description !== undefined ? description : collection.description,
        isPasswordProtected: isPasswordProtected !== undefined ? isPasswordProtected : collection.isPasswordProtected,
        passwordHash
      }
    })

    return NextResponse.json({
      success: true,
      collection: updatedCollection
    })

  } catch (error) {
    console.error('Update PDF collection error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE - Delete PDF collection
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  console.log('=== Delete PDF Collection API called ===')
  
  // Await params to get the slug value
  const { slug } = await params;
  console.log('Slug:', slug)
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Find the collection with its PDFs
    const collection = await prisma.pDFCollection.findFirst({
      where: {
        slug: slug,
        userId: session.userId
      },
      include: {
        pdfs: true
      }
    })

    if (!collection) {
      return NextResponse.json({ error: 'PDF collection not found' }, { status: 404 })
    }

    // Delete all PDF files from filesystem
    const fs = require('fs').promises
    const path = require('path')
    
    for (const pdf of collection.pdfs) {
      try {
        const fullPath = path.join(process.cwd(), 'public', pdf.filePath)
        await fs.unlink(fullPath)
        console.log('Deleted PDF file:', pdf.fileName)
      } catch (fileError) {
        console.error('Error deleting PDF file:', pdf.fileName, fileError)
      }
    }

    // Delete the collection (this will cascade delete the PDFs due to foreign key)
    await prisma.pDFCollection.delete({
      where: { id: collection.id }
    })

    console.log('PDF collection deleted successfully')

    return NextResponse.json({
      success: true,
      message: 'PDF collection deleted successfully'
    })

  } catch (error) {
    console.error('Delete PDF collection error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 