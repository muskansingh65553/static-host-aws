'use client'

import { useState, useEffect } from 'react'
import { Button } from '@heroui/button'
import { Card, CardBody } from '@heroui/card'
import { Spinner } from '@heroui/spinner'
import { Breadcrumbs, BreadcrumbItem } from '@heroui/breadcrumbs'
import { Dropdown, DropdownTrigger, DropdownMenu, DropdownItem } from '@heroui/dropdown'
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, useDisclosure } from '@heroui/modal'
import { Input } from '@heroui/input'
import { toast } from 'react-hot-toast'

interface FileItem {
  name: string
  path: string
  type: 'file' | 'directory'
  size?: number
  extension?: string
  lastModified?: Date
}

interface FileManagerProps {
  projectSlug: string
  onFileSelect: (filePath: string) => void
  selectedFile: string | null
}

export default function FileManager({ projectSlug, onFileSelect, selectedFile }: FileManagerProps) {
  const [files, setFiles] = useState<FileItem[]>([])
  const [loading, setLoading] = useState(true)
  const [currentPath, setCurrentPath] = useState('')
  const [pathHistory, setPathHistory] = useState<string[]>([])
  const [fileToDelete, setFileToDelete] = useState<FileItem | null>(null)
  const [fileToRename, setFileToRename] = useState<FileItem | null>(null)
  const [newFileName, setNewFileName] = useState('')
  const [newFolderName, setNewFolderName] = useState('')
  const [newFileContent, setNewFileContent] = useState('')
  const [newFileName2, setNewFileName2] = useState('')
  
  const { isOpen: isDeleteModalOpen, onOpen: onOpenDeleteModal, onClose: onCloseDeleteModal } = useDisclosure()
  const { isOpen: isRenameModalOpen, onOpen: onOpenRenameModal, onClose: onCloseRenameModal } = useDisclosure()
  const { isOpen: isNewFolderModalOpen, onOpen: onOpenNewFolderModal, onClose: onCloseNewFolderModal } = useDisclosure()
  const { isOpen: isNewFileModalOpen, onOpen: onOpenNewFileModal, onClose: onCloseNewFileModal } = useDisclosure()
  
  console.log('FileManager rendered for project:', projectSlug)
  
  // Fetch files for the current path
  const fetchFiles = async (path: string = '') => {
    console.log('Fetching files for path:', path || 'root')
    setLoading(true)
    
    try {
      const response = await fetch(`/api/projects/${projectSlug}/files?path=${encodeURIComponent(path)}`)
      const data = await response.json()
      
      if (data.success) {
        console.log('Files fetched:', data.files.length)
        setFiles(data.files)
        setCurrentPath(data.currentPath)
      } else {
        console.error('Failed to fetch files:', data.error)
        toast.error(data.error || 'Failed to load files')
      }
    } catch (error) {
      console.error('Error fetching files:', error)
      toast.error('Failed to load files')
    } finally {
      setLoading(false)
    }
  }
  
  // Initial load
  useEffect(() => {
    fetchFiles()
  }, [projectSlug])
  
  // Navigate to a directory
  const navigateToDirectory = (dirPath: string) => {
    console.log('Navigating to directory:', dirPath)
    setPathHistory(prev => [...prev, currentPath])
    fetchFiles(dirPath)
  }
  
  // Navigate back
  const navigateBack = () => {
    if (pathHistory.length === 0) return
    
    const previousPath = pathHistory[pathHistory.length - 1]
    console.log('Navigating back to:', previousPath)
    setPathHistory(prev => prev.slice(0, -1))
    fetchFiles(previousPath)
  }
  
  // Navigate to root
  const navigateToRoot = () => {
    console.log('Navigating to root')
    setPathHistory([])
    fetchFiles('')
  }
  
  // Handle file click
  const handleFileClick = (file: FileItem) => {
    if (file.type === 'directory') {
      navigateToDirectory(file.path)
    } else {
      console.log('File selected:', file.path)
      onFileSelect(file.path)
    }
  }
  
  // Delete file or directory
  const handleDelete = async () => {
    if (!fileToDelete) return
    
    console.log('Deleting:', fileToDelete.path)
    
    try {
      const response = await fetch(`/api/projects/${projectSlug}/file?path=${encodeURIComponent(fileToDelete.path)}`, {
        method: 'DELETE'
      })
      
      const data = await response.json()
      
      if (data.success) {
        console.log('File deleted successfully')
        toast.success(`${fileToDelete.name} deleted successfully`)
        fetchFiles(currentPath) // Refresh file list
      } else {
        console.error('Failed to delete file:', data.error)
        toast.error(data.error || 'Failed to delete file')
      }
    } catch (error) {
      console.error('Error deleting file:', error)
      toast.error('Failed to delete file')
    } finally {
      setFileToDelete(null)
      onCloseDeleteModal()
    }
  }
  
  // Rename file or directory
  const handleRename = async () => {
    if (!fileToRename || !newFileName) return
    
    console.log('Renaming:', fileToRename.path, 'to:', newFileName)
    
    try {
      const response = await fetch(`/api/projects/${projectSlug}/rename`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          oldPath: fileToRename.path,
          newName: newFileName
        })
      })
      
      const data = await response.json()
      
      if (data.success) {
        console.log('File renamed successfully')
        toast.success(`Renamed to ${newFileName} successfully`)
        fetchFiles(currentPath) // Refresh file list
      } else {
        console.error('Failed to rename file:', data.error)
        toast.error(data.error || 'Failed to rename file')
      }
    } catch (error) {
      console.error('Error renaming file:', error)
      toast.error('Failed to rename file')
    } finally {
      setFileToRename(null)
      setNewFileName('')
      onCloseRenameModal()
    }
  }
  
  // Create new folder
  const handleCreateFolder = async () => {
    if (!newFolderName) return
    
    console.log('Creating new folder:', newFolderName, 'in path:', currentPath)
    
    try {
      const response = await fetch(`/api/projects/${projectSlug}/folder`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          path: currentPath,
          folderName: newFolderName
        })
      })
      
      const data = await response.json()
      
      if (data.success) {
        console.log('Folder created successfully')
        toast.success(`Folder ${newFolderName} created successfully`)
        fetchFiles(currentPath) // Refresh file list
      } else {
        console.error('Failed to create folder:', data.error)
        toast.error(data.error || 'Failed to create folder')
      }
    } catch (error) {
      console.error('Error creating folder:', error)
      toast.error('Failed to create folder')
    } finally {
      setNewFolderName('')
      onCloseNewFolderModal()
    }
  }
  
  // Create new file
  const handleCreateFile = async () => {
    if (!newFileName2) return
    
    console.log('Creating new file:', newFileName2, 'in path:', currentPath)
    
    try {
      const response = await fetch(`/api/projects/${projectSlug}/file`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          path: currentPath ? `${currentPath}/${newFileName2}` : newFileName2,
          content: newFileContent
        })
      })
      
      const data = await response.json()
      
      if (data.success) {
        console.log('File created successfully')
        toast.success(`File ${newFileName2} created successfully`)
        fetchFiles(currentPath) // Refresh file list
      } else {
        console.error('Failed to create file:', data.error)
        toast.error(data.error || 'Failed to create file')
      }
    } catch (error) {
      console.error('Error creating file:', error)
      toast.error('Failed to create file')
    } finally {
      setNewFileName2('')
      setNewFileContent('')
      onCloseNewFileModal()
    }
  }
  
  // Format file size
  const formatFileSize = (bytes?: number): string => {
    if (bytes === undefined) return '';
    
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
  };
  
  // Get icon for file type
  const getFileIcon = (file: FileItem): string => {
    if (file.type === 'directory') return '📁';
    
    switch (file.extension) {
      case 'html':
        return '🌐';
      case 'css':
        return '🎨';
      case 'js':
        return '⚡';
      case 'json':
        return '📋';
      case 'md':
        return '📝';
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
      case 'svg':
        return '🖼️';
      case 'pdf':
        return '📄';
      case 'zip':
        return '📦';
      default:
        return '📄';
    }
  };
  
  // Get breadcrumb items
  const getBreadcrumbItems = () => {
    if (!currentPath) return [];
    
    const parts = currentPath.split('/');
    return parts.map((part, index) => {
      const path = parts.slice(0, index + 1).join('/');
      return { name: part, path };
    });
  };
  
  return (
    <Card className="w-full bg-gray-900/50 border border-gray-800">
      <CardBody>
        {/* File Manager Header */}
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-lg font-semibold text-white">File Manager</h3>
            <p className="text-sm text-gray-400">Manage your project files</p>
          </div>
          
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="flat"
              color="primary"
              onClick={onOpenNewFileModal}
            >
              New File
            </Button>
            
            <Button
              size="sm"
              variant="flat"
              color="primary"
              onClick={onOpenNewFolderModal}
            >
              New Folder
            </Button>
          </div>
        </div>
        
        {/* Navigation Breadcrumbs */}
        <div className="flex items-center mb-4 bg-gray-800/50 p-2 rounded-lg">
          <Button
            size="sm"
            variant="light"
            isIconOnly
            onClick={navigateToRoot}
            className="mr-2"
          >
            🏠
          </Button>
          
          {pathHistory.length > 0 && (
            <Button
              size="sm"
              variant="light"
              isIconOnly
              onClick={navigateBack}
              className="mr-2"
            >
              ⬅️
            </Button>
          )}
          
          {currentPath ? (
            <Breadcrumbs size="sm">
              <BreadcrumbItem onClick={() => navigateToRoot()}>root</BreadcrumbItem>
              {getBreadcrumbItems().map((item, index) => (
                <BreadcrumbItem 
                  key={index}
                  onClick={() => navigateToDirectory(item.path)}
                >
                  {item.name}
                </BreadcrumbItem>
              ))}
            </Breadcrumbs>
          ) : (
            <span className="text-sm text-gray-400">root</span>
          )}
        </div>
        
        {/* Files List */}
        <div className="bg-gray-800/30 rounded-lg overflow-hidden">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Spinner size="md" color="primary" />
            </div>
          ) : files.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-gray-400 mb-2">No files found in this directory</p>
              <div className="flex justify-center gap-2">
                <Button
                  size="sm"
                  variant="flat"
                  color="primary"
                  onClick={onOpenNewFileModal}
                >
                  Create File
                </Button>
                
                <Button
                  size="sm"
                  variant="flat"
                  color="primary"
                  onClick={onOpenNewFolderModal}
                >
                  Create Folder
                </Button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-gray-800">
              {files.map((file) => (
                <div 
                  key={file.path}
                  className={`flex items-center justify-between p-3 hover:bg-gray-800/50 cursor-pointer ${selectedFile === file.path ? 'bg-gray-800/70' : ''}`}
                  onClick={() => handleFileClick(file)}
                >
                  <div className="flex items-center">
                    <span className="mr-2 text-lg">{getFileIcon(file)}</span>
                    <div>
                      <p className="text-white font-medium">{file.name}</p>
                      {file.type === 'file' && (
                        <p className="text-xs text-gray-400">{formatFileSize(file.size)}</p>
                      )}
                    </div>
                  </div>
                  
                  <Dropdown>
                    <DropdownTrigger>
                      <Button
                        size="sm"
                        variant="light"
                        isIconOnly
                        onClick={(e) => e.stopPropagation()}
                      >
                        ⋮
                      </Button>
                    </DropdownTrigger>
                    <DropdownMenu>
                      {file.type === 'file' && (
                        <DropdownItem
                          key="edit"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleFileClick(file)
                          }}
                        >
                          Edit
                        </DropdownItem>
                      )}
                      <DropdownItem
                        key="rename"
                        onClick={(e) => {
                          e.stopPropagation()
                          setFileToRename(file)
                          setNewFileName(file.name)
                          onOpenRenameModal()
                        }}
                      >
                        Rename
                      </DropdownItem>
                      <DropdownItem
                        key="delete"
                        className="text-danger"
                        color="danger"
                        onClick={(e) => {
                          e.stopPropagation()
                          setFileToDelete(file)
                          onOpenDeleteModal()
                        }}
                      >
                        Delete
                      </DropdownItem>
                    </DropdownMenu>
                  </Dropdown>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardBody>
      
      {/* Delete Confirmation Modal */}
      <Modal isOpen={isDeleteModalOpen} onClose={onCloseDeleteModal} size="sm">
        <ModalContent>
          <ModalHeader className="flex flex-col gap-1">
            Confirm Delete
          </ModalHeader>
          <ModalBody>
            <p>
              Are you sure you want to delete 
              <span className="font-semibold"> {fileToDelete?.name}</span>?
              {fileToDelete?.type === 'directory' && ' All contents will be permanently deleted.'}
            </p>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onCloseDeleteModal}>
              Cancel
            </Button>
            <Button color="danger" onPress={handleDelete}>
              Delete
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
      
      {/* Rename Modal */}
      <Modal isOpen={isRenameModalOpen} onClose={onCloseRenameModal} size="sm">
        <ModalContent>
          <ModalHeader className="flex flex-col gap-1">
            Rename {fileToRename?.type === 'directory' ? 'Folder' : 'File'}
          </ModalHeader>
          <ModalBody>
            <Input
              label="New Name"
              placeholder="Enter new name"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              variant="bordered"
              autoFocus
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onCloseRenameModal}>
              Cancel
            </Button>
            <Button color="primary" onPress={handleRename} isDisabled={!newFileName}>
              Rename
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
      
      {/* New Folder Modal */}
      <Modal isOpen={isNewFolderModalOpen} onClose={onCloseNewFolderModal} size="sm">
        <ModalContent>
          <ModalHeader className="flex flex-col gap-1">
            Create New Folder
          </ModalHeader>
          <ModalBody>
            <Input
              label="Folder Name"
              placeholder="Enter folder name"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              variant="bordered"
              autoFocus
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onCloseNewFolderModal}>
              Cancel
            </Button>
            <Button color="primary" onPress={handleCreateFolder} isDisabled={!newFolderName}>
              Create
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
      
      {/* New File Modal */}
      <Modal isOpen={isNewFileModalOpen} onClose={onCloseNewFileModal}>
        <ModalContent>
          <ModalHeader className="flex flex-col gap-1">
            Create New File
          </ModalHeader>
          <ModalBody>
            <Input
              label="File Name"
              placeholder="Enter file name (e.g. index.html)"
              value={newFileName2}
              onChange={(e) => setNewFileName2(e.target.value)}
              variant="bordered"
              className="mb-4"
              autoFocus
            />
            <textarea
              className="w-full h-40 p-2 bg-gray-800 border border-gray-700 rounded-lg text-white font-mono text-sm"
              placeholder="File content (optional)"
              value={newFileContent}
              onChange={(e) => setNewFileContent(e.target.value)}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onCloseNewFileModal}>
              Cancel
            </Button>
            <Button color="primary" onPress={handleCreateFile} isDisabled={!newFileName2}>
              Create
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Card>
  )
}