    import { NextRequest, NextResponse } from 'next/server';
    import { requireRole } from '@/middleware/auth';
    import { withErrorHandler } from '@/middleware/errorHandler';
    import { PrismaClient, Role } from '@prisma/client';
    import { WalletService } from '@/lib/walletService';

    const prisma = new PrismaClient();

    export const GET = withErrorHandler(
    requireRole(Role.ADMIN)(async (request: NextRequest) => {
        const url = new URL(request.url);
        const status = url.searchParams.get('status');
        const limit = parseInt(url.searchParams.get('limit') || '50');
        const offset = parseInt(url.searchParams.get('offset') || '0');

        const whereClause = status ? { status } : {};

        const requests = await prisma.request.findMany({
        where: whereClause,
        include: {
            vendor: {
            select: { name: true, phone: true },
            },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        });

        return NextResponse.json({ requests });
    })
    );