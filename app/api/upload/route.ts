import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/session'
import { prisma } from '@/lib/db'
import {
  validateFileType,
  validateFileSize,
  generateSlug,
  saveFile,
  extractZipFile,
  getProjectPath,
  getFileExtension,
  validateZipContents,
  ALLOWED_FILE_TYPES
} from '@/lib/file-utils'
import { join } from 'path'
import { unlink } from 'fs/promises'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  console.log('=== Upload API called ===')
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request)
    if (!session) {
      console.log('No session found, unauthorized')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('Session found for user:', session.userId)

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const projectName = formData.get('projectName') as string
    const projectSlug = formData.get('projectSlug') as string
    const isPasswordProtected = formData.get('isPasswordProtected') === 'true'
    const password = formData.get('password') as string

    console.log('Received file:', file?.name, 'size:', file?.size)
    console.log('Project details:', { projectName, projectSlug, isPasswordProtected })

    // Validate inputs
    if (!file) {
      console.log('No file provided')
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (!projectName || !projectSlug) {
      console.log('Missing project details')
      return NextResponse.json({ error: 'Project name and slug are required' }, { status: 400 })
    }

    // Validate password for PDF files if protection is enabled
    if (file.type === 'application/pdf' && isPasswordProtected) {
      if (!password || password.length < 6) {
        console.log('Invalid password for PDF protection')
        return NextResponse.json({ error: 'Password must be at least 6 characters long for PDF protection' }, { status: 400 })
      }
    }

    // Validate file type
    if (!validateFileType(file.type)) {
      console.log('Invalid file type:', file.type)
      return NextResponse.json({ 
        error: 'Invalid file type. Allowed types: ZIP, HTML, CSS, JS, PDF' 
      }, { status: 400 })
    }

    // Validate file size
    if (!validateFileSize(file.size)) {
      console.log('File too large:', file.size)
      return NextResponse.json({ 
        error: 'File too large. Maximum size is 50MB' 
      }, { status: 400 })
    }

    // Check if slug already exists
    const existingProject = await prisma.project.findUnique({
      where: { slug: projectSlug }
    })

    if (existingProject) {
      console.log('Slug already exists:', projectSlug)
      return NextResponse.json({ 
        error: 'Project slug already exists. Please choose a different one.' 
      }, { status: 400 })
    }

    // Convert file to buffer
    const buffer = Buffer.from(await file.arrayBuffer())
    console.log('File converted to buffer, size:', buffer.length)

    // Generate unique slug if not provided or collision
    let finalSlug = projectSlug
    let slugExists = true
    let attempts = 0
    
    while (slugExists && attempts < 10) {
      const existing = await prisma.project.findUnique({
        where: { slug: finalSlug }
      })
      
      if (!existing) {
        slugExists = false
      } else {
        finalSlug = projectSlug + '-' + generateSlug().substring(0, 4)
        attempts++
      }
    }

    console.log('Final slug determined:', finalSlug)

    // Get project path
    const projectPath = getProjectPath(session.userId, finalSlug)
    console.log('Project will be stored at:', projectPath)

    let fileType = getFileExtension(file.name)
    let finalFilePath = ''

    // Handle different file types
    if (file.type === 'application/zip') {
      console.log('Processing ZIP file')
      
      // Save zip temporarily
      const tempZipPath = join(projectPath, 'temp.zip')
      await saveFile(buffer, 'temp.zip', projectPath)
      
      // Validate zip contents
      const hasValidContents = await validateZipContents(tempZipPath)
      if (!hasValidContents) {
        console.log('Zip does not contain index.html')
        await unlink(tempZipPath).catch(() => {}) // Clean up temp file
        return NextResponse.json({ 
          error: 'ZIP file must contain an index.html file' 
        }, { status: 400 })
      }
      
      // Extract zip
      await extractZipFile(tempZipPath, projectPath)
      
      // Clean up temp zip file
      await unlink(tempZipPath).catch(() => {})
      
      finalFilePath = projectPath
      fileType = 'zip'
      
    } else {
      console.log('Processing single file')
      // Save single file
      const fileName = file.type === 'text/html' ? 'index.html' : file.name
      finalFilePath = await saveFile(buffer, fileName, projectPath)
    }

    // Prepare password hash if needed
    let passwordHash: string | null = null
    if (file.type === 'application/pdf' && isPasswordProtected && password) {
      console.log('Hashing password for PDF protection')
      passwordHash = await bcrypt.hash(password, 12)
    }

    // Save project to database
    console.log('Saving project to database')
    
    // First check if user exists
    const user = await prisma.user.findUnique({
      where: { id: session.userId }
    })
    
    if (!user) {
      console.error('User not found:', session.userId)
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }
    
    console.log('User found, creating project for user:', user.id)
    
    const project = await prisma.project.create({
      data: {
        name: projectName,
        slug: finalSlug,
        type: fileType,
        fileName: file.name,
        fileSize: file.size,
        filePath: finalFilePath,
        userId: user.id,
        isPasswordProtected: file.type === 'application/pdf' ? isPasswordProtected : false,
        passwordHash: passwordHash
      }
    })

    console.log('Project created successfully:', project.id)

    return NextResponse.json({
      success: true,
      project: {
        id: project.id,
        name: project.name,
        slug: project.slug,
        type: project.type,
        fileName: project.fileName,
        fileSize: project.fileSize,
        createdAt: project.createdAt,
        isPasswordProtected: project.isPasswordProtected,
        previewUrl: project.type === 'pdf' ? `/pdf/${project.slug}` : `/p/${project.slug}`
      }
    })

  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { error: 'Internal server error during upload' },
      { status: 500 }
    )
  }
}