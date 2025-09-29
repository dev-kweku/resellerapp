    import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from '@clerk/nextjs/server';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';

    export interface AuthenticatedRequest extends NextRequest {
    user?: {
        id: string;
        username: string;
        role: Role;
        vendorId?: string|null;
    };
        params?:Record<string,string>
    }

    export async function authenticateRequest(request: NextRequest) {
    // Try Clerk authentication first
    const { userId, sessionClaims } = getAuth(request);

    if (userId) {
        // Try to resolve role from Clerk session metadata first
        const claims = sessionClaims as any;
        const sessionRole = claims?.metadata?.role as 'ADMIN' | 'VENDOR' | undefined;

        if (sessionRole === 'ADMIN') {
        // Admin via Clerk session; DB user record is optional
        return {
            user: {
            id: userId,
            username: 'admin',
            role: Role.ADMIN,
            vendorId: null,
            },
        };
        }

        if (sessionRole === 'VENDOR') {
        // Map Clerk user to Vendor via vendor.clerkUserId
        const vendor = await prisma.vendor.findUnique({ where: { clerkUserId: userId } });
        if (vendor) {
            return {
            user: {
                id: userId,
                username: vendor.name,
                role: Role.VENDOR,
                vendorId: vendor.id,
            },
            };
        }
        }

        // Fallback: Check DB user mapped by clerkId
        const user = await prisma.user.findUnique({
        where: { clerkId: userId },
        include: { vendor: true },
        });
        if (user) {
        return {
            user: {
            id: user.id,
            username: user.username,
            role: user.role,
            vendorId: user.vendorId,
            },
        };
        }
    }

    // Try JWT authentication (for API access)
    const authHeader = request.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        
        try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            include: { vendor: true }
        });
        
        if (user) {
            return {
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                vendorId: user.vendorId,
            }
            };
        }
        } catch (error) {
        console.error('JWT verification failed:', error);
        }
    }

    return { user: null };
    }

    export function requireAuth(handler: (req: AuthenticatedRequest) => Promise<NextResponse>) {
    return async (request: NextRequest) => {
        const { user } = await authenticateRequest(request);
        
        if (!user) {
        return NextResponse.json(
            { error: 'Authentication required' },
            { status: 401 }
        );
        }

        (request as AuthenticatedRequest).user = user;
        return handler(request as AuthenticatedRequest);
    };
    }


    export type AuthenticatedHandler = (
        req: AuthenticatedRequest, 
        context?: { params?: Record<string, string> }
        ) => Promise<NextResponse>;

        export function requireRole(role: Role) {
            return (handler: AuthenticatedHandler) => {
            return requireAuth(async (request: AuthenticatedRequest, context?: { params?: Record<string, string> }) => {
                if (request.user?.role !== role) {
                return NextResponse.json(
                    { error: 'Insufficient permissions' },
                    { status: 403 }
                );
                }
        
                // Pass both request and context to the handler
                return handler(request, context);
            });
            };
        }

    export function requireVendorAccess(handler: (req: AuthenticatedRequest) => Promise<NextResponse>) {
    return requireAuth(async (request: AuthenticatedRequest) => {
        if (!request.user?.vendorId) {
        return NextResponse.json(
            { error: 'Vendor access required' },
            { status: 403 }
        );
        }

        return handler(request);
    });
    }