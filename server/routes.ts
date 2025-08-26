import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertConversionSchema } from "@shared/schema";
import multer from "multer";
import https from "https";
import path from "path";
import FormData from "form-data";
import fetch from "node-fetch";

const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(app: Express): Promise<Server> {
  const API_KEY = process.env.PDFCO_API_KEY || "arifkoyani@gmail.com_jgi1iuAknb0pom7bwbaKQglbwT7i3y7Zy1d0q2xGR0Jey37CryHdGtICIOO7qVAh";

  // Upload PDF file to PDF.co
  app.post('/api/upload-pdf', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file provided' });
      }

      // Upload to PDF.co
      const formData = new FormData();
      formData.append('file', req.file.buffer, {
        filename: req.file.originalname,
        contentType: req.file.mimetype
      });

      const uploadResponse = await fetch('https://api.pdf.co/v1/file/upload', {
        method: 'POST',
        headers: {
          'x-api-key': API_KEY,
        },
        body: formData
      });

      const uploadResult = await uploadResponse.json() as { error?: boolean; message?: string; url?: string; };

      if (uploadResult.error) {
        return res.status(400).json({ error: uploadResult.message });
      }

      res.json({
        url: uploadResult.url,
        filename: req.file.originalname,
        size: req.file.size
      });

    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'Upload failed' });
    }
  });

  // Convert PDF to images
  app.post('/api/convert-pdf', async (req, res) => {
    try {
      const { url, format = 'png', pages = '', originalFileName } = req.body;

      if (!url) {
        return res.status(400).json({ error: 'File URL is required' });
      }

      // Create conversion record
      const conversion = await storage.createConversion({
        originalFileName,
        uploadedUrl: url,
        format,
        pages
      });

      // Convert using PDF.co API
      const convertResponse = await fetch(`https://api.pdf.co/v1/pdf/convert/to/${format}`, {
        method: 'POST',
        headers: {
          'x-api-key': API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          url: url,
          inline: true,
          pages: pages || "0-",
          async: false
        })
      });

      const convertResult = await convertResponse.json() as { error?: boolean; message?: string; urls?: string[]; };

      if (convertResult.error) {
        await storage.updateConversion(conversion.id, { status: 'failed' });
        return res.status(400).json({ error: convertResult.message });
      }

      // Update conversion with results
      await storage.updateConversion(conversion.id, {
        status: 'completed',
        convertedUrls: convertResult.urls || []
      });

      res.json({
        conversionId: conversion.id,
        urls: convertResult.urls || [],
        format
      });

    } catch (error) {
      console.error('Conversion error:', error);
      res.status(500).json({ error: 'Conversion failed' });
    }
  });

  // Get conversion status
  app.get('/api/conversion/:id', async (req, res) => {
    try {
      const conversion = await storage.getConversion(req.params.id);
      if (!conversion) {
        return res.status(404).json({ error: 'Conversion not found' });
      }
      res.json(conversion);
    } catch (error) {
      console.error('Get conversion error:', error);
      res.status(500).json({ error: 'Failed to get conversion' });
    }
  });

  // Download converted image
  app.get('/api/download/:url(*)', async (req, res) => {
    try {
      const imageUrl = decodeURIComponent(req.params.url);
      
      const response = await fetch(imageUrl);
      if (!response.ok) {
        return res.status(404).json({ error: 'File not found' });
      }

      const buffer = await response.arrayBuffer();
      const filename = path.basename(imageUrl);
      
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Type', response.headers.get('content-type') || 'application/octet-stream');
      res.send(Buffer.from(buffer));

    } catch (error) {
      console.error('Download error:', error);
      res.status(500).json({ error: 'Download failed' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
