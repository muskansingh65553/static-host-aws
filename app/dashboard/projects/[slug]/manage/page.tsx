'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { Spinner } from '@heroui/spinner'
import { Breadcrumbs, BreadcrumbItem } from '@heroui/breadcrumbs'
import FileManager from '@/components/dashboard/file-manager/FileManager'
import CodeEditor from '@/components/dashboard/file-manager/CodeEditor'
import { toast, Toaster } from 'react-hot-toast'
import { Button } from '@heroui/button'

interface Project {
  id: string
  name: string
  slug: string
  type: string
  fileName: string
  fileSize: number
  formattedSize?: string
  formattedDate?: string
  previewUrl?: string
  createdAt: string
}

export default function ManageProjectPage() {
  const params = useParams()
  const slug = params.slug as string
  
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [fileContent, setFileContent] = useState<string | null>(null)
  const [fileContentLoading, setFileContentLoading] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  
  console.log('ManageProjectPage rendered for slug:', slug)
  
  // Fetch project details
  useEffect(() => {
    const fetchProject = async () => {
      console.log('Fetching project details for slug:', slug)
      try {
        const response = await fetch(`/api/projects/${slug}`)
        const data = await response.json()
        
        if (data.success) {
          console.log('Project details fetched:', data.project)
          setProject(data.project)
          
          // After project is loaded, try to load index.html by default
          checkAndLoadIndexHtml()
        } else {
          console.error('Failed to fetch project:', data.error)
          toast.error(data.error || 'Failed to load project')
        }
      } catch (error) {
        console.error('Error fetching project:', error)
        toast.error('Failed to load project')
      } finally {
        setLoading(false)
      }
    }
    
    fetchProject()
  }, [slug])
  
  // Check if index.html exists and load it
  const checkAndLoadIndexHtml = async () => {
    console.log('Checking for index.html')
    try {
      // First check if files exist at root level
      const filesResponse = await fetch(`/api/projects/${slug}/files?path=`)
      const filesData = await filesResponse.json()
      
      if (filesData.success && filesData.files) {
        // Look for index.html
        const indexHtml = filesData.files.find(
          (file: any) => file.type === 'file' && file.name === 'index.html'
        )
        
        if (indexHtml) {
          console.log('Found index.html, loading it')
          handleFileSelect(indexHtml.path)
        } else {
          console.log('No index.html found at root level')
        }
      }
    } catch (error) {
      console.error('Error checking for index.html:', error)
    }
  }
  
  // Handle file selection
  const handleFileSelect = async (filePath: string) => {
    console.log('File selected:', filePath)
    setSelectedFile(filePath)
    
    // Only load content for editable files
    const fileExtension = filePath.split('.').pop()?.toLowerCase()
    const editableExtensions = ['html', 'css', 'js', 'txt', 'json', 'md']
    
    if (editableExtensions.includes(fileExtension || '')) {
      setFileContentLoading(true)
      
      try {
        const response = await fetch(`/api/projects/${slug}/file?path=${encodeURIComponent(filePath)}`)
        const data = await response.json()
        
        if (data.success) {
          console.log('File content loaded')
          setFileContent(data.content)
        } else {
          console.error('Failed to load file content:', data.error)
          toast.error(data.error || 'Failed to load file content')
          setFileContent(null)
        }
      } catch (error) {
        console.error('Error loading file content:', error)
        toast.error('Failed to load file content')
        setFileContent(null)
      } finally {
        setFileContentLoading(false)
      }
    } else {
      // For non-editable files, just show the file manager
      setFileContent(null)
    }
  }
  
  // Handle file save
  const handleFileSaved = () => {
    console.log('File saved callback')
    // You could refresh the file list here if needed
  }

  // Toggle fullscreen mode
  const toggleFullscreen = () => {
    console.log('Toggling fullscreen mode, current state:', isFullscreen)
    setIsFullscreen(!isFullscreen)
  }
  
  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Spinner size="lg" color="primary" />
      </div>
    )
  }
  
  if (!project) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-white mb-4">Project Not Found</h1>
        <p className="text-gray-400">The project you're looking for doesn't exist.</p>
      </div>
    )
  }
  
  return (
    <div className={`transition-all duration-300 ${isFullscreen ? 'p-0 m-0 absolute inset-0 z-50 bg-gray-950' : 'p-6'}`}>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#1f2937',
            color: '#fff',
            border: '1px solid #374151',
          },
        }}
      />
      
      {/* Breadcrumbs and Fullscreen Toggle */}
      <div className={`flex justify-between items-center ${isFullscreen ? 'p-4' : 'mb-6'}`}>
        <Breadcrumbs>
          <BreadcrumbItem href="/dashboard">Dashboard</BreadcrumbItem>
          <BreadcrumbItem href="/dashboard/projects">Projects</BreadcrumbItem>
          <BreadcrumbItem>{project.name}</BreadcrumbItem>
        </Breadcrumbs>
        
        <Button 
          size="sm" 
          variant="flat" 
          onClick={toggleFullscreen}
          className="flex items-center gap-1"
        >
          {isFullscreen ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
              </svg>
              Exit Fullscreen
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 8V5a2 2 0 0 1 2-2h3m6 0h3a2 2 0 0 1 2 2v3m0 6v3a2 2 0 0 1-2 2h-3m-6 0H5a2 2 0 0 1-2-2v-3" />
              </svg>
              Fullscreen
            </>
          )}
        </Button>
      </div>
      
      {/* Project Header */}
      <div className={isFullscreen ? 'px-4 pb-4' : 'mb-6'}>
        <h1 className="text-2xl font-bold text-white mb-2">{project.name}</h1>
        <div className="flex items-center gap-4">
          <p className="text-gray-400">/{project.slug}</p>
          <a 
            href={project.type === 'pdf' ? `/pdf/${project.slug}` : `/p/${project.slug}`} 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-orange-500 hover:text-orange-400 text-sm"
          >
            View Live Site
          </a>
        </div>
      </div>
      
      {/* File Manager and Code Editor in a side-by-side layout */}
      <div className={`grid grid-cols-1 ${isFullscreen ? 'md:grid-cols-5' : 'md:grid-cols-3'} gap-6 ${isFullscreen ? 'h-[calc(100vh-140px)]' : ''}`}>
        {/* File Manager (Sidebar) */}
        <div className={`${isFullscreen ? 'md:col-span-1' : 'md:col-span-1'} overflow-auto`}>
          <FileManager 
            projectSlug={project.slug} 
            onFileSelect={handleFileSelect}
            selectedFile={selectedFile}
          />
        </div>
        
        {/* Code Editor */}
        <div className={`${isFullscreen ? 'md:col-span-4' : 'md:col-span-2'}`}>
          {fileContentLoading ? (
            <div className="flex justify-center items-center py-12 bg-gray-900/50 border border-gray-800 rounded-lg">
              <Spinner size="md" color="primary" />
            </div>
          ) : (
            <CodeEditor
              projectSlug={project.slug}
              filePath={selectedFile}
              onFileSaved={handleFileSaved}
              isFullscreen={isFullscreen}
            />
          )}
        </div>
      </div>
    </div>
  )
}