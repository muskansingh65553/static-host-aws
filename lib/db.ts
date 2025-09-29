import { PrismaClient } from '@prisma/client'

// Add better error handling for Prisma initialization
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Initialize Prisma with error handling
let prismaInstance: PrismaClient;

try {
  prismaInstance = globalForPrisma.prisma ?? 
    new PrismaClient({
      log: ['query'],
    });
  
  // Add debugging
  console.log('Prisma client initialized successfully');
} catch (error) {
  console.error('Failed to initialize Prisma client:', error);
  // Provide fallback or re-throw based on your needs
  throw new Error('Database connection failed. Please ensure Prisma is properly set up.');
}

export const prisma = prismaInstance;

// Save the instance in development to prevent multiple connections
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
