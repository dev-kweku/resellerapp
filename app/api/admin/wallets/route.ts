import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/middleware/auth';
import { withErrorHandler } from '@/middleware/errorHandler';
import { Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getTPPClient } from '@/lib/tppClient';

export const GET = withErrorHandler(
  requireRole(Role.ADMIN)(async (request: NextRequest) => {
    // Get main admin vendor with wallet
    const adminVendor = await prisma.vendor.findFirst({
      where: { isMain: true },
      include: { wallet: { select: { balance: true } } },
    });

    const mainAdminWalletBalance = adminVendor?.wallet
      ? Number((adminVendor.wallet as any).balance)
      : 0;

    // Aggregate total vendor wallet balances (optional extra insight)
    const vendorWallets = await prisma.wallet.findMany({ select: { balance: true } });
    const totalVendorWalletBalance = vendorWallets.reduce(
      (sum, w) => sum + Number((w as any).balance),
      0
    );

    // Fetch TPP balance
    let mainAdminTppBalance = 0;
    try {
      const tpp = getTPPClient();
      const resp = await tpp.getBalance();
      const data = resp.data;
      // Try to normalize: accept number or object with balance
      mainAdminTppBalance = typeof data === 'number' ? data : Number(data?.balance ?? 0);
    } catch (err) {
      console.error('Failed to fetch TPP balance:', err);
      // Keep TPP balance at 0 if the API fails, but still return other info
    }

    return NextResponse.json({
      mainAdminTppBalance,
      mainAdminWalletBalance,
      totalVendorWalletBalance,
    });
  })
);
