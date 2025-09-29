    import { NextRequest, NextResponse } from 'next/server';
    import { requireRole } from '@/middleware/auth';
    import { withErrorHandler, validateRequest, schemas } from '@/middleware/errorHandler';
    import { PrismaClient, Role } from '@prisma/client';
    import { clerkClient } from '@clerk/nextjs/server';

    const prisma = new PrismaClient();

    // Create a sub-vendor
    export const POST = withErrorHandler(
    requireRole(Role.ADMIN)(async (request: NextRequest) => {
        const { name, phone, email } = await validateRequest(schemas.createVendor)(request);

        // Find main admin vendor
        const adminVendor = await prisma.vendor.findFirst({ where: { isMain: true } });
        if (!adminVendor) {
        throw new Error('Main admin vendor not found');
        }

        // 1. Create Clerk user
        let clerkUser;
        try {
        clerkUser = await clerkClient.users.createUser({
            emailAddress: email ? [email] : [],
            phoneNumber: [phone],
            skipPasswordRequirement: true,
            publicMetadata: { role: 'VENDOR' },
        });
        } catch (err: any) {
        console.error('Failed to create Clerk user:', err);
        throw new Error('Unable to create Clerk user. Please try again.');
        }

        try {
        // 2. Create vendor + wallet in DB (atomic transaction)
        const result = await prisma.$transaction(async (tx) => {
            const vendor = await tx.vendor.create({
            data: {
                name,
                phone,
                email,
                isMain: false,
                parentId: adminVendor.id,
                isActive: true,
                clerkUserId: clerkUser.id, // ✅ Clerk + Vendor sync
            },
            });

            const wallet = await tx.wallet.create({
            data: {
                vendorId: vendor.id,
                balance: 0,
            },
            });

            return { vendor, wallet };
        });

        return NextResponse.json({
            success: true,
            vendor: {
            id: result.vendor.id,
            name: result.vendor.name,
            phone: result.vendor.phone,
            email: result.vendor.email,
            clerkUserId: clerkUser.id,
            },
            message: 'Sub-vendor created successfully (Clerk invite sent)',
        });
        } catch (dbErr) {
        // 3. Rollback Clerk user if DB transaction fails
        if (clerkUser?.id) {
            try {
            await clerkClient.users.deleteUser(clerkUser.id);
            console.warn(`Rolled back Clerk user ${clerkUser.id} due to DB failure`);
            } catch (cleanupErr) {
            console.error('Failed to rollback Clerk user:', cleanupErr);
            }
        }
        throw dbErr;
        }
    })
    );

    // List all vendors
    export const GET = withErrorHandler(
    requireRole(Role.ADMIN)(async (request: NextRequest) => {
        const url = new URL(request.url);
        const limit = parseInt(url.searchParams.get('limit') || '50');
        const offset = parseInt(url.searchParams.get('offset') || '0');

        const vendors = await prisma.vendor.findMany({
        where: { isMain: false },
        include: {
            wallet: { select: { balance: true } },
            _count: { select: { transactions: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        });

        const normalized = vendors.map((v) => ({
        ...v,
        wallet: v.wallet ? { balance: Number((v.wallet as any).balance) } : v.wallet,
        }));

        return NextResponse.json({ vendors: normalized });
    })
    );
