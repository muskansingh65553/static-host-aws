'use client';

import React, { useEffect, useState } from 'react';
import { Spinner } from '@heroui/spinner';
import { Card, CardBody } from '@heroui/card';
import { Link } from '@heroui/link';
import { Button } from '@heroui/button';
import PDFPasswordPrompt from '@/components/pdf/PDFPasswordPrompt';
import CustomPDFViewer from '@/components/pdf/CustomPDFViewer';

interface PDFViewerPageProps {
  params: Promise<{ slug: string }>;
}

interface ProjectData {
  id: string;
  name: string;
  slug: string;
  type: string;
  fileName: string;
  fileSize: number;
  filePath: string;
  userId: string;
  isPasswordProtected?: boolean;
  createdAt: string;
  updatedAt: string;
}

const PDFViewerPage: React.FC<PDFViewerPageProps> = ({ params }) => {
  const [slug, setSlug] = useState<string>('');
  const [projectUrl, setProjectUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [projectTitle, setProjectTitle] = useState<string>('PDF Viewer');
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [requiresPassword, setRequiresPassword] = useState<boolean>(false);
  const [projectData, setProjectData] = useState<ProjectData | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [pdfPassword, setPdfPassword] = useState<string>('');

  // Get slug from params
  useEffect(() => {
    const getSlug = async () => {
      const { slug: paramSlug } = await params;
      setSlug(paramSlug);
    };
    getSlug();
  }, [params]);

  useEffect(() => {
    // Add a class to the body to ensure full height and remove any default margins/padding
    document.body.classList.add('pdf-viewer-body');
    
    // Add custom styles for the PDF viewer page
    const style = document.createElement('style');
    style.innerHTML = `
      .pdf-viewer-body {
        margin: 0;
        padding: 0;
        height: 100vh;
        width: 100vw;
        overflow: hidden;
        background-color: #1a1a1a;
        color: #ffffff;
      }
      /* Hide any potential header/footer from root layout */
      header, footer, nav {
        display: none !important;
      }
      /* Ensure main content takes full height */
      main {
        padding: 0 !important;
        margin: 0 !important;
        height: 100vh !important;
        max-width: 100% !important;
      }
      /* Container styles */
      .container {
        padding: 0 !important;
        margin: 0 !important;
        max-width: 100% !important;
      }
      /* Debug info styles */
      .debug-info {
        position: fixed;
        bottom: 10px;
        right: 10px;
        background: rgba(0, 0, 0, 0.7);
        color: #00ff00;
        padding: 10px;
        border-radius: 5px;
        font-family: monospace;
        font-size: 12px;
        max-width: 400px;
        max-height: 200px;
        overflow: auto;
        z-index: 9999;
      }
    `;
    document.head.appendChild(style);

    // Cleanup function
    return () => {
      document.body.classList.remove('pdf-viewer-body');
      document.head.removeChild(style);
    };
  }, []);

  // Fetch project data when slug is available
  useEffect(() => {
    if (!slug) return;

    const fetchProjectData = async () => {
      try {
        setLoading(true);
        setError(null);
        console.log(`Fetching project data for slug: ${slug}`);
        
        const response = await fetch(`/api/projects/${slug}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch project: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log('Project data:', data);
        
        if (!data || !data.project) {
          throw new Error('Project data is missing or invalid');
        }
        
        setProjectData(data.project);
        setProjectTitle(data.project.name || 'PDF Viewer');
        
        // Check if the PDF is password protected
        setRequiresPassword(!!data.project.isPasswordProtected);
        
        // Set the project URL
        const fileUrl = `/api/projects/${slug}/file`;
        setProjectUrl(fileUrl);
        
        setIsAuthenticated(true);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching project:', err);
        setError(`Failed to load project: ${err instanceof Error ? err.message : String(err)}`);
        setLoading(false);
      }
    };

    fetchProjectData();
  }, [slug]);

  // Handle password submission
  const handlePasswordSubmit = (password: string) => {
    console.log('Password submitted:', password);
    setPdfPassword(password);
    setRequiresPassword(false);
  };

  // Handle password requirement
  const handlePasswordRequired = () => {
    setRequiresPassword(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center">
          <Spinner size="lg" color="primary" />
          <p className="mt-4 text-foreground">Loading PDF viewer...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-4">
        <Card className="max-w-md mx-auto mt-10">
          <CardBody>
            <div className="text-center">
              <h3 className="text-xl font-semibold text-danger mb-2">Error</h3>
              <p>{error}</p>
              <Button as={Link} href="/dashboard" className="mt-4" color="primary">
                Return to Dashboard
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (requiresPassword) {
    return (
      <div className="container mx-auto p-4">
        <PDFPasswordPrompt onSubmit={handlePasswordSubmit} />
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-background">
      {projectUrl && (
        <CustomPDFViewer 
          url={projectUrl} 
          password={pdfPassword}
          onPasswordRequired={handlePasswordRequired}
        />
      )}
      
      {/* Debug info for development */}
      {process.env.NODE_ENV === 'development' && debugInfo && (
        <div className="debug-info">
          <pre>{JSON.stringify(debugInfo, null, 2)}</pre>
        </div>
      )}
    </div>
  );
};

export default PDFViewerPage;