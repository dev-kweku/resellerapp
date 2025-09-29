    import { NextResponse } from 'next/server';
import { requireVendorAccess, AuthenticatedRequest } from '@/middleware/auth';
import { withErrorHandler, validateRequest, schemas } from '@/middleware/errorHandler';
import { prisma } from '@/lib/prisma';
import { getTPPClient } from '@/lib/tppClient';
import { generateTransactionRef } from '@/lib/utils';

    export const POST = withErrorHandler(
  requireVendorAccess(async (request: AuthenticatedRequest) => {
    if (!request.user?.vendorId) {
      return NextResponse.json(
        { error: 'Vendor ID not found' },
        { status: 400 }
      );
    }

    const { amount, phone } = await validateRequest(schemas.walletLoadRequest)(request);

    // Generate reference and initiate TPP C2B request
    const reference = generateTransactionRef();
    const tpp = getTPPClient();

    const c2b = await tpp.c2b(amount, phone, reference);

    if (c2b.statusCode !== '00' && c2b.statusCode !== '09') {
      return NextResponse.json(
        { error: c2b.message || 'Unable to initiate payment request with TPP' },
        { status: 502 }
      );
    }

    const loadRequest = await prisma.request.create({
      data: {
        vendorId: request.user.vendorId,
        type: 'WALLET_LOAD',
        amount,
        status: 'PENDING',
        reference,
        meta: { phone },
      },
    });

    return NextResponse.json({
      success: true,
      request: loadRequest,
      tpp: { statusCode: c2b.statusCode, message: c2b.message },
      message: 'Wallet load request submitted. Awaiting mobile money approval.',
    });
  })
);

    export const GET = withErrorHandler(
    requireVendorAccess(async (request: AuthenticatedRequest) => { // Change to AuthenticatedRequest
        if (!request.user?.vendorId) {
        return NextResponse.json(
            { error: 'Vendor ID not found' },
            { status: 400 }
        );
        }

        const requests = await prisma.request.findMany({
        where: { vendorId: request.user.vendorId },
        orderBy: { createdAt: 'desc' },
        take: 20,
        });

        return NextResponse.json({ requests });
    })
    );