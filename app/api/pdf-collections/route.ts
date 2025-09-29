import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/session'
import { prisma } from '@/lib/db'
import { formatDate, formatFileSize } from '@/lib/date-utils'

// GET - Fetch all PDF collections for the user
export async function GET(request: NextRequest) {
  console.log('=== PDF Collections API called ===')
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request)
    if (!session) {
      console.log('No session found, unauthorized')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('Fetching PDF collections for user:', session.userId)

    // Fetch user's PDF collections with their PDFs
    const collections = await prisma.pDFCollection.findMany({
      where: {
        userId: session.userId
      },
      include: {
        pdfs: {
          orderBy: {
            order: 'asc'
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    console.log('Found', collections.length, 'PDF collections for user')

    // Format the collections data
    const formattedCollections = collections.map(collection => ({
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
    }))

    return NextResponse.json({
      success: true,
      collections: formattedCollections
    })

  } catch (error) {
    console.error('PDF Collections fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST - Create a new PDF collection
export async function POST(request: NextRequest) {
  console.log('=== Create PDF Collection API called ===')
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request)
    if (!session) {
      console.log('No session found, unauthorized')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, slug, description, isPasswordProtected, password } = body

    console.log('Creating PDF collection:', { name, slug, isPasswordProtected })

    // Validate required fields
    if (!name || !slug) {
      return NextResponse.json(
        { error: 'Name and slug are required' },
        { status: 400 }
      )
    }

    // Check if slug already exists
    const existingCollection = await prisma.pDFCollection.findUnique({
      where: { slug }
    })

    if (existingCollection) {
      return NextResponse.json(
        { error: 'A collection with this slug already exists' },
        { status: 400 }
      )
    }

    // Hash password if provided
    let passwordHash = null
    if (isPasswordProtected && password) {
      const bcrypt = require('bcryptjs')
      passwordHash = await bcrypt.hash(password, 12)
    }

    // Create the PDF collection
    const collection = await prisma.pDFCollection.create({
      data: {
        name,
        slug,
        description: description || null,
        userId: session.userId,
        isPasswordProtected: isPasswordProtected || false,
        passwordHash
      }
    })

    console.log('PDF collection created successfully:', collection.id)

    return NextResponse.json({
      success: true,
      collection: {
        ...collection,
        formattedDate: formatDate(collection.createdAt),
        pdfCount: 0,
        totalSize: 0,
        formattedTotalSize: '0 B',
        pdfs: []
      }
    })

  } catch (error) {
    console.error('Create PDF collection error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 