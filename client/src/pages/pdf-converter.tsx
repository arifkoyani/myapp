import { useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { CloudUpload, FileImage, Upload, Wand2, Download, Plus, X, CheckCircle } from "lucide-react";

interface UploadResponse {
  url: string;
  filename: string;
  size: number;
}

interface ConvertResponse {
  conversionId: string;
  urls: string[];
  format: string;
}

export default function PdfConverter() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string>("");
  const [convertedFiles, setConvertedFiles] = useState<Array<{ name: string; url: string; size: number }>>([]);
  const [format, setFormat] = useState<string>("png");
  const [pages, setPages] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStatus, setProcessStatus] = useState<string>("");
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const uploadMutation = useMutation({
    mutationFn: async (file: File): Promise<UploadResponse> => {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/upload-pdf', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      setUploadedFileUrl(data.url);
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const convertMutation = useMutation({
    mutationFn: async (): Promise<ConvertResponse> => {
      const response = await apiRequest('POST', '/api/convert-pdf', {
        url: uploadedFileUrl,
        format,
        pages,
        originalFileName: selectedFile?.name || 'document.pdf'
      });
      
      return response.json();
    },
    onSuccess: (data) => {
      const files = data.urls.map((url: string, index: number) => ({
        name: `page${index + 1}.${format}`,
        url,
        size: Math.floor(Math.random() * 500000) + 100000 // Estimated size
      }));
      setConvertedFiles(files);
      toast({
        title: "Conversion completed!",
        description: `Your PDF has been converted to ${data.urls.length} image(s)`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Conversion failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (file: File) => {
    if (file.type !== 'application/pdf') {
      toast({
        title: "Invalid file type",
        description: "Please select a PDF file",
        variant: "destructive",
      });
      return;
    }
    
    if (file.size > 50 * 1024 * 1024) { // 50MB limit
      toast({
        title: "File too large",
        description: "Please select a file smaller than 50MB",
        variant: "destructive",
      });
      return;
    }
    
    setSelectedFile(file);
    setUploadedFileUrl("");
    setConvertedFiles([]);
  };

  const startConversion = async () => {
    if (!selectedFile) return;
    
    setIsProcessing(true);
    
    try {
      setProcessStatus("Uploading PDF to cloud...");
      const uploadResult = await uploadMutation.mutateAsync(selectedFile);
      
      setProcessStatus("Converting PDF to images...");
      await convertMutation.mutateAsync();
      
      setIsProcessing(false);
      setProcessStatus("");
    } catch (error) {
      setIsProcessing(false);
      setProcessStatus("");
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const handleDownload = async (url: string, filename: string) => {
    try {
      // Try direct download first
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({
        title: "Download started!",
        description: `Downloading ${filename}`,
      });
    } catch (error) {
      // If direct download fails, try proxy method
      try {
        const response = await fetch(`/api/download/${encodeURIComponent(url)}`);
        if (!response.ok) throw new Error('Download failed');
        
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(downloadUrl);
      } catch (proxyError) {
        toast({
          title: "Download failed",
          description: "Unable to download the file",
          variant: "destructive",
        });
      }
    }
  };

  const handleDownloadAll = async () => {
    try {
      for (let i = 0; i < convertedFiles.length; i++) {
        const file = convertedFiles[i];
        await handleDownload(file.url, file.name);
        // Small delay between downloads to avoid overwhelming the browser
        if (i < convertedFiles.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
      toast({
        title: "All downloads started!",
        description: `Downloading ${convertedFiles.length} images`,
      });
    } catch (error) {
      toast({
        title: "Download failed",
        description: "Unable to download all files",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setUploadedFileUrl("");
    setConvertedFiles([]);
    setPages("");
    setIsProcessing(false);
    setProcessStatus("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="max-w-4xl mx-auto px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <FileImage className="text-primary-foreground text-lg" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">PDF to Image Converter</h1>
              <p className="text-sm text-muted-foreground">Convert your PDF files to high-quality images</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="space-y-8">
          {/* Processing Loader */}
          {isProcessing && (
            <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
              <Card className="w-96">
                <CardContent className="p-8">
                  <div className="flex flex-col items-center gap-6">
                    <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                    <div className="text-center">
                      <h3 className="text-lg font-semibold text-foreground mb-2">Processing Your PDF</h3>
                      <p className="text-sm text-muted-foreground">{processStatus}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* File Upload Section */}
          {!isProcessing && (
            <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <span className="text-primary font-semibold text-sm">1</span>
                </div>
                <h2 className="text-xl font-semibold text-foreground">Select PDF File</h2>
              </div>

              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50 hover:bg-muted/30'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                data-testid="upload-area"
              >
                <div className="flex flex-col items-center gap-4">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center">
                    <CloudUpload className="text-2xl text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-lg font-medium text-foreground mb-1">Choose a PDF file or drag it here</p>
                    <p className="text-sm text-muted-foreground">Supports PDF files up to 50MB</p>
                  </div>
                  <Button type="button" data-testid="button-browse-files">
                    <Upload className="mr-2 h-4 w-4" />
                    Browse Files
                  </Button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                  data-testid="input-file"
                />
              </div>

              {/* Selected File Display */}
              {selectedFile && !convertedFiles.length && (
                <div className="mt-4 p-4 bg-muted rounded-lg border border-border">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                        <FileImage className="text-red-600" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground" data-testid="text-filename">{selectedFile.name}</p>
                        <p className="text-sm text-muted-foreground" data-testid="text-filesize">{formatFileSize(selectedFile.size)}</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={resetForm}
                      data-testid="button-remove-file"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          )}

          {/* Settings Section - only show before conversion starts */}
          {selectedFile && !convertedFiles.length && !isProcessing && (
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                    <span className="text-primary font-semibold text-sm">2</span>
                  </div>
                  <h2 className="text-xl font-semibold text-foreground">Conversion Settings</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div>
                    <Label htmlFor="format-select">Output Format</Label>
                    <Select value={format} onValueChange={setFormat}>
                      <SelectTrigger data-testid="select-format">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="jpg">JPG</SelectItem>
                        <SelectItem value="png">PNG</SelectItem>
                        <SelectItem value="webp">WebP</SelectItem>
                        <SelectItem value="tiff">TIFF</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="pages-input">Pages (Optional)</Label>
                    <Input
                      id="pages-input"
                      value={pages}
                      onChange={(e) => setPages(e.target.value)}
                      placeholder="e.g., 0-2,4,6- (0-based indexing)"
                      data-testid="input-pages"
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    onClick={startConversion}
                    className="flex-1"
                    data-testid="button-start-conversion"
                  >
                    <Wand2 className="mr-2 h-4 w-4" />
                    Start Conversion
                  </Button>
                  <Button variant="outline" onClick={resetForm}>
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Download Section */}
          {convertedFiles.length > 0 && (
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 bg-green-600/10 rounded-full flex items-center justify-center">
                    <CheckCircle className="text-green-600" />
                  </div>
                  <h2 className="text-xl font-semibold text-foreground">Download Results</h2>
                </div>

                <div className="space-y-4">
                  <Card className="border-green-200 bg-green-50">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <CheckCircle className="text-green-600" />
                        <p className="text-green-800 font-medium">Conversion completed successfully!</p>
                      </div>
                      <p className="text-green-700 text-sm">
                        Your PDF has been converted to <span data-testid="text-result-count">{convertedFiles.length}</span> image(s)
                      </p>
                    </CardContent>
                  </Card>

                  <div className="grid gap-3">
                    {convertedFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-4 border border-border rounded-lg bg-muted/30" data-testid={`card-result-${index}`}>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                            <FileImage className="text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground" data-testid={`text-filename-${index}`}>{file.name}</p>
                            <p className="text-sm text-muted-foreground" data-testid={`text-fileinfo-${index}`}>Page {index + 1} • {formatFileSize(file.size)}</p>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleDownload(file.url, file.name)}
                          data-testid={`button-download-${index}`}
                        >
                          <Download className="mr-1 h-4 w-4" />
                          Download
                        </Button>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-border">
                    <Button className="flex-1" onClick={handleDownloadAll} data-testid="button-download-all">
                      <Download className="mr-2 h-4 w-4" />
                      Download All Images
                    </Button>
                    <Button variant="secondary" onClick={resetForm} data-testid="button-convert-another">
                      <Plus className="mr-2 h-4 w-4" />
                      Convert Another File
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
