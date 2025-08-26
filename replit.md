# Overview

This is a PDF to image conversion web application built with a modern full-stack architecture. The application allows users to upload PDF files and convert them to various image formats (JPG, PNG, etc.) using the PDF.co API service. It features a React frontend with shadcn/ui components and an Express.js backend with PostgreSQL database integration via Drizzle ORM.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for fast development and building
- **UI Library**: shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **State Management**: TanStack React Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation via @hookform/resolvers
- **Styling**: Tailwind CSS with CSS variables for theming and a "new-york" design system

## Backend Architecture
- **Runtime**: Node.js with Express.js web framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API with structured error handling and request logging
- **File Upload**: Multer middleware for handling multipart/form-data file uploads
- **Development**: Hot reloading with tsx for development server

## Data Storage
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Connection**: Neon Database serverless PostgreSQL via @neondatabase/serverless
- **Schema Management**: Drizzle Kit for migrations and schema management
- **Session Storage**: connect-pg-simple for PostgreSQL-backed session storage
- **Fallback Storage**: In-memory storage implementation for development/testing

## Database Schema
- **Users Table**: Basic user authentication with username/password
- **PDF Conversions Table**: Tracks conversion jobs with original file info, conversion parameters, status, and results
- **Shared Schema**: TypeScript types generated from Drizzle schema for full-stack type safety

## Authentication & Authorization
- **Session-based Authentication**: Express sessions with PostgreSQL session store
- **Password Storage**: Basic password hashing (implementation details in storage layer)
- **User Management**: Simple username-based user system

## External Dependencies

### Third-Party APIs
- **PDF.co API**: Core PDF conversion service for transforming PDFs to images
  - File upload via multipart form data
  - Conversion job management with status tracking
  - Multiple output format support (JPG, PNG, etc.)
  - Page range selection capabilities

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **Environment Configuration**: DATABASE_URL environment variable for connection string

### UI & Styling
- **Radix UI**: Unstyled, accessible UI primitives for complex components
- **Tailwind CSS**: Utility-first CSS framework with custom design system
- **Lucide React**: Icon library for consistent iconography
- **Google Fonts**: Typography using Inter, DM Sans, Fira Code, and Geist Mono

### Development Tools
- **Replit Integration**: Custom Vite plugins for Replit development environment
- **TypeScript**: Full-stack type safety with shared types between client and server
- **ESBuild**: Fast bundling for production builds
- **PostCSS**: CSS processing with Tailwind and Autoprefixer

### File Management
- **Multer**: Server-side multipart form handling for file uploads
- **Form Data**: Node.js form-data package for external API communication
- **Node Fetch**: HTTP client for external API requests

The application follows a clean separation of concerns with shared TypeScript types, comprehensive error handling, and a scalable architecture suitable for PDF processing workflows.