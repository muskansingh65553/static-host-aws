'use client'

import { useState, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import FileUpload from '@/components/dashboard/file-upload'
import ProjectsTable from '@/components/dashboard/projects-table'

export default function ProjectsClient() {
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [mounted, setMounted] = useState(false)

  // Fix hydration issues by only rendering client components after mount
  useEffect(() => {
    setMounted(true)
    console.log('ProjectsClient component mounted')
  }, [])

  const handleUploadSuccess = () => {
    console.log('Upload successful, refreshing projects table')
    setRefreshTrigger(prev => prev + 1)
  }

  // Don't render client components until after hydration
  if (!mounted) {
    return (
      <div className="flex-1 bg-black relative overflow-hidden">
        <div className="relative z-10">
          <main className="container mx-auto px-6 py-8 max-w-7xl">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-white mb-2">Projects</h1>
              <p className="text-gray-400">Manage your static hosting projects and deployments.</p>
            </div>
            <div className="flex justify-center items-center py-12">
              <div className="animate-pulse">Loading...</div>
            </div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 bg-black relative overflow-hidden">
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
      
      {/* Subtle background grid for consistency */}
      <div className="absolute inset-0 opacity-2">
        <div className="absolute top-1/4 left-0 w-full h-px bg-gradient-to-r from-transparent via-orange-500/60 to-transparent"></div>
        <div className="absolute top-3/4 left-0 w-full h-px bg-gradient-to-r from-transparent via-red-500/40 to-transparent"></div>
        <div className="absolute top-0 left-1/4 w-px h-full bg-gradient-to-b from-transparent via-orange-400/40 to-transparent"></div>
        <div className="absolute top-0 right-1/4 w-px h-full bg-gradient-to-b from-transparent via-red-400/40 to-transparent"></div>
      </div>

      <div className="relative z-10">
        {/* Main Projects Content */}
        <main className="container mx-auto px-6 py-8 max-w-7xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Projects</h1>
            <p className="text-gray-400">Manage your static hosting projects and deployments.</p>
          </div>

          {/* File Upload Component */}
          <div className="mb-8">
            <FileUpload onUploadSuccess={handleUploadSuccess} />
          </div>

          {/* Projects Table */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-white mb-4">Your Projects</h2>
            <ProjectsTable refreshTrigger={refreshTrigger} />
          </div>
        </main>
      </div>
    </div>
  );
} 