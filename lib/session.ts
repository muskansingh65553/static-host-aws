import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

export interface User {
  id: string
  email: string
  name: string | null
}

export interface SessionPayload {
  userId: string
  email: string
  name: string | null
  expiresAt: Date
}

const secretKey = process.env.SESSION_SECRET || 'your-secret-key-change-in-production'
const encodedKey = new TextEncoder().encode(secretKey)

// Create a new session token
export async function createSession(user: User): Promise<string> {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
  const session: SessionPayload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    expiresAt,
  }

  return new SignJWT(session)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(encodedKey)
}

// Verify and decode session token
export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, encodedKey, {
      algorithms: ['HS256'],
    })
    return payload as SessionPayload
  } catch (error) {
    return null
  }
}

// Get session from cookies (server-side)
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get('session')?.value
  
  if (!token) return null
  
  return await verifySession(token)
}

// Get session from request (middleware)
export async function getSessionFromRequest(request: NextRequest): Promise<SessionPayload | null> {
  const token = request.cookies.get('session')?.value
  
  if (!token) return null
  
  return await verifySession(token)
}

// Set session cookie
export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set({
    name: 'session',
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/'
  })
}

// Delete session cookie
export function deleteSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: 'session',
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/'
  })
}

// Check if user is authenticated
export async function isAuthenticated(request?: NextRequest): Promise<boolean> {
  try {
    if (request) {
      const session = await getSessionFromRequest(request)
      return session !== null && new Date(session.expiresAt) > new Date()
    } else {
      const session = await getSession()
      return session !== null && new Date(session.expiresAt) > new Date()
    }
  } catch {
    return false
  }
}
