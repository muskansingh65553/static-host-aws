'use client'

import { useState, useEffect } from 'react'
import { Table, TableHeader, TableColumn, TableBody, TableRow, TableCell } from '@heroui/table'
import { Button } from '@heroui/button'
import { Chip } from '@heroui/chip'
import { Dropdown, DropdownTrigger, DropdownMenu, DropdownItem } from '@heroui/dropdown'
import { Spinner } from '@heroui/spinner'
import { Link } from '@heroui/link'
import { toast } from 'react-hot-toast'
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, useDisclosure } from '@heroui/modal'
import PDFPasswordModal from './PDFPasswordModal'

interface Project {
  id: string
  name: string
  slug: string
  type: string
  fileName: string
  fileSize: number
  formattedSize: string
  formattedDate: string
  previewUrl: string
  createdAt: string
  isPasswordProtected?: boolean
  itemType?: 'project' | 'collection'
  fileCount?: number
}

interface ProjectsTableProps {
  refreshTrigger: number
}

export default function ProjectsTable({ refreshTrigger }: ProjectsTableProps) {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [projectToDelete, setProjectToDelete] = useState<{ id: string; name: string } | null>(null)
  const [projectToManage, setProjectToManage] = useState<Project | null>(null)
  const [mounted, setMounted] = useState(false)
  const { isOpen, onOpen, onClose } = useDisclosure()
  const { 
    isOpen: isPasswordModalOpen, 
    onOpen: onPasswordModalOpen, 
    onClose: onPasswordModalClose 
  } = useDisclosure()

  console.log('ProjectsTable rendered with refreshTrigger:', refreshTrigger)

  // Fix hydration issues by only rendering after mount
  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    fetchProjects()
  }, [refreshTrigger])

  const fetchProjects = async () => {
    console.log('Fetching projects...')
    try {
      setLoading(true)
      const response = await fetch('/api/projects')
      const data = await response.json()
      
      if (data.success) {
        console.log('Projects fetched successfully:', data.projects.length)
        setProjects(data.projects)
      } else {
        console.error('Failed to fetch projects:', data.error)
        toast.error(data.error || 'Failed to load projects')
      }
    } catch (error) {
      console.error('Error fetching projects:', error)
      toast.error('Failed to load projects')
    } finally {
      setLoading(false)
    }
  }

  const confirmDelete = (projectId: string, projectName: string) => {
    console.log('Confirming delete for project:', projectId, projectName)
    setProjectToDelete({ id: projectId, name: projectName })
    onOpen()
  }

  const handleDelete = async () => {
    if (!projectToDelete) return
    
    const { id: itemId, name: itemName } = projectToDelete
    const project = projects.find(p => p.id === itemId)
    const itemType = project?.itemType === 'collection' ? 'collection' : 'project'
    
    console.log('Deleting', itemType, ':', itemId, itemName)
    
    setDeleting(itemId)
    onClose()

    try {
      const response = await fetch(`/api/projects?id=${itemId}&type=${itemType}`, {
        method: 'DELETE',
      })

      const result = await response.json()
      console.log('Delete response:', result)

      if (result.success) {
        const itemTypeLabel = itemType === 'collection' ? 'PDF collection' : 'project'
        toast.success(`${itemTypeLabel} "${itemName}" deleted successfully`)
        setProjects(prev => prev.filter(p => p.id !== itemId))
      } else {
        console.error('Delete failed:', result.error)
        toast.error(result.error || `Failed to delete ${itemType}`)
      }
    } catch (error) {
      console.error(`Error deleting ${itemType}:`, error)
      toast.error(`Failed to delete ${itemType}`)
    } finally {
      setDeleting(null)
      setProjectToDelete(null)
    }
  }

  const handleManagePassword = (project: Project) => {
    console.log('Opening password modal for project:', project.name)
    setProjectToManage(project)
    onPasswordModalOpen()
  }

  const handlePasswordUpdate = (updatedProject: Project) => {
    console.log('Updating project in table:', updatedProject.name)
    setProjects(prev => 
      prev.map(p => 
        p.id === updatedProject.id 
          ? { ...p, isPasswordProtected: updatedProject.isPasswordProtected }
          : p
      )
    )
  }

  const getTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'zip':
        return 'warning'
      case 'html':
        return 'primary'
      case 'pdf':
        return 'danger'
      case 'pdf-collection':
        return 'danger'
      case 'css':
        return 'success'
      case 'js':
        return 'secondary'
      default:
        return 'default'
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'zip':
        return '📦'
      case 'html':
        return '🌐'
      case 'pdf':
        return '📄'
      case 'pdf-collection':
        return '📚'
      case 'css':
        return '🎨'
      case 'js':
        return '⚡'
      default:
        return '📁'
    }
  }

  // Don't render until mounted to prevent hydration issues
  if (!mounted) {
    return (
      <div className="flex justify-center items-center py-12">
        <Spinner size="lg" color="primary" />
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Spinner size="lg" color="primary" />
      </div>
    )
  }

  if (projects.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="mx-auto w-24 h-24 bg-gray-800 rounded-full flex items-center justify-center mb-6">
          <svg
            className="w-12 h-12 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            />
          </svg>
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">No Projects Yet</h3>
        <p className="text-gray-400 mb-6">Upload your first project to get started.</p>
      </div>
    )
  }

  return (
    <>
      <div className="bg-gray-900/50 border border-gray-800 rounded-lg overflow-hidden">
        <Table 
          aria-label="Projects table"
          classNames={{
            wrapper: "bg-transparent shadow-none",
            th: "bg-gray-800/50 text-gray-300 border-b border-gray-700",
            td: "border-b border-gray-800/50",
          }}
        >
          <TableHeader>
            <TableColumn>PROJECT</TableColumn>
            <TableColumn>TYPE</TableColumn>
            <TableColumn>SIZE</TableColumn>
            <TableColumn>CREATED</TableColumn>
            <TableColumn>ACTIONS</TableColumn>
          </TableHeader>
          <TableBody>
            {projects.map((project) => (
              <TableRow key={project.id} className="hover:bg-gray-800/30 transition-colors">
                <TableCell>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-white">{project.name}</p>
                      {(project.type === 'pdf' || project.type === 'pdf-collection') && project.isPasswordProtected && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-orange-500/20 text-orange-300 border border-orange-500/30">
                          <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                          </svg>
                          Protected
                        </span>
                      )}
                      {project.type === 'pdf-collection' && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-blue-500/20 text-blue-300 border border-blue-500/30">
                          📚 Collection
                        </span>
                      )}
                    </div>
                    <Link
                      href={project.previewUrl}
                      className="text-sm text-blue-400 hover:underline"
                    >
                      /{project.slug}
                    </Link>
                    <p className="text-xs text-gray-500">
                      {project.type === 'pdf-collection' 
                        ? `${project.fileCount} PDF files` 
                        : project.fileName
                      }
                    </p>
                  </div>
                </TableCell>
                <TableCell>
                  <Chip
                    color={getTypeColor(project.type)}
                    variant="flat"
                    size="sm"
                    startContent={<span className="text-xs">{getTypeIcon(project.type)}</span>}
                  >
                    {project.type.toUpperCase()}
                  </Chip>
                </TableCell>
                <TableCell>
                  <span className="text-gray-300">{project.formattedSize}</span>
                </TableCell>
                <TableCell>
                  <span className="text-gray-300">{project.formattedDate}</span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Dropdown>
                      <DropdownTrigger>
                        <Button
                          size="sm"
                          variant="light"
                          className="text-gray-400 hover:text-white"
                        >
                          ⋮
                        </Button>
                      </DropdownTrigger>
                      <DropdownMenu>
                        <DropdownItem key="preview" href={project.previewUrl} target="_blank">Preview</DropdownItem>
                        <DropdownItem key="copy" onPress={() => navigator.clipboard.writeText(`${window.location.origin}${project.previewUrl}`)}>Copy URL</DropdownItem>
{project.type.toLowerCase() !== 'pdf' && project.type.toLowerCase() !== 'pdf-collection' ? (
                          <DropdownItem key="manage">
                            <Link href={`/dashboard/projects/${project.slug}/manage`} className="flex w-full">
                              Manage
                            </Link>
                          </DropdownItem>
                        ) : null}
                        {(project.type === 'pdf' || project.type === 'pdf-collection') ? (
                          <DropdownItem 
                            key="manage-password"
                            onPress={() => handleManagePassword(project)}
                            startContent={
                              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                              </svg>
                            }
                          >
                            Manage Password
                          </DropdownItem>
                        ) : null}
                        <DropdownItem
                          key="delete"
                          className="text-danger"
                          color="danger"
                          onClick={() => confirmDelete(project.id, project.name)}
                        >
                          {deleting === project.id ? 'Deleting...' : 'Delete'}
                        </DropdownItem>
                      </DropdownMenu>
                    </Dropdown>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {/* Delete Confirmation Modal */}
        <Modal isOpen={isOpen} onClose={onClose} size="sm" backdrop="blur">
          <ModalContent>
            <ModalHeader className="flex flex-col gap-1">
              <h2 className="text-xl font-bold">Confirm Delete</h2>
            </ModalHeader>
            <ModalBody>
              <p className="text-gray-300">
                Are you sure you want to delete the project{' '}
                <span className="font-semibold text-white">"{projectToDelete?.name}"</span>?
              </p>
              <p className="text-sm text-gray-400 mt-2">
                This action cannot be undone. All files and data will be permanently removed.
              </p>
            </ModalBody>
            <ModalFooter>
              <Button 
                variant="light" 
                onPress={onClose}
                disabled={!!deleting}
              >
                Cancel
              </Button>
              <Button 
                color="danger"
                onPress={handleDelete}
                isLoading={!!deleting}
              >
                {deleting ? 'Deleting...' : 'Delete Project'}
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </div>

      {/* PDF Password Management Modal */}
      {projectToManage && (
        <PDFPasswordModal
          isOpen={isPasswordModalOpen}
          onClose={onPasswordModalClose}
          project={projectToManage}
          onUpdate={handlePasswordUpdate}
        />
      )}
    </>
  )
}