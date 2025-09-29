import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/middleware/auth';
import { withErrorHandler } from '@/middleware/errorHandler';
import { PrismaClient, Role } from '@prisma/client';
import { TransactionService } from '@/lib/transactionService';

const prisma = new PrismaClient();

export const GET = withErrorHandler(
  requireRole(Role.ADMIN)(async (request: NextRequest) => {
    const url = new URL(request.url);
    const pathSegments = url.pathname.split('/');
    const id = pathSegments[pathSegments.indexOf('vendors') + 1];

    if (!id) {
      return NextResponse.json({ error: 'Vendor ID is required' }, { status: 400 });
    }

    // Ensure vendor exists
    const vendor = await prisma.vendor.findUnique({ where: { id } });
    if (!vendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 });
    }

    const limit = parseInt(url.searchParams.get('limit') || '20', 10);
    const offset = parseInt(url.searchParams.get('offset') || '0', 10);

    const transactions = await TransactionService.getVendorTransactions(id, limit, offset);
    return NextResponse.json({ transactions });
  })
);
