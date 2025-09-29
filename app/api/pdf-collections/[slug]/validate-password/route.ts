import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  console.log('=== PDF Collection Password Validation API called ===')
  
  // Await params to get the slug value
  const { slug } = await params;
  console.log('Slug:', slug)
  
  try {
    const body = await request.json()
    const { password } = body

    console.log('Validating password for PDF collection:', slug)

    if (!password) {
      return NextResponse.json(
        { error: 'Password is required' },
        { status: 400 }
      )
    }

    // Find the PDF collection
    const collection = await prisma.pDFCollection.findUnique({
      where: {
        slug: slug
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
      return NextResponse.json(
        { error: 'PDF collection not found' },
        { status: 404 }
      )
    }

    if (!collection.isPasswordProtected || !collection.passwordHash) {
      return NextResponse.json(
        { error: 'This collection is not password protected' },
        { status: 400 }
      )
    }

    // Verify password
    const bcrypt = require('bcryptjs')
    const isValidPassword = await bcrypt.compare(password, collection.passwordHash)

    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Invalid password' },
        { status: 401 }
      )
    }

    console.log('Password validated successfully')

    // Format the collection data
    const formattedCollection = {
      ...collection,
      totalSize: collection.pdfs.reduce((sum, pdf) => sum + pdf.fileSize, 0),
      pdfCount: collection.pdfs.length,
      pdfs: collection.pdfs.map(pdf => ({
        ...pdf,
        formattedSize: formatFileSize(pdf.fileSize)
      }))
    }

    return NextResponse.json({
      success: true,
      collection: formattedCollection
    })

  } catch (error) {
    console.error('Password validation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
} 