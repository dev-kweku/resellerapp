    'use client';

    import { useEffect, useState } from 'react';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
    import { Button } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
    import { 
    Wallet, 
    Smartphone, 
    Wifi, 
    TrendingUp, 
    Clock, 
    CheckCircle, 
    XCircle,
    RefreshCw,
    Plus,
    LogOut
    } from 'lucide-react';
    import { formatCurrency, getStatusColor, timeAgo } from '@/lib/utils';
    import { useClerk } from '@clerk/nextjs';
    import { useRouter } from 'next/navigation';

    interface WalletData {
    balance: number;
    transactions: any[];
    vendor: {
        name: string;
        phone: string;
    };
    }

    interface Transaction {
    id: string;
    trxnRef: string;
    recipient: string;
    amount: number;
    type: string;
    status: string;
    createdAt: string;
    product?: string;
    }

    interface DataBundle {
    code: string;
    name: string;
    price: number;
    validity: string;
    network: string;
    }

    interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
    }

    export default function VendorDashboard() {
    const { signOut } = useClerk();
    const router = useRouter();
    const [wallet, setWallet] = useState<WalletData | null>(null);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [dataBundles, setDataBundles] = useState<Record<string, DataBundle[]>>({});
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    
    // Form states
    const [airtimeForm, setAirtimeForm] = useState({ recipient: '', amount: '' });
    const [dataForm, setDataForm] = useState({ recipient: '', bundleCode: '', network: '' });
    const [loadForm, setLoadForm] = useState({ amount: '', phone: '' });

    const getHeaders = (): HeadersInit => {
        const headers: HeadersInit = {
        'Content-Type': 'application/json',
        };
        
        if (typeof window !== 'undefined') {
        const token = localStorage.getItem('token');
        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }
        }
        
        return headers;
    };

    const clearMessages = () => {
        setError(null);
        setSuccess(null);
    };

    useEffect(() => {
        fetchDashboardData();
        fetchDataBundles();
    }, []);

    // Clear messages after 5 seconds
    useEffect(() => {
        if (error || success) {
        const timer = setTimeout(clearMessages, 5000);
        return () => clearTimeout(timer);
        }
    }, [error, success]);

    const fetchDashboardData = async () => {
        try {
        setLoading(true);
        clearMessages();
        
        const [walletRes, transactionsRes] = await Promise.all([
            fetch('/api/vendor/wallet', { headers: getHeaders() }),
            fetch('/api/vendor/transactions', { headers: getHeaders() })
        ]);

        if (!walletRes.ok) {
            // If unauthorized, redirect to login
            if (walletRes.status === 401) {
            handleLogout();
            return;
            }
            throw new Error(`Failed to fetch wallet: ${walletRes.status}`);
        }

        if (!transactionsRes.ok) {
            if (transactionsRes.status === 401) {
            handleLogout();
            return;
            }
            throw new Error(`Failed to fetch transactions: ${transactionsRes.status}`);
        }

        const walletData = await walletRes.json();
        const transactionData = await transactionsRes.json();

        setWallet(walletData);
        setTransactions(transactionData.transactions || []);
        } catch (error) {
        console.error('Error fetching dashboard data:', error);
        setError('Failed to load dashboard data. Please try again.');
        } finally {
        setLoading(false);
        }
    };

    const fetchDataBundles = async () => {
        try {
        const response = await fetch('/api/data-bundles');
        if (!response.ok) {
            throw new Error(`Failed to fetch data bundles: ${response.status}`);
        }
        
        const data = await response.json();
        setDataBundles(data.bundles || {});
        } catch (error) {
        console.error('Error fetching data bundles:', error);
        setError('Failed to load data bundles. Please try again.');
        }
    };

    const handleApiCall = async (
        url: string,
        options: RequestInit,
        action: string
    ): Promise<boolean> => {
        try {
        setProcessing(action);
        clearMessages();
        
        const response = await fetch(url, options);
        const data: ApiResponse<any> = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.error || data.message || `${action} failed`);
        }

        setSuccess(`${action} successful!`);
        return true;
        } catch (error) {
        console.error(`Error during ${action}:`, error);
        setError(error instanceof Error ? error.message : `${action} failed. Please try again.`);
        return false;
        } finally {
        setProcessing(null);
        }
    };

    const purchaseAirtime = async (e: React.FormEvent) => {
        e.preventDefault();
        
        const amount = parseFloat(airtimeForm.amount);
        if (isNaN(amount) || amount <= 0) {
        setError('Please enter a valid amount');
        return;
        }

        const success = await handleApiCall(
        '/api/vendor/purchase?type=airtime',
        {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({
            recipient: airtimeForm.recipient,
            amount: amount
            }),
        },
        'Airtime purchase'
        );

        if (success) {
        setAirtimeForm({ recipient: '', amount: '' });
        fetchDashboardData();
        }
    };

    const purchaseDataBundle = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!dataForm.bundleCode) {
        setError('Please select a data bundle');
        return;
        }

        const success = await handleApiCall(
        '/api/vendor/purchase?type=data',
        {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({
            recipient: dataForm.recipient,
            bundleCode: dataForm.bundleCode
            }),
        },
        'Data bundle purchase'
        );

        if (success) {
        setDataForm({ recipient: '', bundleCode: '', network: '' });
        fetchDashboardData();
        }
    };

    const requestWalletLoad = async (e: React.FormEvent) => {
        e.preventDefault();
        
        const amount = parseFloat(loadForm.amount);
        if (isNaN(amount) || amount < 10 || amount > 5000) {
        setError('Amount must be between GHS 10 and GHS 5000');
        return;
        }

        const success = await handleApiCall(
        '/api/vendor/load-request',
        {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({
            amount: amount,
            phone: loadForm.phone
            }),
        },
        'Wallet load request'
        );

        if (success) {
        setLoadForm({ amount: '', phone: '' });
        }
    };

    const getStatusIcon = (status: string) => {
        const statusUpper = status.toUpperCase();
        switch (statusUpper) {
        case 'SUCCESS': 
            return <CheckCircle className="h-4 w-4 text-green-500" />;
        case 'PENDING': 
            return <Clock className="h-4 w-4 text-yellow-500" />;
        case 'FAILED': 
            return <XCircle className="h-4 w-4 text-red-500" />;
        default: 
            return <RefreshCw className="h-4 w-4 text-gray-500" />;
        }
    };

    const handleLogout = async () => {
        try {
        setProcessing('logout');
        clearMessages();
        
        // Clear all storage
        if (typeof window !== 'undefined') {
            localStorage.removeItem('token');
            sessionStorage.removeItem('token');
        }

        // Sign out from Clerk and redirect
        await signOut();
        router.push('/');
        } catch (error) {
        console.error('Error during logout:', error);
        // Fallback: clear storage and redirect manually
        if (typeof window !== 'undefined') {
            localStorage.removeItem('token');
            sessionStorage.removeItem('token');
        }
        router.push('/');
        } finally {
        setProcessing(null);
        }
    };

    const formatPhoneNumber = (phone: string): string => {
        // Basic phone number formatting for Ghana numbers
        const cleaned = phone.replace(/\D/g, '');
        if (cleaned.length === 10 && cleaned.startsWith('0')) {
        return `+233 ${cleaned.slice(1)}`;
        }
        return phone;
    };

    if (loading) {
        return (
        <div className="min-h-screen flex items-center justify-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
            {/* Messages */}
            {(error || success) && (
            <div className={`mb-6 p-4 rounded-md ${
                error ? 'bg-red-50 border border-red-200 text-red-700' : 'bg-green-50 border border-green-200 text-green-700'
            }`}>
                {error || success}
            </div>
            )}

            {/* Header */}
            <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
                <h1 className="text-3xl font-bold text-gray-900">Vendor Dashboard</h1>
                <p className="text-gray-600">
                Welcome back, {wallet?.vendor?.name || 'Vendor'}
                {wallet?.vendor?.phone && ` (${formatPhoneNumber(wallet.vendor.phone)})`}
                </p>
            </div>
            <Button 
                variant="outline" 
                onClick={handleLogout}
                disabled={!!processing}
            >
                {processing === 'logout' ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                <LogOut className="h-4 w-4 mr-2" />
                )}
                Logout
            </Button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Wallet Balance</CardTitle>
                <Wallet className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold text-green-600">
                    {formatCurrency(wallet?.balance || 0)}
                </div>
                <p className="text-xs text-muted-foreground">Available for purchases</p>
                </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Transactions</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">{transactions.length}</div>
                <p className="text-xs text-muted-foreground">All time</p>
                </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold text-green-600">
                    {transactions.length > 0 
                    ? Math.round((transactions.filter(t => t.status.toUpperCase() === 'SUCCESS').length / transactions.length) * 100)
                    : 0}%
                </div>
                <p className="text-xs text-muted-foreground">Successful transactions</p>
                </CardContent>
            </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Purchase Forms */}
            <div className="space-y-6">
                {/* Airtime Purchase */}
                <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                    <Smartphone className="h-5 w-5" />
                    Purchase Airtime
                    </CardTitle>
                    <CardDescription>Send airtime to any Ghana mobile number</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={purchaseAirtime} className="space-y-4">
                    <div>
                        <Label htmlFor="airtime-recipient">Phone Number</Label>
                        <Input
                        id="airtime-recipient"
                        placeholder="0241234567"
                        value={airtimeForm.recipient}
                        onChange={(e) => setAirtimeForm({ ...airtimeForm, recipient: e.target.value })}
                        required
                        pattern="[0-9]{10}"
                        title="Please enter a 10-digit Ghana phone number"
                        />
                    </div>
                    <div>
                        <Label htmlFor="airtime-amount">Amount (GHS)</Label>
                        <Input
                        id="airtime-amount"
                        type="number"
                        min="1"
                        max="500"
                        step="0.01"
                        placeholder="10.00"
                        value={airtimeForm.amount}
                        onChange={(e) => setAirtimeForm({ ...airtimeForm, amount: e.target.value })}
                        required
                        />
                    </div>
                    <Button 
                        type="submit" 
                        className="w-full" 
                        disabled={!!processing || !airtimeForm.recipient || !airtimeForm.amount}
                    >
                        {processing === 'Airtime purchase' ? (
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        ) : null}
                        Purchase Airtime
                    </Button>
                    </form>
                </CardContent>
                </Card>

                {/* Data Bundle Purchase */}
                <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                    <Wifi className="h-5 w-5" />
                    Purchase Data Bundle
                    </CardTitle>
                    <CardDescription>Send data bundles to any Ghana mobile number</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={purchaseDataBundle} className="space-y-4">
                    <div>
                        <Label htmlFor="data-recipient">Phone Number</Label>
                        <Input
                        id="data-recipient"
                        placeholder="0241234567"
                        value={dataForm.recipient}
                        onChange={(e) => setDataForm({ ...dataForm, recipient: e.target.value })}
                        required
                        pattern="[0-9]{10}"
                        title="Please enter a 10-digit Ghana phone number"
                        />
                    </div>
                    <div>
                        <Label htmlFor="data-network">Network</Label>
                        <Select
                        value={dataForm.network}
                        onValueChange={(value) => setDataForm({ ...dataForm, network: value, bundleCode: '' })}
                        >
                        <SelectTrigger>
                            <SelectValue placeholder="Select network" />
                        </SelectTrigger>
                        <SelectContent>
                            {Object.keys(dataBundles).map((network) => (
                            <SelectItem key={network} value={network}>
                                {network}
                            </SelectItem>
                            ))}
                        </SelectContent>
                        </Select>
                    </div>
                    {dataForm.network && (
                        <div>
                        <Label htmlFor="data-bundle">Data Bundle</Label>
                        <Select
                            value={dataForm.bundleCode}
                            onValueChange={(value) => setDataForm({ ...dataForm, bundleCode: value })}
                        >
                            <SelectTrigger>
                            <SelectValue placeholder="Select bundle" />
                            </SelectTrigger>
                            <SelectContent>
                            {dataBundles[dataForm.network]?.map((bundle) => (
                                <SelectItem key={bundle.code} value={bundle.code}>
                                {bundle.name} - {formatCurrency(bundle.price)} ({bundle.validity})
                                </SelectItem>
                            ))}
                            </SelectContent>
                        </Select>
                        </div>
                    )}
                    <Button 
                        type="submit" 
                        className="w-full" 
                        disabled={!!processing || !dataForm.bundleCode || !dataForm.recipient}
                    >
                        {processing === 'Data bundle purchase' ? (
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        ) : null}
                        Purchase Data Bundle
                    </Button>
                    </form>
                </CardContent>
                </Card>

                {/* Wallet Load Request */}
                <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                    <Plus className="h-5 w-5" />
                    Request Wallet Top-up
                    </CardTitle>
                    <CardDescription>Request to load your wallet via mobile money</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={requestWalletLoad} className="space-y-4">
                    <div>
                        <Label htmlFor="load-phone">Mobile Money Number</Label>
                        <Input
                        id="load-phone"
                        placeholder="0241234567"
                        value={loadForm.phone}
                        onChange={(e) => setLoadForm({ ...loadForm, phone: e.target.value })}
                        required
                        pattern="[0-9]{10}"
                        title="Please enter a 10-digit Ghana phone number"
                        />
                    </div>
                    <div>
                        <Label htmlFor="load-amount">Amount (GHS)</Label>
                        <Input
                        id="load-amount"
                        type="number"
                        min="10"
                        max="5000"
                        step="0.01"
                        placeholder="100.00"
                        value={loadForm.amount}
                        onChange={(e) => setLoadForm({ ...loadForm, amount: e.target.value })}
                        required
                        />
                    </div>
                    <Button 
                        type="submit" 
                        variant="outline" 
                        className="w-full"
                        disabled={!!processing || !loadForm.phone || !loadForm.amount}
                    >
                        {processing === 'Wallet load request' ? (
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        ) : null}
                        Submit Load Request
                    </Button>
                    </form>
                </CardContent>
                </Card>
            </div>

            {/* Recent Transactions */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Recent Transactions</CardTitle>
                    <CardDescription>Your latest purchase history</CardDescription>
                </div>
                <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={fetchDashboardData}
                    disabled={loading}
                >
                    <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
                </CardHeader>
                <CardContent>
                <div className="space-y-4 max-h-[600px] overflow-y-auto">
                    {transactions.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No transactions yet</p>
                    ) : (
                    transactions.slice(0, 10).map((transaction) => (
                        <div
                        key={transaction.id}
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                        >
                        <div className="flex items-center space-x-4">
                            <div className="flex items-center space-x-2">
                            {getStatusIcon(transaction.status)}
                            {transaction.type === 'AIRTIME' ? (
                                <Smartphone className="h-4 w-4 text-blue-500" />
                            ) : (
                                <Wifi className="h-4 w-4 text-green-500" />
                            )}
                            </div>
                            <div>
                            <p className="font-medium">{formatPhoneNumber(transaction.recipient)}</p>
                            <p className="text-sm text-gray-500">
                                {transaction.type === 'DATA' && transaction.product
                                ? `Data Bundle: ${transaction.product}`
                                : `Airtime: ${formatCurrency(transaction.amount)}`
                                }
                            </p>
                            <p className="text-xs text-gray-400">{transaction.trxnRef}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="font-medium">{formatCurrency(transaction.amount)}</p>
                            <p className="text-xs text-gray-500">{timeAgo(transaction.createdAt)}</p>
                            <span className={`inline-block px-2 py-1 text-xs rounded-full ${getStatusColor(transaction.status)}`}>
                            {transaction.status}
                            </span>
                        </div>
                        </div>
                    ))
                    )}
                </div>
                </CardContent>
            </Card>
            </div>
        </div>
        </div>
    );
    }