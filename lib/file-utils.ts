import { join } from 'path'
import { mkdir, writeFile, readFile } from 'fs/promises'
import { existsSync } from 'fs'
import { extract } from 'node-stream-zip'

export const ALLOWED_FILE_TYPES = {
  'application/zip': '.zip',
  'text/html': '.html',
  'text/css': '.css',
  'application/javascript': '.js',
  'text/javascript': '.js',
  'application/pdf': '.pdf',
} as const

export const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB

export function generateSlug(): string {
  console.log('Generating new project slug')
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  console.log('Generated slug:', result)
  return result
}

export function validateFileType(mimeType: string): boolean {
  console.log('Validating file type:', mimeType)
  const isValid = Object.keys(ALLOWED_FILE_TYPES).includes(mimeType)
  console.log('File type valid:', isValid)
  return isValid
}

export function validateFileSize(size: number): boolean {
  console.log('Validating file size:', size, 'bytes')
  const isValid = size <= MAX_FILE_SIZE
  console.log('File size valid:', isValid)
  return isValid
}

export async function ensureDirectoryExists(dirPath: string): Promise<void> {
  console.log('Ensuring directory exists:', dirPath)
  if (!existsSync(dirPath)) {
    await mkdir(dirPath, { recursive: true })
    console.log('Directory created:', dirPath)
  } else {
    console.log('Directory already exists:', dirPath)
  }
}

export async function saveFile(
  buffer: Buffer,
  fileName: string,
  projectPath: string
): Promise<string> {
  console.log('Saving file:', fileName, 'to:', projectPath)
  await ensureDirectoryExists(projectPath)
  const filePath = join(projectPath, fileName)
  await writeFile(filePath, buffer)
  console.log('File saved successfully:', filePath)
  return filePath
}

export async function extractZipFile(
  zipPath: string,
  extractPath: string
): Promise<void> {
  console.log('Extracting zip file from:', zipPath, 'to:', extractPath)
  await ensureDirectoryExists(extractPath)
  
  return new Promise((resolve, reject) => {
    const zip = new extract({
      file: zipPath,
      storeEntries: true
    })
    
    zip.extract(null, extractPath, (err) => {
      if (err) {
        console.error('Error extracting zip:', err)
        reject(err)
      } else {
        console.log('Zip extraction completed successfully')
        resolve()
      }
    })
  })
}

export function getProjectPath(userId: string, slug: string): string {
  const path = join(process.cwd(), 'public', 'sites', userId, slug)
  console.log('Generated project path:', path)
  return path
}

export function getFileExtension(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  console.log('File extension:', ext)
  return ext
}

export async function validateZipContents(zipPath: string): Promise<boolean> {
  console.log('Validating zip contents:', zipPath)
  
  return new Promise((resolve) => {
    const zip = new extract({
      file: zipPath,
      storeEntries: true
    })
    
    zip.on('ready', () => {
      const entries = Object.values(zip.entries())
      const hasIndexHtml = entries.some(entry => 
        entry.name.toLowerCase().includes('index.html') && !entry.isDirectory
      )
      console.log('Zip contains index.html:', hasIndexHtml)
      zip.close()
      resolve(hasIndexHtml)
    })
    
    zip.on('error', (err) => {
      console.error('Error reading zip:', err)
      resolve(false)
    })
  })
} 