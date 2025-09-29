    import { PrismaClient } from '@prisma/client';
    import { getTPPClient } from './tppClient';
    import { WalletService } from './walletService';

    const prisma = new PrismaClient();

    export interface CreateTransactionData {
    vendorId: string;
    recipient: string;
    amount: number;
    type: 'AIRTIME' | 'DATA';
    product?: string;
    }

    export class TransactionService {
    static generateReference(): string {
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(2, 8);
        return `TXN_${timestamp}_${random}`.toUpperCase();
    }

    static async createTransaction(data: CreateTransactionData) {
        const trxnRef = this.generateReference();
        
        return await prisma.transaction.create({
        data: {
            trxnRef,
            vendorId: data.vendorId,
            recipient: data.recipient,
            amount: data.amount,
            type: data.type,
            product: data.product,
            status: 'PENDING',
            statusCode: '09',
            pending: true,
        },
        });
    }

    static async processAirtimePurchase(data: CreateTransactionData) {
        // Validate vendor wallet
        const wallet = await WalletService.getWalletByVendorId(data.vendorId);
        if (!wallet) {
        throw new Error('Vendor wallet not found');
        }

        // Convert Decimal to number for comparison
        const walletBalance = Number(wallet.balance);
        if (walletBalance < data.amount) {
        throw new Error('Insufficient wallet balance');
        }

        // Create transaction record
        const transaction = await this.createTransaction(data);

        try {
        // Debit wallet immediately
        await WalletService.debitWallet(
            data.vendorId, 
            data.amount, 
            transaction.trxnRef,
            { type: 'AIRTIME_PURCHASE', recipient: data.recipient }
        );

        // Process with TPP API
        const tppClient = getTPPClient();
        const tppResponse = await tppClient.purchaseAirtime({
            amount: data.amount,
            recipient: data.recipient,
            network: this.detectNetwork(data.recipient),
            reference: transaction.trxnRef,
        });

        // Update transaction with TPP response
        const updatedTransaction = await prisma.transaction.update({
            where: { id: transaction.id },
            data: {
            status: this.mapTPPStatus(tppResponse.statusCode),
            statusCode: tppResponse.statusCode,
            message: tppResponse.message,
            tppTrxn: tppResponse.transactionId,
            pending: tppResponse.statusCode === '09',
            lastPolledAt: tppResponse.statusCode === '09' ? new Date() : undefined,
            },
        });

        // Handle failed transactions
        if (tppResponse.statusCode !== '00' && tppResponse.statusCode !== '09') {
            // Refund wallet for failed transactions
            await WalletService.refundWallet(
            data.vendorId,
            data.amount,
            transaction.trxnRef,
            { type: 'FAILED_TRANSACTION_REFUND', originalTrxn: transaction.trxnRef }
            );
        }

        return { transaction: updatedTransaction, tppResponse };
        } catch (error) {
        // Refund wallet on error
        await WalletService.refundWallet(
            data.vendorId,
            data.amount,
            transaction.trxnRef,
            { type: 'ERROR_REFUND', error: (error as Error).message }
        );

        // Update transaction as failed
        await prisma.transaction.update({
            where: { id: transaction.id },
            data: {
            status: 'FAILED',
            statusCode: '06',
            message: (error as Error).message,
            pending: false,
            },
        });

        throw error;
        }
    }

    static async processDataBundlePurchase(data: CreateTransactionData) {
        if (!data.product) {
        throw new Error('Data bundle code is required');
        }

        // Get bundle details
        const bundle = await prisma.dataBundle.findUnique({
        where: { code: data.product, isActive: true },
        });

        if (!bundle) {
        throw new Error('Invalid or inactive data bundle');
        }

        // Validate vendor wallet
        const wallet = await WalletService.getWalletByVendorId(data.vendorId);
        if (!wallet) {
        throw new Error('Vendor wallet not found');
        }

        // Convert Decimal to number for comparison
        const walletBalance = Number(wallet.balance);
        const bundlePrice = Number(bundle.price);
        
        if (walletBalance < bundlePrice) {
        throw new Error('Insufficient wallet balance');
        }

        // Create transaction record
        const transaction = await this.createTransaction({
        ...data,
        amount: bundlePrice,
        });

        try {
        // Debit wallet immediately
        await WalletService.debitWallet(
            data.vendorId,
            bundlePrice,
            transaction.trxnRef,
            { type: 'DATA_BUNDLE_PURCHASE', recipient: data.recipient, bundle: bundle.name }
        );

        // Process with TPP API
        const tppClient = getTPPClient();
        const tppResponse = await tppClient.purchaseDataBundle({
            recipient: data.recipient,
            bundleCode: data.product,
            reference: transaction.trxnRef,
        });

        // Update transaction with TPP response
        const updatedTransaction = await prisma.transaction.update({
            where: { id: transaction.id },
            data: {
            status: this.mapTPPStatus(tppResponse.statusCode),
            statusCode: tppResponse.statusCode,
            message: tppResponse.message,
            tppTrxn: tppResponse.transactionId,
            pending: tppResponse.statusCode === '09',
            lastPolledAt: tppResponse.statusCode === '09' ? new Date() : undefined,
            },
        });

        // Handle failed transactions
        if (tppResponse.statusCode !== '00' && tppResponse.statusCode !== '09') {
            // Refund wallet for failed transactions
            await WalletService.refundWallet(
            data.vendorId,
            bundlePrice,
            transaction.trxnRef,
            { type: 'FAILED_TRANSACTION_REFUND', originalTrxn: transaction.trxnRef }
            );
        }

        return { transaction: updatedTransaction, tppResponse };
        } catch (error) {
        // Refund wallet on error
        await WalletService.refundWallet(
            data.vendorId,
            bundlePrice,
            transaction.trxnRef,
            { type: 'ERROR_REFUND', error: (error as Error).message }
        );

        // Update transaction as failed
        await prisma.transaction.update({
            where: { id: transaction.id },
            data: {
            status: 'FAILED',
            statusCode: '06',
            message: (error as Error).message,
            pending: false,
            },
        });

        throw error;
        }
    }

    static async pollPendingTransactions() {
        const pendingTransactions = await prisma.transaction.findMany({
        where: {
            pending: true,
            statusCode: '09',
            retryCount: { lt: 5 }, // Maximum 5 retries
        },
        });

        const tppClient = getTPPClient();
        const results = [];

        for (const transaction of pendingTransactions) {
        try {
            const statusResponse = await tppClient.getTransactionStatus(transaction.trxnRef);
            
            const updatedTransaction = await prisma.transaction.update({
            where: { id: transaction.id },
            data: {
                status: this.mapTPPStatus(statusResponse.statusCode),
                statusCode: statusResponse.statusCode,
                message: statusResponse.message,
                pending: statusResponse.statusCode === '09',
                retryCount: transaction.retryCount + 1,
                lastPolledAt: new Date(),
            },
            });

            // Handle failed transactions after polling
            if (statusResponse.statusCode !== '00' && statusResponse.statusCode !== '09') {
            await WalletService.refundWallet(
                transaction.vendorId,
                Number(transaction.amount), // Convert Decimal to number
                transaction.trxnRef,
                { type: 'POLLING_FAILED_REFUND', statusCode: statusResponse.statusCode }
            );
            }

            results.push(updatedTransaction);
        } catch (error) {
            console.error(`Error polling transaction ${transaction.trxnRef}:`, error);
            
            // Increment retry count
            await prisma.transaction.update({
            where: { id: transaction.id },
            data: {
                retryCount: transaction.retryCount + 1,
                lastPolledAt: new Date(),
            },
            });
        }
        }

        return results;
    }

    static async getVendorTransactions(vendorId: string, limit: number = 50, offset: number = 0) {
        return await prisma.transaction.findMany({
        where: { vendorId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: {
            vendor: {
            select: { name: true }
            }
        }
        });
    }

    static async getTransactionByReference(reference: string) {
        return await prisma.transaction.findUnique({
        where: { trxnRef: reference },
        include: {
            vendor: {
            select: { name: true, phone: true }
            }
        }
        });
    }

    private static detectNetwork(phoneNumber: string): string {
        const cleanNumber = phoneNumber.replace(/[\s\-\+]/g, '');
        
        // Ghana network prefixes
        if (cleanNumber.startsWith('233')) {
        const prefix = cleanNumber.substring(3, 6);
        
        if (['024', '054', '055', '059'].includes(prefix)) return 'MTN';
        if (['020', '050'].includes(prefix)) return 'VODAFONE';
        if (['027', '057', '026', '056'].includes(prefix)) return 'AIRTELTIGO';
        }
        
        return 'MTN'; // Default to MTN
    }

    static mapTPPStatus(statusCode: string): string {
        switch (statusCode) {
        case '00': return 'SUCCESS';
        case '09': return 'PENDING';
        case '02': return 'FAILED';
        case '06': return 'FAILED';
        default: return 'FAILED';
        }
    }
    }