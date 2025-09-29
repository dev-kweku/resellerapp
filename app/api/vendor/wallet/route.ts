    import { NextResponse } from 'next/server';
    import { requireVendorAccess, AuthenticatedRequest } from '@/middleware/auth';
    import { withErrorHandler } from '@/middleware/errorHandler';
    import { WalletService } from '@/lib/walletService';

    export const GET = withErrorHandler(
    requireVendorAccess(async (request: AuthenticatedRequest) => {
        if (!request.user?.vendorId) {
        return NextResponse.json(
            { error: 'Vendor ID not found' },
            { status: 400 }
        );
        }

        const wallet = await WalletService.getWalletByVendorId(request.user.vendorId);
        
        if (!wallet) {
        return NextResponse.json(
            { error: 'Wallet not found' },
            { status: 404 }
        );
        }

        const transactions = await WalletService.getWalletTransactions(wallet.id, 10);

        return NextResponse.json({
        balance: Number(wallet.balance),
        transactions,
        vendor: wallet.vendor,
        });
    })
    );