'use client'

import { useState, useCallback } from 'react'
import { Button } from '@heroui/button'
import { Card, CardBody } from '@heroui/card'
import { Input } from '@heroui/input'
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, useDisclosure } from '@heroui/modal'
import { Checkbox } from '@heroui/checkbox'
import { toast } from 'react-hot-toast'

interface FileUploadProps {
  onUploadSuccess: () => void
}

interface ProjectDetails {
  name: string
  slug: string
  password?: string
  isPasswordProtected?: boolean
}

export default function FileUpload({ onUploadSuccess }: FileUploadProps) {
  const [dragActive, setDragActive] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [projectDetails, setProjectDetails] = useState<ProjectDetails>({ 
    name: '', 
    slug: '',
    password: '',
    isPasswordProtected: false
  })
  const { isOpen, onOpen, onClose } = useDisclosure()

  console.log('FileUpload component rendered')

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    const droppedFiles = Array.from(e.dataTransfer.files)
    console.log('Files dropped:', droppedFiles.map(f => f.name))
    
    if (droppedFiles.length > 0) {
      handleFileSelection(droppedFiles)
    }
  }, [])

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files ? Array.from(e.target.files) : []
    console.log('Files selected via input:', selectedFiles.map(f => f.name))
    
    if (selectedFiles.length > 0) {
      handleFileSelection(selectedFiles)
    }
  }

  const handleFileSelection = (selectedFiles: File[]) => {
    console.log('Processing file selection:', selectedFiles.map(f => f.name))
    
    // Validate file types
    const allowedTypes = [
      'application/zip',
      'text/html',
      'text/css',
      'application/javascript',
      'text/javascript',
      'application/pdf'
    ]
    
    const invalidFiles = selectedFiles.filter(file => !allowedTypes.includes(file.type))
    if (invalidFiles.length > 0) {
      console.log('Invalid file types:', invalidFiles.map(f => f.type))
      toast.error('Invalid file type(s). Please upload ZIP, HTML, CSS, JS, or PDF files.')
      return
    }

    // Validate file sizes (50MB limit per file)
    const maxSize = 50 * 1024 * 1024
    const oversizedFiles = selectedFiles.filter(file => file.size > maxSize)
    if (oversizedFiles.length > 0) {
      console.log('Files too large:', oversizedFiles.map(f => f.name))
      toast.error('Some files are too large. Maximum size is 50MB per file.')
      return
    }

    // Check if all files are PDFs (for collection) or single file
    const pdfFiles = selectedFiles.filter(file => file.type === 'application/pdf')
    const nonPdfFiles = selectedFiles.filter(file => file.type !== 'application/pdf')
    
    if (selectedFiles.length > 1) {
      // Multiple files - must all be PDFs for collection
      if (nonPdfFiles.length > 0) {
        toast.error('Multiple file upload is only supported for PDF collections. Please select only PDF files or upload one file at a time.')
        return
      }
      
      // Multiple PDFs - create collection
      setFiles(selectedFiles)
      setFile(null)
      
      // Generate default collection name and slug
      const defaultName = `PDF Collection ${new Date().toLocaleDateString()}`
      const defaultSlug = `pdf-collection-${Date.now()}`
      
      setProjectDetails({
        name: defaultName,
        slug: defaultSlug,
        password: '',
        isPasswordProtected: false
      })
    } else {
      // Single file
      const selectedFile = selectedFiles[0]
      setFile(selectedFile)
      setFiles([])
      
      // Generate default project name and slug
      const defaultName = selectedFile.name.replace(/\.[^/.]+$/, '') // Remove extension
      const defaultSlug = defaultName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
      
      setProjectDetails({
        name: defaultName,
        slug: defaultSlug,
        password: '',
        isPasswordProtected: false
      })
    }
    
    onOpen()
  }

  const handleUpload = async () => {
    if ((!file && files.length === 0) || !projectDetails.name || !projectDetails.slug) {
      toast.error('Please fill in all project details.')
      return
    }

    // Validate password for PDF files/collections if protection is enabled
    if ((file?.type === 'application/pdf' || files.length > 0) && projectDetails.isPasswordProtected) {
      if (!projectDetails.password || projectDetails.password.length < 6) {
        toast.error('Password must be at least 6 characters long.')
        return
      }
    }

    console.log('Starting upload process...')
    setUploading(true)

    try {
      if (files.length > 0) {
        // Multiple PDF files - create collection
        console.log('Creating PDF collection with', files.length, 'files')
        
        const formData = new FormData()
        
        // Add all PDF files
        files.forEach((file, index) => {
          formData.append(`files`, file)
        })
        
        formData.append('collectionName', projectDetails.name)
        formData.append('collectionSlug', projectDetails.slug)
        formData.append('isPasswordProtected', projectDetails.isPasswordProtected?.toString() || 'false')
        
        if (projectDetails.isPasswordProtected && projectDetails.password) {
          formData.append('password', projectDetails.password)
        }

        console.log('Sending collection upload request...')
        const response = await fetch('/api/upload-collection', {
          method: 'POST',
          body: formData,
        })

        const result = await response.json()
        console.log('Collection upload response:', result)

        if (result.success) {
          toast.success(`PDF Collection "${projectDetails.name}" created successfully!`)
          console.log('Collection upload successful, preview URL:', result.collection.previewUrl)
          
          // Reset form
          setFiles([])
          setProjectDetails({ 
            name: '', 
            slug: '',
            password: '',
            isPasswordProtected: false
          })
          onClose()
          onUploadSuccess()
        } else {
          console.error('Collection upload failed:', result.error)
          toast.error(result.error || 'Collection upload failed')
        }
      } else if (file) {
        // Single file upload
        const formData = new FormData()
        formData.append('file', file)
        formData.append('projectName', projectDetails.name)
        formData.append('projectSlug', projectDetails.slug)
        
        // Add password protection fields for PDF files
        if (file.type === 'application/pdf') {
          formData.append('isPasswordProtected', projectDetails.isPasswordProtected?.toString() || 'false')
          if (projectDetails.isPasswordProtected && projectDetails.password) {
            formData.append('password', projectDetails.password)
          }
        }

        console.log('Sending single file upload request...')
        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        })

        const result = await response.json()
        console.log('Upload response:', result)

        if (result.success) {
          toast.success(`Project "${projectDetails.name}" uploaded successfully!`)
          console.log('Upload successful, preview URL:', result.project.previewUrl)
          
          // Reset form
          setFile(null)
          setProjectDetails({ 
            name: '', 
            slug: '',
            password: '',
            isPasswordProtected: false
          })
          onClose()
          onUploadSuccess()
        } else {
          console.error('Upload failed:', result.error)
          toast.error(result.error || 'Upload failed')
        }
      }
    } catch (error) {
      console.error('Upload error:', error)
      toast.error('Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const formatFileSize = (bytes: number) => {
    const units = ['B', 'KB', 'MB', 'GB']
    let size = bytes
    let unitIndex = 0

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024
      unitIndex++
    }

    return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`
  }

  return (
    <>
      <Card className="w-full bg-gray-900/50 border-2 border-dashed border-gray-700 hover:border-orange-500/50 transition-all duration-300">
        <CardBody>
          <div
            className={`relative p-8 text-center transition-all duration-300 ${
              dragActive 
                ? 'bg-orange-500/10 border-orange-500' 
                : 'hover:bg-gray-800/30'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input
              type="file"
              id="fileInput"
              className="hidden"
              onChange={handleFileInput}
              accept=".zip,.html,.css,.js,.pdf"
              multiple
            />
            
            <div className="space-y-4">
              <div className="mx-auto w-16 h-16 bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center">
                <svg
                  className="w-8 h-8 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
              </div>
              
              <div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  Drop your files here
                </h3>
                <p className="text-gray-400 mb-4">
                  Upload ZIP, HTML, CSS, JS, or PDF files (max 50MB)<br/>
                  <span className="text-sm text-orange-400">💡 Select multiple PDFs to create a collection</span>
                </p>
              </div>
              
              <Button
                color="primary"
                variant="solid"
                className="bg-gradient-to-r from-orange-500 to-red-500 text-white font-medium"
                onClick={() => document.getElementById('fileInput')?.click()}
              >
                Choose Files
              </Button>
              
              <div className="text-sm text-gray-500 mt-4">
                <p>Supported formats:</p>
                <p className="text-gray-400">
                  <span className="text-orange-400">ZIP</span> (with index.html) • 
                  <span className="text-blue-400"> HTML</span> • 
                  <span className="text-green-400"> CSS</span> • 
                  <span className="text-yellow-400"> JS</span> • 
                  <span className="text-red-400"> PDF</span>
                </p>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Project Details Modal */}
      <Modal isOpen={isOpen} onClose={onClose} size="md" backdrop="blur">
        <ModalContent>
          <ModalHeader className="flex flex-col gap-1">
            <h2 className="text-xl font-bold">Project Details</h2>
            <p className="text-sm text-gray-400">Configure your project settings</p>
          </ModalHeader>
          
          <ModalBody>
            {/* Single file display */}
            {file && (
              <div className="mb-4 p-3 bg-gray-100 dark:bg-gray-800 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{file.name}</p>
                    <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                  </div>
                  <div className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs rounded">
                    {file.type.split('/')[1]?.toUpperCase() || 'FILE'}
                  </div>
                </div>
              </div>
            )}
            
            {/* Multiple files display */}
            {files.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-sm">PDF Collection ({files.length} files)</h4>
                  <div className="px-2 py-1 bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 text-xs rounded">
                    PDF COLLECTION
                  </div>
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {files.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
                      <div className="flex items-center gap-2">
                        <span className="text-red-500">📄</span>
                        <div>
                          <p className="font-medium text-xs">{file.name}</p>
                          <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded text-xs text-blue-600 dark:text-blue-400">
                  💡 These PDFs will be grouped into a single collection accessible via one URL
                </div>
              </div>
            )}
            
            <div className="space-y-4">
              <Input
                label="Project Name"
                placeholder="Enter project name"
                value={projectDetails.name}
                onChange={(e) => setProjectDetails(prev => ({ ...prev, name: e.target.value }))}
                variant="bordered"
                isRequired
              />
              
              <Input
                label="Project Slug"
                placeholder="Enter URL slug (e.g., my-awesome-site)"
                value={projectDetails.slug}
                onChange={(e) => {
                  const slug = e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9-]/g, '-')
                    .replace(/--+/g, '-')
                    .replace(/^-+|-+$/g, '')
                  setProjectDetails(prev => ({ ...prev, slug }))
                }}
                variant="bordered"
                description={`Your ${files.length > 0 ? 'collection' : 'site'} will be available at: ${files.length > 0 || file?.type === 'application/pdf' ? `/pdf/${projectDetails.slug}` : `/p/${projectDetails.slug}`}`}
                isRequired
              />

              {/* Password Protection Section for PDF files and collections */}
              {(file?.type === 'application/pdf' || files.length > 0) && (
                <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                  <Checkbox
                    isSelected={projectDetails.isPasswordProtected}
                    onValueChange={(isSelected) => setProjectDetails(prev => ({ 
                      ...prev, 
                      isPasswordProtected: isSelected,
                      password: isSelected ? prev.password : ''
                    }))}
                    color="primary"
                  >
                    <span className="text-sm">Password protect this {files.length > 0 ? 'collection' : 'PDF'}</span>
                  </Checkbox>
                  
                  {projectDetails.isPasswordProtected && (
                    <Input
                      type="password"
                      label="PDF Password"
                      placeholder="Enter password (min 6 characters)"
                      value={projectDetails.password || ''}
                      onChange={(e) => setProjectDetails(prev => ({ ...prev, password: e.target.value }))}
                      variant="bordered"
                      description={`Visitors will need this password to view the ${files.length > 0 ? 'collection' : 'PDF'}`}
                      isRequired
                      minLength={6}
                    />
                  )}
                </div>
              )}
            </div>
          </ModalBody>
          
          <ModalFooter>
            <Button 
              variant="light" 
              onPress={onClose}
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button
              className="bg-gradient-to-r from-orange-500 to-red-500 text-white"
              onPress={handleUpload}
              isLoading={uploading}
              disabled={!projectDetails.name || !projectDetails.slug || 
                       ((file?.type === 'application/pdf' || files.length > 0) && projectDetails.isPasswordProtected && (!projectDetails.password || projectDetails.password.length < 6))}
            >
              {uploading ? 'Uploading...' : files.length > 0 ? 'Create Collection' : 'Upload Project'}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  )
}