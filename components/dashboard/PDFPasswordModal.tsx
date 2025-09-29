'use client'

import React, { useState, useEffect } from 'react'
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter } from '@heroui/modal'
import { Button } from '@heroui/button'
import { Input } from '@heroui/input'
import { Checkbox } from '@heroui/checkbox'
import { Divider } from '@heroui/divider'
import { Chip } from '@heroui/chip'
import { toast } from 'react-hot-toast'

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
}

interface PDFPasswordModalProps {
  isOpen: boolean
  onClose: () => void
  project: Project
  onUpdate: (updatedProject: Project) => void
}

export default function PDFPasswordModal({ 
  isOpen, 
  onClose, 
  project, 
  onUpdate 
}: PDFPasswordModalProps) {
  const [updating, setUpdating] = useState(false)
  const [isPasswordProtected, setIsPasswordProtected] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    if (isOpen && project) {
      setIsPasswordProtected(project.isPasswordProtected || false)
      setNewPassword('')
      setConfirmPassword('')
      setShowPassword(false)
      setShowConfirmPassword(false)
    }
  }, [isOpen, project])

  const handleClose = () => {
    setNewPassword('')
    setConfirmPassword('')
    setIsPasswordProtected(project.isPasswordProtected || false)
    setShowPassword(false)
    setShowConfirmPassword(false)
    onClose()
  }

  const handlePasswordUpdate = async () => {
    if (isPasswordProtected) {
      if (!newPassword || newPassword.length < 6) {
        toast.error('Password must be at least 6 characters long')
        return
      }
      
      if (newPassword !== confirmPassword) {
        toast.error('Passwords do not match')
        return
      }
    }

    setUpdating(true)

    try {
      const response = await fetch(`/api/projects/${project.slug}/update-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          isPasswordProtected,
          password: isPasswordProtected ? newPassword : null
        }),
      })

      const result = await response.json()

      if (result.success) {
        // Determine the correct message based on the action taken
        const wasProtected = project.isPasswordProtected || false
        const willBeProtected = isPasswordProtected

        let successMessage = ''
        if (!wasProtected && willBeProtected) {
          successMessage = 'Password protection enabled successfully'
        } else if (wasProtected && !willBeProtected) {
          successMessage = 'Password protection disabled successfully'
        } else if (wasProtected && willBeProtected) {
          successMessage = 'Password updated successfully'
        } else {
          successMessage = 'Settings updated successfully'
        }

        toast.success(successMessage)
        
        // Update project and close modal
        const updatedProject = { ...project, isPasswordProtected }
        onUpdate(updatedProject)
        handleClose()
      } else {
        console.error('Password update failed:', result.error)
        toast.error(result.error || 'Failed to update password settings')
      }
    } catch (error) {
      console.error('Error updating password:', error)
      toast.error('Failed to update password settings')
    } finally {
      setUpdating(false)
    }
  }

  const isFormValid = !isPasswordProtected || (
    newPassword && 
    newPassword.length >= 6 && 
    newPassword === confirmPassword
  )

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={handleClose} 
      size="lg" 
      backdrop="blur"
      scrollBehavior="inside"
      classNames={{
        base: "bg-gray-900 border border-gray-700",
        header: "border-b border-gray-700",
        body: "py-6",
        footer: "border-t border-gray-700"
      }}
    >
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-red-500 rounded-lg flex items-center justify-content">
              <svg className="w-5 h-5 text-white mx-auto" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Manage PDF Password</h2>
              <p className="text-sm text-gray-400">{project.name}</p>
            </div>
          </div>
        </ModalHeader>
        
        <ModalBody>
          {/* Project Info */}
          <div className="bg-gray-800/50 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                </svg>
                <span className="font-medium text-white">{project.fileName}</span>
              </div>
              <Chip
                size="sm"
                variant="flat"
                color={project.isPasswordProtected ? 'warning' : 'success'}
                startContent={
                  project.isPasswordProtected ? (
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zM8 9V5.5a2 2 0 114 0V9H8z" clipRule="evenodd" />
                    </svg>
                  )
                }
              >
                {project.isPasswordProtected ? 'Protected' : 'Public'}
              </Chip>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-400">Size:</span>
                <span className="text-white ml-1">{project.formattedSize}</span>
              </div>
              <div>
                <span className="text-gray-400">Created:</span>
                <span className="text-white ml-1">{project.formattedDate}</span>
              </div>
            </div>
          </div>

          <Divider className="my-6" />

          {/* Password Protection Settings */}
          <div className="space-y-6">
            <div className="space-y-4">
              <Checkbox
                isSelected={isPasswordProtected}
                onValueChange={(selected) => {
                  setIsPasswordProtected(selected)
                  if (!selected) {
                    setNewPassword('')
                    setConfirmPassword('')
                    setShowPassword(false)
                    setShowConfirmPassword(false)
                  }
                }}
                color="primary"
                size="lg"
                classNames={{
                  wrapper: "mr-3"
                }}
              >
                <div>
                  <p className="text-white font-medium text-base">Enable password protection</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Require visitors to enter a password before viewing this PDF
                  </p>
                </div>
              </Checkbox>

              {isPasswordProtected && (
                <div className="space-y-4 ml-8 pl-6 border-l-2 border-orange-500/30">
                  <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <svg className="w-4 h-4 text-orange-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                      <p className="text-sm font-medium text-orange-300">Security Notice</p>
                    </div>
                    <p className="text-xs text-orange-200">
                      Choose a strong password that's difficult to guess. This password will be required every time someone accesses your PDF.
                    </p>
                  </div>

                  <Input
                    type={showPassword ? "text" : "password"}
                    label="New Password"
                    placeholder="Enter password (minimum 6 characters)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    variant="bordered"
                    isRequired
                    minLength={6}
                    size="lg"
                    startContent={
                      <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                      </svg>
                    }
                    endContent={
                      <button
                        className="focus:outline-none"
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <svg className="w-4 h-4 text-gray-400 hover:text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" />
                            <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4 text-gray-400 hover:text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                            <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                          </svg>
                        )}
                      </button>
                    }
                    classNames={{
                      input: "text-white",
                      inputWrapper: "bg-gray-800 border-gray-600"
                    }}
                  />
                  
                  <Input
                    type={showConfirmPassword ? "text" : "password"}
                    label="Confirm Password"
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    variant="bordered"
                    isRequired
                    minLength={6}
                    size="lg"
                    color={newPassword && confirmPassword && newPassword !== confirmPassword ? 'danger' : 'default'}
                    errorMessage={newPassword && confirmPassword && newPassword !== confirmPassword ? 'Passwords do not match' : ''}
                    startContent={
                      <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    }
                    endContent={
                      <button
                        className="focus:outline-none"
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      >
                        {showConfirmPassword ? (
                          <svg className="w-4 h-4 text-gray-400 hover:text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" />
                            <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4 text-gray-400 hover:text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                            <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                          </svg>
                        )}
                      </button>
                    }
                    classNames={{
                      input: "text-white",
                      inputWrapper: "bg-gray-800 border-gray-600"
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </ModalBody>
        
        <ModalFooter>
          <div className="flex items-center justify-between w-full">
            <div className="text-sm text-gray-400">
              {project.isPasswordProtected && (
                <span className="flex items-center gap-1">
                  <svg className="w-4 h-4 text-orange-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                  </svg>
                  Currently protected
                </span>
              )}
            </div>
            <div className="flex gap-3">
              <Button 
                variant="flat" 
                onPress={handleClose}
                disabled={updating}
                size="lg"
              >
                Cancel
              </Button>
              <Button
                color="primary"
                onPress={handlePasswordUpdate}
                isLoading={updating}
                isDisabled={!isFormValid}
                size="lg"
                className="bg-gradient-to-r from-orange-500 to-red-500 text-white font-medium"
              >
                {updating ? 'Updating...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
} 