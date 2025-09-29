    import { PrismaClient, Role } from '@prisma/client';
    import bcrypt from 'bcryptjs';

    const prisma = new PrismaClient();

    async function main() {
    console.log('Starting database seed...');

    // Create main admin vendor
    const adminVendor = await prisma.vendor.upsert({
        where: { clerkUserId: 'admin_vendor' }, // ✅ unique
        update: {},
        create: {
        clerkUserId: 'admin_vendor', // ✅ required
        name: 'Main Admin Vendor',
        phone: '+233123456789',
        email: 'admin@airtimeplatform.com',
        isMain: true,
        isActive: true,
        },
    });

    console.log('Created admin vendor:', adminVendor.id);

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    const adminUser = await prisma.user.upsert({
        where: { username: 'admin' },
        update: {},
        create: {
        username: 'admin',
        passwordHash: hashedPassword,
        email: 'admin@airtimeplatform.com',
        role: Role.ADMIN,
        vendorId: adminVendor.id,
        },
    });

    console.log('Created admin user:', adminUser.id);

    // Create wallet for admin vendor
    const adminWallet = await prisma.wallet.upsert({
        where: { vendorId: adminVendor.id },
        update: {},
        create: {
        vendorId: adminVendor.id,
        balance: 10000.0, // Starting balance for admin
        },
    });

    console.log('Created admin wallet:', adminWallet.id);

    // Seed data bundles
    const dataBundles = [
        // MTN Bundles
        { network: 'MTN', name: '1GB - 1 Day', code: 'MTN_1GB_1D', price: 5.0, validity: '1 Day' },
        { network: 'MTN', name: '2GB - 3 Days', code: 'MTN_2GB_3D', price: 10.0, validity: '3 Days' },
        { network: 'MTN', name: '5GB - 7 Days', code: 'MTN_5GB_7D', price: 20.0, validity: '7 Days' },
        { network: 'MTN', name: '10GB - 30 Days', code: 'MTN_10GB_30D', price: 50.0, validity: '30 Days' },

        // Vodafone Bundles
        { network: 'VODAFONE', name: '1GB - 1 Day', code: 'VDF_1GB_1D', price: 5.0, validity: '1 Day' },
        { network: 'VODAFONE', name: '3GB - 7 Days', code: 'VDF_3GB_7D', price: 15.0, validity: '7 Days' },
        { network: 'VODAFONE', name: '6GB - 30 Days', code: 'VDF_6GB_30D', price: 30.0, validity: '30 Days' },

        // AirtelTigo Bundles
        { network: 'AIRTELTIGO', name: '1GB - 1 Day', code: 'ATL_1GB_1D', price: 4.5, validity: '1 Day' },
        { network: 'AIRTELTIGO', name: '2GB - 3 Days', code: 'ATL_2GB_3D', price: 9.0, validity: '3 Days' },
        { network: 'AIRTELTIGO', name: '5GB - 7 Days', code: 'ATL_5GB_7D', price: 18.0, validity: '7 Days' },
    ];

    for (const bundle of dataBundles) {
        await prisma.dataBundle.upsert({
        where: { code: bundle.code },
        update: bundle,
        create: bundle,
        });
    }

    console.log('Seeded data bundles');

    // Create a sample sub-vendor for testing
    const subVendor = await prisma.vendor.upsert({
        where: { clerkUserId: 'sub_vendor' }, // ✅ unique
        update: {},
        create: {
        clerkUserId: 'sub_vendor', // ✅ required
        name: 'Test Sub-Vendor',
        phone: '+233987654321',
        email: 'subvendor@test.com',
        isMain: false,
        parentId: adminVendor.id,
        isActive: true,
        },
    });

    console.log('Created sub-vendor:', subVendor.id);

    // Create sub-vendor user
    const subVendorPassword = await bcrypt.hash('vendor123', 10);
    const subVendorUser = await prisma.user.upsert({
        where: { username: 'subvendor' },
        update: {},
        create: {
        username: 'subvendor',
        passwordHash: subVendorPassword,
        email: 'subvendor@test.com',
        role: Role.VENDOR,
        vendorId: subVendor.id,
        },
    });

    console.log('Created sub-vendor user:', subVendorUser.id);

    // Create wallet for sub-vendor
    await prisma.wallet.upsert({
        where: { vendorId: subVendor.id },
        update: {},
        create: {
        vendorId: subVendor.id,
        balance: 100.0, // Starting balance for testing
        },
    });

    console.log('Created test sub-vendor and wallet');
    console.log('Seed completed successfully!');
    }

    main()
    .catch((e) => {
        console.error('Error during seed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
