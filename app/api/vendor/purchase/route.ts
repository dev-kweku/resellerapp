    import { NextResponse } from 'next/server';
    import { requireVendorAccess, AuthenticatedRequest } from '@/middleware/auth'; // Import AuthenticatedRequest
    import { withErrorHandler, validateRequest, schemas } from '@/middleware/errorHandler';
    import { TransactionService } from '@/lib/transactionService';

    export const POST = withErrorHandler(
    requireVendorAccess(async (request: AuthenticatedRequest) => { // Change NextRequest to AuthenticatedRequest
        const url = new URL(request.url);
        const type = url.searchParams.get('type');

        if (!request.user?.vendorId) {
        return NextResponse.json(
            { error: 'Vendor ID not found' },
            { status: 400 }
        );
        }

        if (type === 'airtime') {
        const { recipient, amount } = await validateRequest(schemas.purchaseAirtime)(request);

        const result = await TransactionService.processAirtimePurchase({
            vendorId: request.user.vendorId,
            recipient,
            amount,
            type: 'AIRTIME',
        });

        return NextResponse.json({
            success: true,
            transaction: result.transaction,
            tppResponse: result.tppResponse,
        });
        }

        if (type === 'data') {
        const { recipient, bundleCode } = await validateRequest(schemas.purchaseDataBundle)(request);

        const result = await TransactionService.processDataBundlePurchase({
            vendorId: request.user.vendorId,
            recipient,
            amount: 0, // Will be set from bundle price
            type: 'DATA',
            product: bundleCode,
        });

        return NextResponse.json({
            success: true,
            transaction: result.transaction,
            tppResponse: result.tppResponse,
        });
        }

        return NextResponse.json(
        { error: 'Invalid purchase type' },
        { status: 400 }
        );
    })
    );