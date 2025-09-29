import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/session'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  console.log('=== Test PDF Collection Creation API called ===')
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request)
    if (!session) {
      console.log('No session found, unauthorized')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('Creating test PDF collection for user:', session.userId)

    // Create a test PDF collection
    const collection = await prisma.pDFCollection.create({
      data: {
        name: 'Sample PDF Collection',
        slug: 'sample-collection',
        description: 'This is a sample PDF collection with multiple PDF files',
        userId: session.userId,
        isPasswordProtected: true,
        passwordHash: '$2a$12$LQv3c1yqBWVHxkd0LQ4YCOWz3SiVBkn6tc0JrXww0VpO5x0Uy5QjG' // password: "test123"
      }
    })

    // Create some sample PDF files (these would normally be uploaded)
    const samplePDFs = [
      {
        name: 'Financial Report Q1 2024',
        fileName: 'financial-report-q1-2024.pdf',
        fileSize: 1024000, // 1MB
        filePath: `/sites/${session.userId}/sample-collection/financial-report-q1-2024.pdf`,
        order: 1
      },
      {
        name: 'Marketing Strategy Document',
        fileName: 'marketing-strategy.pdf',
        fileSize: 2048000, // 2MB
        filePath: `/sites/${session.userId}/sample-collection/marketing-strategy.pdf`,
        order: 2
      },
      {
        name: 'Technical Specifications',
        fileName: 'tech-specs.pdf',
        fileSize: 512000, // 512KB
        filePath: `/sites/${session.userId}/sample-collection/tech-specs.pdf`,
        order: 3
      }
    ]

    // Create PDF file records
    for (const pdfData of samplePDFs) {
      await prisma.pDFFile.create({
        data: {
          ...pdfData,
          collectionId: collection.id
        }
      })
    }

    console.log('Test PDF collection created successfully:', collection.id)

    return NextResponse.json({
      success: true,
      message: 'Test PDF collection created successfully',
      collection: {
        ...collection,
        pdfCount: samplePDFs.length,
        accessUrl: `/pdf/${collection.slug}`,
        password: 'test123'
      }
    })

  } catch (error) {
    console.error('Test PDF collection creation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 