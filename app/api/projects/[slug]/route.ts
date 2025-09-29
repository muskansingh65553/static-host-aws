import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/session'
import { prisma } from '@/lib/db'
import { formatDate, formatFileSize } from '@/lib/date-utils'

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  console.log('=== Project Details API called ===');
  
  // Await params to get the slug value
  const { slug } = await params;
  console.log('Slug:', slug);
  
  try {
    // Get session from request
    const session = await getSessionFromRequest(request);
    let userId = session?.userId;
    
    // If no session, check for the custom header set by middleware for PDF projects
    if (!session) {
      console.log('No session found, checking for custom header');
      const projectUserId = request.headers.get('x-project-user-id');
      
      if (projectUserId) {
        console.log('Using userId from custom header:', projectUserId);
        userId = projectUserId;
      } else {
        console.log('No userId found in session or headers, checking if PDF is public');
        
        // For public PDF access, check if project exists and is PDF
        const project = await prisma.project.findFirst({
          where: {
            slug: slug,
            type: 'pdf'
          },
          select: {
            id: true,
            name: true,
            slug: true,
            type: true,
            fileName: true,
            fileSize: true,
            filePath: true,
            userId: true,
            createdAt: true,
            updatedAt: true,
            isPasswordProtected: true,
            passwordHash: true
          }
        });

        if (project) {
          console.log('Public PDF project found:', project.name);
          
          // For password-protected PDFs, return minimal info
          if (project.isPasswordProtected) {
            return NextResponse.json({
              success: true,
              project: {
                id: project.id,
                name: project.name,
                slug: project.slug,
                type: project.type,
                isPasswordProtected: true,
                previewUrl: `/pdf/${project.slug}`,
                // Don't return file paths or other sensitive info for protected PDFs
              },
              requiresPassword: true
            });
          }

          // For non-protected PDFs, return full info
          const formattedProject = {
            ...project,
            passwordHash: undefined, // Never return password hash
            previewUrl: `/pdf/${project.slug}`,
            formattedSize: formatFileSize(project.fileSize),
            formattedDate: formatDate(project.createdAt)
          };

          return NextResponse.json({
            success: true,
            project: formattedProject
          });
        }
        
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    } else {
      console.log('Fetching project details for user from session:', userId);
    }

    // Fetch project by slug
    const project = await prisma.project.findFirst({
      where: {
        slug: slug,
        userId: userId
      },
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        fileName: true,
        fileSize: true,
        filePath: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
        isPasswordProtected: true,
        passwordHash: true
      }
    });

    if (!project) {
      console.log('Project not found or not owned by user');
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    console.log('Project found:', project.name);
    console.log('Project userId:', project.userId);

    // Format project data (exclude password hash from response)
    const formattedProject = {
      ...project,
      passwordHash: undefined, // Never return password hash
      previewUrl: project.type === 'pdf' ? `/pdf/${project.slug}` : `/p/${project.slug}`,
      formattedSize: formatFileSize(project.fileSize),
      formattedDate: formatDate(project.createdAt)
    };

    return NextResponse.json({
      success: true,
      project: formattedProject
    });

  } catch (error) {
    console.error('Project details fetch error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

