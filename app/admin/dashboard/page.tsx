    'use client';

    import { useEffect, useState } from 'react';
    import { useUser } from '@clerk/nextjs';
import { useClerk } from '@clerk/nextjs';
    import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    } from '@/components/ui/card';
    import { Button } from '@/components/ui/button';
    import { Input } from '@/components/ui/input';
    import { Label } from '@/components/ui/label';
    import {
    Users,
    Wallet,
    TrendingUp,
    Clock,
    CheckCircle,
    UserPlus,
    LogOut,
    Server,
    } from 'lucide-react';
    import { formatCurrency, timeAgo } from '@/lib/utils';

    interface Vendor {
    id: string;
    name: string;
    phone: string;
    email?: string;
    isActive: boolean;
    wallet?: { balance: number };
    _count: { transactions: number };
    createdAt: string;
    }

    interface Request {
    id: string;
    type: string;
    amount: number;
    status: string;
    vendor: { name: string; phone: string };
    createdAt: string;
    meta: any;
    }

    export default function AdminDashboard() {
    const { user } = useUser();
    const { signOut } = useClerk();
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [requests, setRequests] = useState<Request[]>([]);
    const [vendorForm, setVendorForm] = useState({
        name: '',
        phone: '',
        email: '',
    });
    const [tppBalance, setTppBalance] = useState<number>(0);
    const [loading, setLoading] = useState(true);

    // Fetch admin data
    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
        const [vendorsRes, requestsRes, walletsRes] = await Promise.all([
            fetch('/api/admin/vendors'),
            fetch('/api/admin/requests?status=PENDING'),
            fetch('/api/admin/wallets'),
        ]);

        if (vendorsRes.ok) {
            const vendorData = await vendorsRes.json();
            setVendors(vendorData.vendors);
        }

        if (requestsRes.ok) {
            const requestData = await requestsRes.json();
            setRequests(requestData.requests);
        }

        if (walletsRes.ok) {
            const walletData = await walletsRes.json();
            setTppBalance(walletData.mainAdminTppBalance || 0);
        }
        } catch (error) {
        console.error('Error fetching dashboard data:', error);
        } finally {
        setLoading(false);
        }
    };

    const createVendor = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
        const response = await fetch('/api/admin/vendors', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(vendorForm),
        });

        const data = await response.json();
        if (response.ok) {
            setVendorForm({ name: '', phone: '', email: '' });
            fetchDashboardData();
            alert('Sub-vendor created successfully via Clerk invite!');
        } else {
            alert(data.error || 'Failed to create vendor');
        }
        } catch (error) {
        alert('Error creating vendor');
        }
    };

    const approveRequest = async (requestId: string) => {
        try {
        const response = await fetch(`/api/admin/requests/${requestId}/approve`, {
            method: 'POST',
        });

        const data = await response.json();
        if (response.ok) {
            fetchDashboardData();
            alert('Request approved successfully (TPP confirmed)!');
        } else {
            alert(data.error || 'Failed to approve request');
        }
        } catch (error) {
        alert('Error approving request');
        }
    };

    const getTotalBalance = () =>
        vendors.reduce((sum, vendor) => sum + (vendor.wallet?.balance || 0), 0);

    const getTotalTransactions = () =>
        vendors.reduce((sum, vendor) => sum + vendor._count.transactions, 0);

    if (loading) {
        return (
        <div className="min-h-screen flex items-center justify-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
        <div className="container-responsive py-8">
            {/* Header */}
            <div className="mb-8 flex items-center justify-between">
            <div>
                <h1 className="text-3xl font-bold text-gray-900">
                Admin Dashboard
                </h1>
                <p className="text-gray-600">
                Welcome {user?.fullName}, manage sub-vendors and monitor activity
                </p>
            </div>
            <Button variant="outline" onClick={async () => {
                try {
                  // clear local/session tokens if any
                  if (typeof window !== 'undefined') {
                    localStorage.removeItem('token');
                    sessionStorage.removeItem('token');
                  }
                  await signOut();
                } catch (e) {
                  // fallback
                  if (typeof window !== 'undefined') {
                    localStorage.removeItem('token');
                    sessionStorage.removeItem('token');
                  }
                  window.location.href = '/';
                }
              }}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Sub-Vendors</CardTitle>
                <Users className="h-4 w-4" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">{vendors.length}</div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Vendor Wallets</CardTitle>
                <Wallet className="h-4 w-4" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold text-green-600">
                    {formatCurrency(getTotalBalance())}
                </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Transactions</CardTitle>
                <TrendingUp className="h-4 w-4" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">{getTotalTransactions()}</div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
                <Clock className="h-4 w-4" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold text-yellow-600">
                    {requests.length}
                </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">TPP Balance</CardTitle>
                <Server className="h-4 w-4" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                    {formatCurrency(tppBalance)}
                </div>
                </CardContent>
            </Card>
            </div>

            {/* Create Vendor Form */}
            <Card className="mb-8">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5" />
                Create Sub-Vendor
                </CardTitle>
                <CardDescription>
                This will create a Clerk account and link it as a vendor
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={createVendor} className="space-y-4">
                <div>
                    <Label htmlFor="vendor-name">Business Name</Label>
                    <Input
                    id="vendor-name"
                    placeholder="ABC Telecom Services"
                    value={vendorForm.name}
                    onChange={(e) =>
                        setVendorForm({ ...vendorForm, name: e.target.value })
                    }
                    required
                    />
                </div>
                <div>
                    <Label htmlFor="vendor-phone">Phone Number</Label>
                    <Input
                    id="vendor-phone"
                    placeholder="0241234567"
                    value={vendorForm.phone}
                    onChange={(e) =>
                        setVendorForm({ ...vendorForm, phone: e.target.value })
                    }
                    required
                    />
                </div>
                <div>
                    <Label htmlFor="vendor-email">Email (Optional)</Label>
                    <Input
                    id="vendor-email"
                    type="email"
                    placeholder="contact@abctelecom.com"
                    value={vendorForm.email}
                    onChange={(e) =>
                        setVendorForm({ ...vendorForm, email: e.target.value })
                    }
                    />
                </div>
                <Button type="submit" className="w-full">
                    Create & Invite Vendor
                </Button>
                </form>
            </CardContent>
            </Card>

            {/* Pending Requests */}
            {requests.length > 0 && (
            <Card>
                <CardHeader>
                <CardTitle>Pending Wallet Load Requests</CardTitle>
                <CardDescription>
                    Approve after TPP confirms C2B payment
                </CardDescription>
                </CardHeader>
                <CardContent>
                {requests.map((req) => (
                    <div
                    key={req.id}
                    className="flex items-center justify-between p-4 border rounded-lg mb-3 bg-yellow-50"
                    >
                    <div>
                        <p className="font-medium">{req.vendor.name}</p>
                        <p className="text-sm text-gray-500">{req.vendor.phone}</p>
                        <p className="text-xs text-gray-400">
                        Mobile Money: {req.meta?.phone} • {timeAgo(req.createdAt)}
                        </p>
                    </div>
                    <div className="flex gap-3 items-center">
                        <span className="font-bold text-lg">
                        {formatCurrency(req.amount)}
                        </span>
                        <Button
                        onClick={() => approveRequest(req.id)}
                        className="bg-green-600 hover:bg-green-700"
                        >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approve
                        </Button>
                    </div>
                    </div>
                ))}
                </CardContent>
            </Card>
            )}
        </div>
        </div>
    );
    }
