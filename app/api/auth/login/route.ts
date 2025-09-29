    import { NextRequest, NextResponse } from 'next/server';
    import bcrypt from 'bcryptjs';
    import jwt from 'jsonwebtoken';
    import { withErrorHandler, validateRequest } from '@/middleware/errorHandler';
    import Joi from 'joi';
    import { prisma } from '@/lib/prisma';

    const loginSchema = Joi.object({
    username: Joi.string().required(),
    password: Joi.string().required(),
    });

    export const POST = withErrorHandler(async (request: NextRequest) => {
    const { username, password } = await validateRequest(loginSchema)(request);

    const user = await prisma.user.findUnique({
        where: { username },
        include: { vendor: true },
    });

    if (!user || !user.passwordHash) {
        return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
        );
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
        return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
        );
    }

    // Check if vendor is active
    if (user.vendor && !user.vendor.isActive) {
        return NextResponse.json(
        { error: 'Account is deactivated' },
        { status: 403 }
        );
    }

    const token = jwt.sign(
        {
        userId: user.id,
        username: user.username,
        role: user.role,
        vendorId: user.vendorId,
        },
        process.env.JWT_SECRET!,
        { expiresIn: '24h' }
    );

    return NextResponse.json({
        token,
        user: {
        id: user.id,
        username: user.username,
        role: user.role,
        vendorId: user.vendorId,
        vendor: user.vendor
            ? {
                id: user.vendor.id,
                name: user.vendor.name,
                phone: user.vendor.phone,
            }
            : null,
        },
    });
    });
