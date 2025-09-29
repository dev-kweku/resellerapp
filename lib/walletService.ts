    import { Wallet, Ledger } from '@prisma/client';
import { prisma } from '@/lib/prisma';

    
    export interface WalletOperation {
    walletId: string;
    amount: number;
    type: 'CREDIT' | 'DEBIT' | 'REFUND';
    reference?: string;
    meta?: any;
    }

    // Custom error classes for clarity
    export class WalletNotFoundError extends Error {
    constructor() {
        super('Wallet not found');
        this.name = 'WalletNotFoundError';
    }
    }

    export class InsufficientFundsError extends Error {
    constructor() {
        super('Insufficient wallet balance');
        this.name = 'InsufficientFundsError';
    }
    }

    export class InvalidOperationError extends Error {
    constructor() {
        super('Invalid wallet operation type');
        this.name = 'InvalidOperationError';
    }
    }

    export class WalletService {
    // ---------------------------
    // Wallet Queries
    // ---------------------------
    static async getWalletByVendorId(
        vendorId: string
    ): Promise<(Wallet & { vendor: { id: string; name: string; phone: string } }) | null> {
        return prisma.wallet.findUnique({
        where: { vendorId },
        include: {
            vendor: { select: { id: true, name: true, phone: true } },
        },
        });
    }

    static async createWallet(vendorId: string, initialBalance: number = 0): Promise<Wallet> {
        return prisma.wallet.create({
        data: {
            vendorId,
            balance: initialBalance,
        },
        });
    }

    static async getWalletBalance(walletId: string): Promise<number> {
        const wallet = await prisma.wallet.findUnique({
        where: { id: walletId },
        select: { balance: true },
        });
        return wallet?.balance.toNumber() ?? 0;
    }

    static async checkSufficientBalance(walletId: string, amount: number): Promise<boolean> {
        const wallet = await prisma.wallet.findUnique({
        where: { id: walletId },
        select: { balance: true },
        });
        return wallet ? wallet.balance.toNumber() >= amount : false;

    }

    static async getWalletTransactions(
        walletId: string,
        limit: number = 50,
        offset: number = 0
    ): Promise<Ledger[]> {
        return prisma.ledger.findMany({
        where: { walletId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        });
    }

    // ---------------------------
    // Core Operation
    // ---------------------------
    static async processWalletOperation(
        operation: WalletOperation
    ): Promise<{ wallet: Wallet; ledgerEntry: Ledger }> {
        return prisma.$transaction(async (tx) => {
        const wallet = await tx.wallet.findUnique({
            where: { id: operation.walletId },
        });

        if (!wallet) throw new WalletNotFoundError();

        // Prevent overdraft on DEBIT
        if (operation.type === 'DEBIT' && wallet.balance.toNumber() < Math.abs(operation.amount)) {
            throw new InsufficientFundsError();
        }

        if (!['CREDIT', 'DEBIT', 'REFUND'].includes(operation.type)) {
            throw new InvalidOperationError();
        }

        // Update wallet balance atomically
        const updatedWallet = await tx.wallet.update({
            where: { id: operation.walletId },
            data: {
            balance: {
                increment:
                operation.type === 'DEBIT'
                    ? -Math.abs(operation.amount)
                    : Math.abs(operation.amount),
            },
            },
        });

        // Create ledger entry
        const ledgerEntry = await tx.ledger.create({
            data: {
            walletId: operation.walletId,
            amount:
                operation.type === 'DEBIT'
                ? -Math.abs(operation.amount)
                : Math.abs(operation.amount),
            type: operation.type,
            reference: operation.reference,
            meta: operation.meta,
            },
        });

        return { wallet: updatedWallet, ledgerEntry };
        });
    }

    // ---------------------------
    // Public API
    // ---------------------------
    private static async performOperation(
        vendorId: string,
        type: WalletOperation['type'],
        amount: number,
        reference?: string,
        meta?: any
    ) {
        const wallet = await this.getWalletByVendorId(vendorId);
        if (!wallet) throw new WalletNotFoundError();

        return this.processWalletOperation({
        walletId: wallet.id,
        amount,
        type,
        reference,
        meta,
        });
    }

    static creditWallet(
        vendorId: string,
        amount: number,
        reference?: string,
        meta?: any
    ) {
        return this.performOperation(vendorId, 'CREDIT', amount, reference, meta);
    }

    static debitWallet(
        vendorId: string,
        amount: number,
        reference?: string,
        meta?: any
    ) {
        return this.performOperation(vendorId, 'DEBIT', amount, reference, meta);
    }

    static refundWallet(
        vendorId: string,
        amount: number,
        reference?: string,
        meta?: any
    ) {
        return this.performOperation(vendorId, 'REFUND', amount, reference, meta);
    }
    }
