# Production Caching Implementation Guide

This document outlines the implementation plan for server-side caching to optimize database queries and improve application scalability in the production environment.

## Current Issue

Currently, our application queries the database on every page refresh when serving static content at `/p/[slug]` routes. This creates unnecessary database load and slower response times, which will become a significant bottleneck as traffic increases.

Terminal logs show multiple database queries for each page refresh, even when content hasn't changed:

```
Middleware called for: /p/index13
Public project route, allowing access
=== Public Project Route accessed ===
Slug: index13
prisma:query SELECT `main`.`projects`.`id`, `main`.`projects`.`name`, `main`.`projects`.`slug`...
prisma:query SELECT `main`.`users`.`id`, `main`.`users`.`name` FROM `main`.`users`...
Project found: index
Looking for files in: G:\codes\tinyhost\florit-test\static-kp\public\sites\cmbt4ik7q000013vhi29xe8ou\index13
Found HTML file, serving it
```

## Caching Implementation Plan

### 1. Server-Side Caching with Redis

#### Installation

```bash
npm install redis ioredis
```

#### Redis Configuration

Create a new file at `lib/redis.ts`:

```typescript
import { Redis } from 'ioredis';
import { env } from '@/lib/env';

// Configure Redis client
const redisUrl = env.REDIS_URL || 'redis://localhost:6379';
const redis = new Redis(redisUrl);

// Log Redis connection status
redis.on('connect', () => {
  console.log('Redis client connected');
});

redis.on('error', (err) => {
  console.error('Redis connection error:', err);
});

// Cache helper functions
export async function getCache<T>(key: string): Promise<T | null> {
  const data = await redis.get(key);
  if (!data) return null;
  
  try {
    return JSON.parse(data) as T;
  } catch (error) {
    console.error('Error parsing cached data:', error);
    return null;
  }
}

export async function setCache<T>(key: string, data: T, ttlSeconds = 3600): Promise<void> {
  try {
    const serialized = JSON.stringify(data);
    await redis.set(key, serialized, 'EX', ttlSeconds);
    console.log(`Cache set for key: ${key}, TTL: ${ttlSeconds}s`);
  } catch (error) {
    console.error('Error setting cache:', error);
  }
}

export async function invalidateCache(key: string): Promise<void> {
  await redis.del(key);
  console.log(`Cache invalidated for key: ${key}`);
}

export async function invalidateCachePattern(pattern: string): Promise<void> {
  const keys = await redis.keys(pattern);
  if (keys.length > 0) {
    await redis.del(...keys);
    console.log(`Invalidated ${keys.length} cache keys matching pattern: ${pattern}`);
  }
}

export { redis };
```

### 2. Update Environment Variables

Add Redis configuration to your `.env` file:

```
REDIS_URL=redis://localhost:6379
CACHE_TTL=3600
```

For production, update with your actual Redis instance URL.

### 3. Modify Route Handler with Caching

Update `app/p/[slug]/route.ts` to implement caching:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { join } from 'path'
import { readFile } from 'fs/promises'
import { existsSync } from 'fs'
import { createHash } from 'crypto'
import { getCache, setCache } from '@/lib/redis'

// Define proper types for route parameters according to Next.js App Router conventions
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
    // Check cache first
    const cacheKey = `project:${slug}`;
    console.log('Checking cache for key:', cacheKey);
    const cachedProject = await getCache(cacheKey);
    
    let project;
    if (cachedProject) {
      console.log('Cache HIT - Using cached project data');
      project = cachedProject;
    } else {
      console.log('Cache MISS - Querying database');
      // Get project by slug from database
      project = await prisma.project.findUnique({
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
      
      // Cache the result for future requests
      if (project) {
        await setCache(cacheKey, project);
      }
    }
    
    if (!project) {
      console.log('Project not found');
      // Return 404 response (existing code)
      // ...
    }
    
    console.log('Project found:', project.name);
    
    // Rest of your existing code to serve the file
    // ...
  } catch (error) {
    console.error('Error serving project:', error);
    // Error handling (existing code)
    // ...
  }
}
```

### 4. Cache Invalidation on Content Updates

Update your project update API endpoint to invalidate cache when content changes:

```typescript
// In your project update API route
import { invalidateCache } from '@/lib/redis';

// After successfully updating the project
await invalidateCache(`project:${project.slug}`);
```

### 5. Fallback for Redis Failures

Ensure the application can still function if Redis is unavailable:

```typescript
// In lib/redis.ts
export async function getCache<T>(key: string): Promise<T | null> {
  try {
    const data = await redis.get(key);
    if (!data) return null;
    return JSON.parse(data) as T;
  } catch (error) {
    console.error('Redis error, falling back to database:', error);
    return null; // Will trigger database query as fallback
  }
}
```

### 6. Cache Monitoring and Metrics

Implement basic cache monitoring:

```typescript
// In lib/redis.ts
let cacheHits = 0;
let cacheMisses = 0;

export function getCacheStats() {
  return {
    hits: cacheHits,
    misses: cacheMisses,
    hitRate: cacheMisses === 0 ? 100 : (cacheHits / (cacheHits + cacheMisses)) * 100
  };
}

// Update getCache function
export async function getCache<T>(key: string): Promise<T | null> {
  try {
    const data = await redis.get(key);
    if (!data) {
      cacheMisses++;
      return null;
    }
    cacheHits++;
    return JSON.parse(data) as T;
  } catch (error) {
    cacheMisses++;
    console.error('Redis error:', error);
    return null;
  }
}
```

## Production Deployment Considerations

### 1. Redis Instance

- For small to medium applications, use a managed Redis service:
  - UpstashRedis (works well with Vercel)
  - Redis Cloud
  - AWS ElastiCache
  - Azure Cache for Redis

### 2. Environment Configuration

Ensure these environment variables are set in your production environment:

```
REDIS_URL=your-production-redis-url
CACHE_TTL=3600  # Adjust based on how frequently your content changes
```

### 3. Monitoring

- Implement a simple cache statistics endpoint for monitoring
- Consider adding Prometheus metrics for Redis operations
- Set up alerts for Redis connection failures

### 4. Cache Warming

For frequently accessed content, implement cache warming:

```typescript
// In a scheduled job or after deployment
async function warmCache() {
  console.log('Warming cache for popular projects...');
  const popularProjects = await prisma.project.findMany({
    where: { views: { gt: 100 } },
    take: 50,
    include: { user: { select: { id: true, name: true } } }
  });
  
  for (const project of popularProjects) {
    await setCache(`project:${project.slug}`, project);
  }
  
  console.log(`Warmed cache for ${popularProjects.length} popular projects`);
}
```

### 5. Cache Expiration Strategy

Consider different TTL values based on content type and update frequency:

```typescript
// Dynamic TTL based on content type
const ttl = project.type === 'html' ? 3600 : 86400; // 1 hour for HTML, 24 hours for others
await setCache(cacheKey, project, ttl);
```

## Performance Testing

Before full production deployment, conduct load testing to verify caching effectiveness:

1. Test with caching disabled (baseline)
2. Test with caching enabled
3. Compare response times and database load

Expected improvements:
- 95%+ reduction in database queries for repeated page views
- Significantly lower response times for cached content
- Higher throughput capacity under load

## Rollout Plan

1. Deploy Redis infrastructure
2. Deploy application with caching enabled but short TTL (e.g., 5 minutes)
3. Monitor for issues
4. Gradually increase TTL to target value
5. Implement cache warming for popular content

## Conclusion

Implementing server-side caching will significantly reduce database load and improve response times for your static content. This approach ensures that database queries only occur when necessary (cache misses or content updates), making your application much more scalable for production use.