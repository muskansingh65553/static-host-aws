import { NextRequest, NextResponse } from 'next/server'
import { deleteSessionCookie } from '@/lib/session'

export async function POST(request: NextRequest) {
  try {
    // Create response
    const response = NextResponse.json({
      message: 'Logout successful'
    })
    
    // Delete the session cookie
    deleteSessionCookie(response)
    
    // Also delete the old sessionId cookie if it exists (for backward compatibility)
    response.cookies.set({
      name: 'sessionId',
      value: '',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
      path: '/'
    })
    
    return response
    
  } catch (error) {
    console.error('Logout error:', error)
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}