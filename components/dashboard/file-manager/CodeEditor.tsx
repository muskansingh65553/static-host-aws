'use client'

import { useState, useEffect } from 'react'
import { Button } from '@heroui/button'
import { Card, CardBody } from '@heroui/card'
import { Spinner } from '@heroui/spinner'
import { toast } from 'react-hot-toast'
import { Dropdown, DropdownTrigger, DropdownMenu, DropdownItem } from '@heroui/dropdown'

// Import Monaco Editor components
import Editor, { Monaco } from '@monaco-editor/react'
import { editor } from 'monaco-editor'

interface CodeEditorProps {
  projectSlug: string
  filePath: string | null
  onFileSaved: () => void
  isFullscreen?: boolean
}

export default function CodeEditor({ projectSlug, filePath, onFileSaved, isFullscreen = false }: CodeEditorProps) {
  const [content, setContent] = useState<string>('')  
  const [originalContent, setOriginalContent] = useState<string>('')  
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [language, setLanguage] = useState('plaintext')
  const [theme, setTheme] = useState('vs-dark')
  const [editorInstance, setEditorInstance] = useState<editor.IStandaloneCodeEditor | null>(null)
  
  // Detect language based on file extension
  const detectLanguage = (filePath: string): string => {
    if (!filePath) return 'plaintext'
    
    const extension = filePath.split('.').pop()?.toLowerCase() || ''
    
    switch (extension) {
      case 'html':
        return 'html'
      case 'css':
        return 'css'
      case 'js':
        return 'javascript'
      case 'json':
        return 'json'
      case 'md':
        return 'markdown'
      case 'ts':
        return 'typescript'
      case 'tsx':
        return 'typescriptreact'
      case 'jsx':
        return 'javascriptreact'
      case 'php':
        return 'php'
      case 'py':
        return 'python'
      case 'rb':
        return 'ruby'
      case 'go':
        return 'go'
      case 'java':
        return 'java'
      case 'c':
        return 'c'
      case 'cpp':
        return 'cpp'
      case 'cs':
        return 'csharp'
      case 'xml':
        return 'xml'
      case 'yml':
      case 'yaml':
        return 'yaml'
      case 'sql':
        return 'sql'
      case 'sh':
        return 'shell'
      case 'txt':
        return 'plaintext'
      default:
        return 'plaintext'
    }
  }
  
  // Fetch file content when filePath changes
  useEffect(() => {
    if (!filePath) {
      setContent('')
      setOriginalContent('')
      return
    }
    
    const fetchFileContent = async () => {
      setLoading(true)
      
      try {
        const response = await fetch(`/api/projects/${projectSlug}/file?path=${encodeURIComponent(filePath)}`)
        const data = await response.json()
        
        if (data.success) {
          setContent(data.content)
          setOriginalContent(data.content)
          setLanguage(detectLanguage(filePath))
        } else {
          console.error('Failed to fetch file content:', data.error)
          toast.error(data.error || 'Failed to load file content')
        }
      } catch (error) {
        console.error('Error fetching file content:', error)
        toast.error('Failed to load file content')
      } finally {
        setLoading(false)
      }
    }
    
    fetchFileContent()
  }, [filePath, projectSlug])
  
  // Handle editor mount
  const handleEditorDidMount = (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => {
    setEditorInstance(editor)
    
    // Add keyboard shortcut for save (Ctrl+S)
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      handleSave()
    })
  }
  
  // Handle content change
  const handleEditorChange = (value: string | undefined) => {
    setContent(value || '')
  }
  
  // Save file content
  const handleSave = async () => {
    if (!filePath || saving) return
    
    // If content hasn't changed, don't save
    if (content === originalContent) {
      toast.success('No changes to save')
      return
    }
    
    setSaving(true)
    
    try {
      const response = await fetch(`/api/projects/${projectSlug}/file`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          path: filePath,
          content
        })
      })
      
      const data = await response.json()
      
      if (data.success) {
        toast.success('File saved successfully')
        setOriginalContent(content) // Update original content
        onFileSaved() // Notify parent component
      } else {
        console.error('Failed to save file:', data.error)
        toast.error(data.error || 'Failed to save file')
      }
    } catch (error) {
      console.error('Error saving file:', error)
      toast.error('Failed to save file')
    } finally {
      setSaving(false)
    }
  }
  
  // Change editor theme
  const changeTheme = (newTheme: string) => {
    setTheme(newTheme)
  }
  
  // Get file name from path
  const getFileName = (path: string | null): string => {
    if (!path) return 'No file selected'
    return path.split('/').pop() || path
  }
  
  // Check if there are unsaved changes
  const hasUnsavedChanges = (): boolean => {
    return content !== originalContent
  }
  
  return (
    <Card className="w-full bg-gray-900/50 border border-gray-800">
      <CardBody>
        {/* Editor Header */}
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-lg font-semibold text-white">
              {filePath ? getFileName(filePath) : 'Code Editor'}
              {hasUnsavedChanges() && <span className="ml-2 text-xs text-yellow-400">(unsaved changes)</span>}
            </h3>
            {filePath && <p className="text-sm text-gray-400">{filePath}</p>}
          </div>
          
          <div className="flex gap-2">
            <Dropdown>
              <DropdownTrigger>
                <Button
                  size="sm"
                  variant="flat"
                >
                  Theme
                </Button>
              </DropdownTrigger>
              <DropdownMenu>
                <DropdownItem key="vs-dark" onClick={() => changeTheme('vs-dark')}>
                  Dark (Default)
                </DropdownItem>
                <DropdownItem key="vs" onClick={() => changeTheme('vs')}>
                  Light
                </DropdownItem>
                <DropdownItem key="hc-black" onClick={() => changeTheme('hc-black')}>
                  High Contrast Dark
                </DropdownItem>
              </DropdownMenu>
            </Dropdown>
            
            <Button
              size="sm"
              color="primary"
              isDisabled={!filePath || saving || !hasUnsavedChanges()}
              isLoading={saving}
              onClick={handleSave}
            >
              Save
            </Button>
          </div>
        </div>
        
        {/* Editor */}
        <div className={`border border-gray-800 rounded-lg overflow-hidden ${isFullscreen ? 'h-[calc(100vh-220px)]' : 'h-[500px]'}`}>
          {!filePath ? (
            <div className="flex flex-col justify-center items-center h-full bg-gray-800/30">
              <p className="text-gray-400 mb-2">No file selected</p>
              <p className="text-sm text-gray-500">Select a file from the file manager to edit</p>
            </div>
          ) : loading ? (
            <div className="flex justify-center items-center h-full bg-gray-800/30">
              <Spinner size="md" color="primary" />
            </div>
          ) : (
            <Editor
              height="100%"
              language={language}
              value={content}
              theme={theme}
              onChange={handleEditorChange}
              onMount={handleEditorDidMount}
              options={{
                minimap: { enabled: true },
                fontSize: 14,
                wordWrap: 'on',
                automaticLayout: true,
                scrollBeyondLastLine: false,
                lineNumbers: 'on',
                renderLineHighlight: 'all',
                tabSize: 2,
                cursorBlinking: 'smooth',
              }}
            />
          )}
        </div>
        
        {/* Editor Footer */}
        <div className="flex justify-between items-center mt-2">
          <div className="text-xs text-gray-500">
            {filePath && `Language: ${language}`}
          </div>
          <div className="text-xs text-gray-500">
            Press Ctrl+S to save
          </div>
        </div>
      </CardBody>
    </Card>
  )
}