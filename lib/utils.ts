    import { type ClassValue, clsx } from "clsx";
    import { twMerge } from "tailwind-merge";

    export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
    }

    export function formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-GH', {
        style: 'currency',
        currency: 'GHS',
        minimumFractionDigits: 2,
    }).format(amount);
    }

    export function formatPhone(phone: string): string {
    // Convert to Ghana format
    let cleanNumber = phone.replace(/[\s\-\(\)]/g, '');
    
    if (cleanNumber.startsWith('0')) {
        cleanNumber = '+233' + cleanNumber.substring(1);
    } else if (!cleanNumber.startsWith('+233')) {
        cleanNumber = '+233' + cleanNumber;
    }
    
    return cleanNumber;
    }

    export function getNetworkFromPhone(phone: string): string {
    const cleanNumber = phone.replace(/[\s\-\+]/g, '');
    
    if (cleanNumber.startsWith('233')) {
        const prefix = cleanNumber.substring(3, 6);
        
        if (['024', '054', '055', '059'].includes(prefix)) return 'MTN';
        if (['020', '050'].includes(prefix)) return 'Vodafone';
        if (['027', '057', '026', '056'].includes(prefix)) return 'AirtelTigo';
    }
    
    return 'Unknown';
    }

    export function getStatusColor(status: string): string {
    switch (status.toUpperCase()) {
        case 'SUCCESS': return 'text-green-600 bg-green-50';
        case 'PENDING': return 'text-yellow-600 bg-yellow-50';
        case 'FAILED': return 'text-red-600 bg-red-50';
        default: return 'text-gray-600 bg-gray-50';
    }
    }

    export function getStatusDotColor(status: string): string {
    switch (status.toUpperCase()) {
        case 'SUCCESS': return 'bg-green-400';
        case 'PENDING': return 'bg-yellow-400';
        case 'FAILED': return 'bg-red-400';
        default: return 'bg-gray-400';
    }
    }

    export function timeAgo(date: Date | string): string {
    const now = new Date();
    const past = new Date(date);
    const diffInSeconds = Math.floor((now.getTime() - past.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    
    return past.toLocaleDateString();
    }

    export function generateTransactionRef(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `TXN_${timestamp}_${random}`.toUpperCase();
    }