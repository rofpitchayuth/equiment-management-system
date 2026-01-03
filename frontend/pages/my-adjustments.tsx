import { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout';
import { useAuth } from '@/hooks/useAuth';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function MyAdjustmentsPage() {
    const { user, loading, logout } = useAuth();
    const router = useRouter();

    const [adjustments, setAdjustments] = useState<any[]>([]);
    const [loadingData, setLoadingData] = useState(true);

    useEffect(() => {
        if (!loading && (!user || user.role !== 'field_user')) {
            router.push('/login');
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (user && user.role === 'field_user') {
            loadAdjustments();
        }
    }, [user]);

    const loadAdjustments = async () => {
        setLoadingData(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE}/field-adjustments/my-requests`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            setAdjustments(data.adjustments || []);
        } catch (error) {
            console.error('Failed to load adjustments:', error);
        } finally {
            setLoadingData(false);
        }
    };

    if (loading || !user || loadingData) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <>
            <Head>
                <title>My Quantity Adjustments</title>
            </Head>

            <Layout user={user} onLogout={logout}>
                <div className="space-y-6">
                    <h1 className="text-3xl font-bold text-slate-800">My Quantity Adjustment Requests</h1>

                    <div className="card">
                        <div className="p-6">
                            {adjustments.length === 0 ? (
                                <div className="text-center py-12">
                                    <p className="text-slate-500 mb-4">No adjustment requests yet</p>
                                    <p className="text-sm text-slate-400">
                                        Visit a site to submit a quantity adjustment request
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {adjustments.map(adj => (
                                        <div key={adj.id} className="border border-slate-200 rounded-lg p-4">
                                            <div className="flex justify-between items-start mb-3">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <h3 className="font-bold text-slate-800">{adj.item_description}</h3>
                                                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${adj.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                                                adj.status === 'approved' ? 'bg-green-100 text-green-700' :
                                                                    'bg-red-100 text-red-700'
                                                            }`}>
                                                            {adj.status}
                                                        </span>
                                                    </div>

                                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm mb-3">
                                                        <div>
                                                            <span className="text-slate-500">DUID:</span>
                                                            <p className="font-medium text-slate-800 truncate">{adj.duid}</p>
                                                        </div>
                                                        <div>
                                                            <span className="text-slate-500">Site:</span>
                                                            <p className="font-medium text-slate-800">{adj.site_name}</p>
                                                        </div>
                                                        <div>
                                                            <span className="text-slate-500">PO Number:</span>
                                                            <p className="font-medium text-slate-800">{adj.po_no}</p>
                                                        </div>
                                                    </div>

                                                    <div className="flex gap-6 items-center mb-2">
                                                        <div className="text-sm">
                                                            <span className="text-slate-500">PO Quantity: </span>
                                                            <span className="font-bold text-slate-700">{adj.po_quantity}</span>
                                                        </div>
                                                        <div className="text-2xl text-slate-400">→</div>
                                                        <div className="text-sm">
                                                            <span className="text-slate-500">Field Found: </span>
                                                            <span className="font-bold text-blue-600">{adj.field_quantity}</span>
                                                        </div>
                                                        <div className={`text-sm font-bold ${adj.quantity_difference > 0 ? 'text-green-600' : 'text-red-600'
                                                            }`}>
                                                            {adj.quantity_difference > 0 ? '+' : ''}{adj.quantity_difference}
                                                        </div>
                                                    </div>

                                                    {adj.reason && (
                                                        <div className="text-sm bg-slate-50 p-3 rounded-lg mb-2">
                                                            <span className="text-slate-500">Reason: </span>
                                                            <span className="text-slate-700">{adj.reason}</span>
                                                        </div>
                                                    )}

                                                    {adj.status !== 'pending' && adj.admin_notes && (
                                                        <div className={`text-sm p-3 rounded-lg ${adj.status === 'approved'
                                                                ? 'bg-green-50 border border-green-200'
                                                                : 'bg-red-50 border border-red-200'
                                                            }`}>
                                                            <span className="text-slate-500">Admin Response: </span>
                                                            <span className={adj.status === 'approved' ? 'text-green-700' : 'text-red-700'}>
                                                                {adj.admin_notes}
                                                            </span>
                                                        </div>
                                                    )}

                                                    {adj.reviewed_by_username && (
                                                        <div className="text-xs text-slate-500 mt-2">
                                                            Reviewed by {adj.reviewed_by_username} on {new Date(adj.reviewed_at).toLocaleString()}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="text-xs text-slate-400">
                                                Submitted: {new Date(adj.requested_at).toLocaleString()}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </Layout>
        </>
    );
}
