import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/session'

export async function GET(request: NextRequest) {
  try {
    // Get session from request
    const session = await getSessionFromRequest(request)
    
    if (!session) {
      return NextResponse.json({ authenticated: false, user: null })
    }
    
    // Check if session is still valid
    if (new Date(session.expiresAt) <= new Date()) {
      return NextResponse.json({ authenticated: false, user: null })
    }
    
    const user = {
      id: session.userId,
      email: session.email,
      name: session.name
    }
    
    return NextResponse.json({ authenticated: true, user })
  } catch (error) {
    console.error('Auth status error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}