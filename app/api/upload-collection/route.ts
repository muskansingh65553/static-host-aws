import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/session'
import { prisma } from '@/lib/db'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'

export async function POST(request: NextRequest) {
  console.log('=== PDF Collection Upload API called ===')
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request)
    if (!session) {
      console.log('No session found, unauthorized')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('Processing collection upload for user:', session.userId)

    // Parse form data
    const formData = await request.formData()
    const files = formData.getAll('files') as File[]
    const collectionName = formData.get('collectionName') as string
    const collectionSlug = formData.get('collectionSlug') as string
    const isPasswordProtected = formData.get('isPasswordProtected') === 'true'
    const password = formData.get('password') as string

    console.log('Collection details:', {
      name: collectionName,
      slug: collectionSlug,
      fileCount: files.length,
      isPasswordProtected
    })

    // Validate required fields
    if (!collectionName || !collectionSlug || files.length === 0) {
      return NextResponse.json(
        { error: 'Collection name, slug, and files are required' },
        { status: 400 }
      )
    }

    // Validate all files are PDFs
    const nonPdfFiles = files.filter(file => file.type !== 'application/pdf')
    if (nonPdfFiles.length > 0) {
      return NextResponse.json(
        { error: 'All files must be PDF files for collection upload' },
        { status: 400 }
      )
    }

    // Check if slug already exists (both in projects and collections)
    const existingProject = await prisma.project.findUnique({
      where: { slug: collectionSlug }
    })
    
    const existingCollection = await prisma.pDFCollection.findUnique({
      where: { slug: collectionSlug }
    })

    if (existingProject || existingCollection) {
      return NextResponse.json(
        { error: 'A project or collection with this slug already exists' },
        { status: 400 }
      )
    }

    // Hash password if provided
    let passwordHash = null
    if (isPasswordProtected && password) {
      const bcrypt = require('bcryptjs')
      passwordHash = await bcrypt.hash(password, 12)
      console.log('Password hashed for collection protection')
    }

    // Create collection directory
    const collectionDir = join(process.cwd(), 'public', 'sites', session.userId, collectionSlug)
    if (!existsSync(collectionDir)) {
      await mkdir(collectionDir, { recursive: true })
      console.log('Created collection directory:', collectionDir)
    }

    // Create the PDF collection
    const collection = await prisma.pDFCollection.create({
      data: {
        name: collectionName,
        slug: collectionSlug,
        userId: session.userId,
        isPasswordProtected,
        passwordHash
      }
    })

    console.log('PDF collection created:', collection.id)

    // Upload and save each PDF file
    const uploadedPDFs = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      
      // Generate safe filename
      const timestamp = Date.now()
      const randomSuffix = Math.random().toString(36).substring(2, 8)
      const safeFileName = `${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}_${timestamp}_${randomSuffix}.pdf`
      
      // Save file to disk
      const filePath = join(collectionDir, safeFileName)
      const bytes = await file.arrayBuffer()
      const buffer = Buffer.from(bytes)
      await writeFile(filePath, buffer)
      
      console.log('Saved PDF file:', safeFileName)
      
      // Create PDF file record
      const pdfFile = await prisma.pDFFile.create({
        data: {
          name: file.name.replace(/\.pdf$/i, ''), // Remove .pdf extension for display name
          fileName: safeFileName,
          fileSize: file.size,
          filePath: `/sites/${session.userId}/${collectionSlug}/${safeFileName}`,
          collectionId: collection.id,
          order: i + 1
        }
      })
      
      uploadedPDFs.push(pdfFile)
    }

    console.log('All PDF files uploaded successfully. Total:', uploadedPDFs.length)

    // Return success response
    return NextResponse.json({
      success: true,
      collection: {
        id: collection.id,
        name: collection.name,
        slug: collection.slug,
        isPasswordProtected: collection.isPasswordProtected,
        pdfCount: uploadedPDFs.length,
        totalSize: uploadedPDFs.reduce((sum, pdf) => sum + pdf.fileSize, 0),
        previewUrl: `/pdf/${collection.slug}`,
        createdAt: collection.createdAt
      },
      pdfs: uploadedPDFs.map(pdf => ({
        id: pdf.id,
        name: pdf.name,
        fileName: pdf.fileName,
        fileSize: pdf.fileSize
      }))
    })

  } catch (error) {
    console.error('Collection upload error:', error)
    return NextResponse.json(
      { error: 'Internal server error during collection upload' },
      { status: 500 }
    )
  }
} 