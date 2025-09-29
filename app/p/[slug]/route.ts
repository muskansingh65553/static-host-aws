import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { join } from 'path'
import { readFile } from 'fs/promises'
import { existsSync } from 'fs'
import { createHash } from 'crypto'

// Define proper types for route parameters according to Next.js App Router conventions
// In Next.js 15, params is a Promise that needs to be awaited
type RouteParams = { params: Promise<{ slug: string }> }

export async function GET(
  request: NextRequest, 
  { params }: RouteParams
) {
  console.log('=== Public Project Route accessed ===');
  
  // Await params to get the slug value
  const { slug } = await params;
  console.log('Slug:', slug);
  
  try {
    // Get project by slug
    const project = await prisma.project.findUnique({
      where: { slug },
      include: {
        user: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });
    
    if (!project) {
      console.log('Project not found');
      const notFoundHtml = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>404 - Project Not Found</title>
          <style>
            body {
              font-family: system-ui, -apple-system, sans-serif;
              background-color: #000;
              color: #fff;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 100vh;
              margin: 0;
            }
            .container {
              text-align: center;
              max-width: 500px;
              padding: 2rem;
            }
            h1 {
              font-size: 2rem;
              margin-bottom: 1rem;
            }
            p {
              color: #9ca3af;
              margin-bottom: 2rem;
            }
            .btn {
              background: linear-gradient(to right, #f97316, #ef4444);
              color: white;
              padding: 0.75rem 1.5rem;
              border-radius: 0.5rem;
              font-weight: 500;
              text-decoration: none;
              display: inline-block;
              transition: all 0.2s;
            }
            .btn:hover {
              opacity: 0.9;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>404 - Project Not Found</h1>
            <p>The project you're looking for doesn't exist.</p>
            <a href="/" class="btn">Go Home</a>
          </div>
        </body>
        </html>
      `;
      return new NextResponse(notFoundHtml, { 
        status: 404,
        headers: { 'Content-Type': 'text/html' }
      });
    }
    
    console.log('Project found:', project.name);
    
    // Get project path and check if the file exists
    const projectPath = join(process.cwd(), 'public', 'sites', project.userId, project.slug);
    console.log('Looking for files in:', projectPath);
    
    let content: Buffer | null = null;
    let contentType = 'text/html; charset=utf-8';
    let filePath = '';
    
    // Handle different file types
    if (project.type === 'zip' || project.type === 'html') {
      // For zip or HTML files, look for index.html
      const indexPath = join(projectPath, 'index.html');
      if (existsSync(indexPath)) {
        console.log('Found HTML file, serving it');
        content = await readFile(indexPath);
        filePath = indexPath;
      }

    } else if (project.type === 'css') {
      // For CSS files
      const cssPath = join(projectPath, project.fileName);
      if (existsSync(cssPath)) {
        console.log('Found CSS file, serving it');
        content = await readFile(cssPath);
        contentType = 'text/css; charset=utf-8';
        filePath = cssPath;
      }
    } else if (project.type === 'js') {
      // For JavaScript files
      const jsPath = join(projectPath, project.fileName);
      if (existsSync(jsPath)) {
        console.log('Found JS file, serving it');
        content = await readFile(jsPath);
        contentType = 'application/javascript; charset=utf-8';
        filePath = jsPath;
      }
    }
    
    if (!content) {
      console.log('No content found for project');
      const noContentHtml = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Content Not Available</title>
          <style>
            body {
              font-family: system-ui, -apple-system, sans-serif;
              background-color: #000;
              color: #fff;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 100vh;
              margin: 0;
            }
            .container {
              text-align: center;
              max-width: 500px;
              padding: 2rem;
            }
            h1 {
              font-size: 2rem;
              margin-bottom: 1rem;
            }
            p {
              color: #9ca3af;
              margin-bottom: 2rem;
            }
            .btn {
              background: linear-gradient(to right, #f97316, #ef4444);
              color: white;
              padding: 0.75rem 1.5rem;
              border-radius: 0.5rem;
              font-weight: 500;
              text-decoration: none;
              display: inline-block;
              transition: all 0.2s;
            }
            .btn:hover {
              opacity: 0.9;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Content Not Available</h1>
            <p>The content for this project is not available.</p>
            <a href="/" class="btn">Go Home</a>
          </div>
        </body>
        </html>
      `;
      return new NextResponse(noContentHtml, { 
        status: 404,
        headers: { 'Content-Type': 'text/html' }
      });
    }
    
    if (content) {
      // Generate ETag based on content hash
      const contentHash = createHash('md5').update(content).digest('hex');
      const etag = `"${contentHash}"`;
      
      // Get the If-None-Match header from the request
      const ifNoneMatch = request.headers.get('If-None-Match');
      console.log('Request headers:', {
        'If-None-Match': ifNoneMatch,
        'If-Modified-Since': request.headers.get('If-Modified-Since')
      });
      console.log('Generated ETag:', etag);
      
      // Get the Last-Modified date (use project's updatedAt or file stats)
      const lastModified = project.updatedAt.toUTCString();
      const ifModifiedSince = request.headers.get('If-Modified-Since');
      
      // Check if we can return 304 Not Modified
      if (ifNoneMatch === etag || 
          (ifModifiedSince && new Date(ifModifiedSince) >= project.updatedAt)) {
        console.log('Returning 304 Not Modified - Cache HIT');
        const notModifiedResponse = new NextResponse(null, {
          status: 304,
          headers: {
            'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
            'ETag': etag,
            'Last-Modified': lastModified
          }
        });
        
        console.log('304 Response headers:', {
          'Cache-Control': notModifiedResponse.headers.get('Cache-Control'),
          'ETag': notModifiedResponse.headers.get('ETag'),
          'Last-Modified': notModifiedResponse.headers.get('Last-Modified')
        });
        
        return notModifiedResponse;
      }
      
      // Return the content with caching headers
      console.log('Returning content with caching headers - Cache MISS');
      const response = new NextResponse(content, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
          'ETag': etag,
          'Last-Modified': lastModified
        },
      });
      
      console.log('Response headers:', {
        'Content-Type': response.headers.get('Content-Type'),
        'Cache-Control': response.headers.get('Cache-Control'),
        'ETag': response.headers.get('ETag'),
        'Last-Modified': response.headers.get('Last-Modified')
      });
      
      return response;
    }
    
    // The following code is now redundant since we have a conditional return above
    // Remove this code block
    /*
    // Return the content with the appropriate content type
    return new NextResponse(content, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
        'ETag': `"${Buffer.from(project.id).toString('base64')}-${project.updatedAt?.getTime() || Date.now()}"`,
      },
    });
    */
    
  } catch (error) {
    console.error('Error serving project:', error);
    const errorHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Server Error</title>
        <style>
          body {
            font-family: system-ui, -apple-system, sans-serif;
            background-color: #000;
            color: #fff;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
          }
          .container {
            text-align: center;
            max-width: 500px;
            padding: 2rem;
          }
          h1 {
            font-size: 2rem;
            margin-bottom: 1rem;
          }
          p {
            color: #9ca3af;
            margin-bottom: 2rem;
          }
          .btn {
            background: linear-gradient(to right, #f97316, #ef4444);
            color: white;
            padding: 0.75rem 1.5rem;
            border-radius: 0.5rem;
            font-weight: 500;
            text-decoration: none;
            display: inline-block;
            transition: all 0.2s;
          }
          .btn:hover {
            opacity: 0.9;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Server Error</h1>
          <p>An error occurred while loading the project.</p>
          <a href="/" class="btn">Go Home</a>
        </div>
      </body>
      </html>
    `;
    return new NextResponse(errorHtml, { 
      status: 500,
      headers: { 'Content-Type': 'text/html' }
    });
  }
}