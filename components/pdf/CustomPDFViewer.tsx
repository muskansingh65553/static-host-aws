'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Card, CardBody } from '@heroui/card';
import { Spinner } from '@heroui/spinner';
import { Button } from '@heroui/button';
import * as pdfjsLib from 'pdfjs-dist';

// Set worker path to pdf.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

interface CustomPDFViewerProps {
  url: string;
  password?: string;
  onPasswordRequired?: () => void;
}

const CustomPDFViewer: React.FC<CustomPDFViewerProps> = ({ 
  url, 
  password,
  onPasswordRequired 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState<number>(1.5);

  // Load the PDF document
  useEffect(() => {
    if (!url) return;
    
    setLoading(true);
    setError(null);
    
    const loadingTask = pdfjsLib.getDocument({
      url,
      password: password || undefined,
    });
    
    loadingTask.promise
      .then((doc) => {
        console.log('PDF loaded successfully');
        setPdfDoc(doc);
        setTotalPages(doc.numPages);
        setCurrentPage(1);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error loading PDF:', err);
        
        if (err.name === 'PasswordException') {
          setError('This PDF is password protected');
          if (onPasswordRequired) {
            onPasswordRequired();
          }
        } else {
          setError(`Failed to load PDF: ${err.message}`);
        }
        
        setLoading(false);
      });
      
    return () => {
      loadingTask.destroy().catch(console.error);
      if (pdfDoc) {
        pdfDoc.destroy().catch(console.error);
      }
    };
  }, [url, password, onPasswordRequired]);

  // Render the current page
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    
    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(currentPage);
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const viewport = page.getViewport({ scale });
        const context = canvas.getContext('2d');
        if (!context) return;
        
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        const renderContext = {
          canvasContext: context,
          viewport,
        };
        
        await page.render(renderContext).promise;
      } catch (err) {
        console.error('Error rendering page:', err);
        setError(`Failed to render page: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
    
    renderPage();
  }, [pdfDoc, currentPage, scale]);

  // Handle page navigation
  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  // Handle zoom
  const zoomIn = () => setScale(prev => Math.min(prev + 0.25, 3));
  const zoomOut = () => setScale(prev => Math.max(prev - 0.25, 0.5));
  const resetZoom = () => setScale(1.5);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Spinner size="lg" color="primary" />
        <span className="ml-2">Loading PDF...</span>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="max-w-md mx-auto mt-10">
        <CardBody>
          <div className="text-center">
            <h3 className="text-xl font-semibold text-danger mb-2">Error</h3>
            <p>{error}</p>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="pdf-viewer-container h-screen flex flex-col bg-background">
      {/* Toolbar */}
      <div className="pdf-toolbar p-2 bg-default-100 border-b flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Button 
            size="sm" 
            variant="flat" 
            onClick={goToPreviousPage} 
            disabled={currentPage <= 1}
          >
            Previous
          </Button>
          <span className="text-sm">
            Page {currentPage} of {totalPages}
          </span>
          <Button 
            size="sm" 
            variant="flat" 
            onClick={goToNextPage} 
            disabled={currentPage >= totalPages}
          >
            Next
          </Button>
        </div>
        <div className="flex items-center space-x-2">
          <Button size="sm" variant="flat" onClick={zoomOut}>-</Button>
          <Button size="sm" variant="flat" onClick={resetZoom}>Reset</Button>
          <Button size="sm" variant="flat" onClick={zoomIn}>+</Button>
        </div>
      </div>
      
      {/* PDF Viewer */}
      <div 
        ref={containerRef} 
        className="pdf-content flex-1 overflow-auto flex items-center justify-center p-4"
      >
        <canvas ref={canvasRef} className="shadow-lg" />
      </div>
    </div>
  );
};

export default CustomPDFViewer;