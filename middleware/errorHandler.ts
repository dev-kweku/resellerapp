    import { NextRequest, NextResponse } from 'next/server';
    import Joi from 'joi';

    // Generic withErrorHandler that works with any request type
    export function withErrorHandler<T = NextRequest>(
    handler: (request: T, ...args: any[]) => Promise<NextResponse>
    ) {
    return async (request: T, ...args: any[]): Promise<NextResponse> => {
        try {
        return await handler(request, ...args);
        } catch (error: any) {
        console.error('API Error:', error);

        // Handle Joi validation errors
        if (Joi.isError(error)) {
            return NextResponse.json(
            {
                error: 'Validation error',
                details: error.details.map((d: any) => d.message),
            },
            { status: 400 }
            );
        }

        // Handle Prisma errors
        if (error.code === 'P2002') {
            return NextResponse.json(
            { error: 'Duplicate entry. This record already exists.' },
            { status: 409 }
            );
        }

        if (error.code === 'P2025') {
            return NextResponse.json(
            { error: 'Record not found.' },
            { status: 404 }
            );
        }

        // Handle custom application errors
        if (error.message) {
            return NextResponse.json(
            { error: error.message },
            { status: error.status || 500 }
            );
        }

        // Generic server error
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
        }
    };
    }

    // Validation schemas (same as before)
    export const schemas = {
    purchaseAirtime: Joi.object({
        recipient: Joi.string().pattern(/^(\+233|0)[2-9]\d{8}$/).required(),
        amount: Joi.number().min(1).max(500).required(),
    }),

    purchaseDataBundle: Joi.object({
        recipient: Joi.string().pattern(/^(\+233|0)[2-9]\d{8}$/).required(),
        bundleCode: Joi.string().required(),
    }),

    createVendor: Joi.object({
        name: Joi.string().min(2).max(100).required(),
        phone: Joi.string().pattern(/^(\+233|0)[2-9]\d{8}$/).required(),
        email: Joi.string().email().optional(),
    }),

    walletLoadRequest: Joi.object({
        amount: Joi.number().min(10).max(5000).required(),
        phone: Joi.string().pattern(/^(\+233|0)[2-9]\d{8}$/).required(),
    }),
    };

    // Generic validateRequest that works with any request type
    export function validateRequest(schema: Joi.ObjectSchema) {
    return async (request: Request | NextRequest) => {
        const body = await request.json();
        const { error, value } = schema.validate(body);
        
        if (error) {
        throw error;
        }
        
        return value;
    };
    }