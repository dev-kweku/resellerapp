    import { NextRequest, NextResponse } from 'next/server';
    import { requireRole } from '@/middleware/auth';
    import { withErrorHandler } from '@/middleware/errorHandler';
    import { PrismaClient, Role } from '@prisma/client';
    import { getTPPClient } from '@/lib/tppClient';
    import { TransactionService } from '@/lib/transactionService';
    import { WalletService } from '@/lib/walletService';

    const prisma=new PrismaClient();

    export const POST = withErrorHandler(
    requireRole(Role.ADMIN)(async (request: NextRequest) => {
        // ✅ extract reference from the URL path
        const pathname = request.nextUrl.pathname; // e.g. /api/admin/requery/tx/abc123
        const reference = pathname.split('/').pop()!;

        const transaction = await TransactionService.getTransactionByReference(reference);
        if (!transaction) {
        return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
        }

        // Query TPP API for current status
        const tppClient = getTPPClient();
        const statusResponse = await tppClient.getTransactionStatus(reference);

        // Update transaction with current status
        const updatedTransaction = await prisma.transaction.update({
        where: { id: transaction.id },
        data: {
            status: TransactionService['mapTPPStatus'](statusResponse.statusCode),
            statusCode: statusResponse.statusCode,
            message: statusResponse.message,
            pending: statusResponse.statusCode === '09',
            lastPolledAt: new Date(),
        },
        include: {
            vendor: { select: { name: true, phone: true } },
        },
        });

        // Handle refunds for failed transactions
        if (
        statusResponse.statusCode !== '00' &&
        statusResponse.statusCode !== '09' &&
        transaction.status !== 'FAILED'
        ) {
        await WalletService.refundWallet(
            transaction.vendorId,
            transaction.amount,
            reference,
            { type: 'ADMIN_REQUERY_REFUND', statusCode: statusResponse.statusCode }
        );
        }

        return NextResponse.json({
        success: true,
        transaction: updatedTransaction,
        tppStatus: statusResponse,
        });
    })
    );
