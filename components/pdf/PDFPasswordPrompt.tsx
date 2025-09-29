'use client'

import React, { useState } from 'react'
import { Card, CardBody } from '@heroui/card'
import { Input } from '@heroui/input'
import { Button } from '@heroui/button'
import { toast } from 'react-hot-toast'

interface PDFPasswordPromptProps {
  onSubmit: (password: string) => void
  projectName?: string
}

export default function PDFPasswordPrompt({ 
  onSubmit,
  projectName = 'PDF Document'
}: PDFPasswordPromptProps) {
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!password.trim()) {
      toast.error('Please enter a password')
      return
    }

    setLoading(true)
    
    try {
      // Call the onSubmit callback with the password
      onSubmit(password.trim())
      console.log('Password submitted')
    } catch (error) {
      console.error('Error handling password:', error)
      toast.error('Failed to process password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex justify-center items-center min-h-[500px] w-full bg-background">
      <Card className="max-w-md w-full mx-4">
        <CardBody className="p-8">
          <div className="text-center mb-6">
            <div className="mx-auto w-16 h-16 bg-primary rounded-full flex items-center justify-center mb-4">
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
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <h1 className="text-2xl font-bold mb-2">Protected PDF</h1>
            <p className="mb-2">{projectName}</p>
            <p className="text-sm text-default-500">
              This PDF is password protected. Please enter the password to view it.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="password"
              label="Password"
              placeholder="Enter PDF password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
              isRequired
              variant="bordered"
            />

            <Button
              type="submit"
              color="primary"
              className="w-full"
              isLoading={loading}
              disabled={loading}
            >
              {loading ? 'Verifying...' : 'Access PDF'}
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  )
}