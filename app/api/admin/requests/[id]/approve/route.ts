    import { NextResponse } from 'next/server';
    import { requireRole, AuthenticatedRequest } from '@/middleware/auth';
    import { withErrorHandler } from '@/middleware/errorHandler';
    import { PrismaClient, Role } from '@prisma/client';
    import { WalletService } from '@/lib/walletService';

    const prisma = new PrismaClient();

    export const POST = withErrorHandler(
    requireRole(Role.ADMIN)(async (request: AuthenticatedRequest) => {
        // Extract ID from URL path
        const url = new URL(request.url);
        const pathSegments = url.pathname.split('/');
        const id = pathSegments[pathSegments.length - 1];

        if (!id) {
        return NextResponse.json(
            { error: 'Request ID is required' },
            { status: 400 }
        );
        }

        const loadRequest = await prisma.request.findUnique({
        where: { id },
        include: { vendor: true },
        });

        if (!loadRequest) {
        return NextResponse.json(
            { error: 'Request not found' },
            { status: 404 }
        );
        }

        if (loadRequest.status !== 'PENDING') {
        return NextResponse.json(
            { error: 'Request is not pending' },
            { status: 400 }
        );
        }

        // Process the request
        await prisma.$transaction(async (tx) => {
        // Update request status
        await tx.request.update({
            where: { id },
            data: { status: 'APPROVED' },
        });

        // Credit vendor wallet
        await WalletService.creditWallet(
            loadRequest.vendorId,
            loadRequest.amount,
            `REQ_${id}`,
            {
            type: 'ADMIN_APPROVAL',
            requestId: id,
            approvedBy: request.user?.username,
            }
        );
        });

        return NextResponse.json({
        success: true,
        message: 'Request approved and wallet credited',
        });
    })
    );