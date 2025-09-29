import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/session'
import { prisma } from '@/lib/db'

export async function middleware(request: NextRequest) {
  console.log('Middleware called for:', request.nextUrl.pathname)
  
  // Check if the request is for the dashboard
  if (request.nextUrl.pathname.startsWith('/dashboard')) {
    try {
      // Get session from request
      const session = await getSessionFromRequest(request)
      
      // If no session or session is expired, redirect to login
      if (!session || new Date(session.expiresAt) <= new Date()) {
        console.log('No valid session, redirecting to login')
        return NextResponse.redirect(new URL('/login', request.url))
      }
      
      console.log('Valid session found for user:', session.userId)
      // Session is valid, continue
      return NextResponse.next()
      
    } catch (error) {
      console.error('Session verification error:', error)
      // If there's any error with session verification, redirect to login
      return NextResponse.redirect(new URL('/login', request.url))
    }
  }
  
  // Check if the request is for a public project route (/p/[slug])
  if (request.nextUrl.pathname.startsWith('/p/')) {
    console.log('Public project route, checking if PDF...')
    
    // Extract the slug from the path
    const slug = request.nextUrl.pathname.replace('/p/', '')
    
    try {
      // Get project by slug
      const project = await prisma.project.findUnique({
        where: { slug },
      })
      

    } catch (error) {
      console.error('Error checking project type:', error)
    }
    
    // For non-PDF projects or if there's an error, continue with the original route
    console.log('Continuing with original route')
    return NextResponse.next()
  }
  
  // Check if the request is for a PDF viewer route (/pdf/[slug])
  // This bypasses Next.js layouts and serves a static HTML shell for fullscreen PDF viewing
  if (request.nextUrl.pathname.startsWith('/pdf/')) {
    console.log('🔥 PDF MIDDLEWARE: Intercepting PDF route:', request.nextUrl.pathname)
    
    // Since we can't use Prisma in Edge Runtime, we'll default to the collection viewer
    // and let the client-side JavaScript determine the correct type via API calls
    console.log('🔥 PDF MIDDLEWARE: Serving collection viewer (will auto-detect type)')
    const url = request.nextUrl.clone()
    url.pathname = '/pdf-collection.html'
    return NextResponse.rewrite(url)
  }
  
  // Check if the request is for an API route for PDF viewer or download
  if (request.nextUrl.pathname.startsWith('/api/projects/') && !request.nextUrl.pathname.includes('/dashboard/')) {
    const slug = request.nextUrl.pathname.replace('/api/projects/', '').split('/')[0];
    console.log('API request for project with slug:', slug);
    
    try {
      // Get session from request
      const session = await getSessionFromRequest(request);
      
      // If no session, check if the project is a PDF and allow public access
      if (!session) {
        console.log('No session found, checking if PDF project for public access');
        
        // Find the project without userId filter
        const project = await prisma.project.findFirst({
          where: { slug }
        });
        
        if (project && project.type === 'pdf') {
          console.log('PDF project found, allowing public access');
          // For PDF projects, allow public access
          // We'll attach the userId to the request for the API route to use
          const requestHeaders = new Headers(request.headers);
          requestHeaders.set('x-project-user-id', project.userId);
          
          // Return the response with the modified headers
          return NextResponse.next({
            request: {
              headers: requestHeaders,
            },
          });
        }
      }
    } catch (error) {
      console.error('Error checking project type for API access:', error);
    }
  }
  
  // Check if the request is for PDF collection API routes
  if (request.nextUrl.pathname.startsWith('/api/pdf-collections/')) {
    const slug = request.nextUrl.pathname.replace('/api/pdf-collections/', '').split('/')[0];
    console.log('API request for PDF collection with slug:', slug);
    
    try {
      // Get session from request
      const session = await getSessionFromRequest(request);
      
      // If no session, check if the collection allows public access
      if (!session) {
        console.log('No session found, checking if PDF collection allows public access');
        
        // Find the collection without userId filter
        const collection = await prisma.pDFCollection.findFirst({
          where: { slug }
        });
        
        if (collection) {
          console.log('PDF collection found, allowing public access');
          // For PDF collections, allow public access
          // We'll attach the userId to the request for the API route to use
          const requestHeaders = new Headers(request.headers);
          requestHeaders.set('x-collection-user-id', collection.userId);
          
          // Return the response with the modified headers
          return NextResponse.next({
            request: {
              headers: requestHeaders,
            },
          });
        }
      }
    } catch (error) {
      console.error('Error checking PDF collection for API access:', error);
    }
  }
  
  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*', '/p/:path*', '/pdf/:path*', '/api/projects/:path*', '/api/pdf-collections/:path*']
}