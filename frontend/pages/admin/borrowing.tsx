import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Layout from '@/components/Layout';
import { useAuth } from '@/hooks/useAuth';
import { borrowAPI } from '@/lib/api';

export default function BorrowingAdminPage() {
    const { user, loading, logout } = useAuth();
    const router = useRouter();
    const [records, setRecords] = useState<any[]>([]);
    const [loadingData, setLoadingData] = useState(true);

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        } else if (!loading && user && user.role !== 'admin') {
            router.push('/');
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (user && user.role === 'admin') {
            loadRecords();
        }
    }, [user]);

    const loadRecords = async () => {
        try {
            const res = await borrowAPI.getAll();
            setRecords(res.data.records);
        } catch (error) {
            console.error('Failed to load borrowing records:', error);
        } finally {
            setLoadingData(false);
        }
    };

    const handleApprove = async (id: number) => {
        if (!confirm('Approve this borrowing request?')) return;

        try {
            await borrowAPI.approve(id);
            alert('Request approved successfully!');
            loadRecords();
        } catch (error) {
            alert('Failed to approve request');
        }
    };

    const handleReturn = async (id: number) => {
        if (!confirm('Mark this equipment as returned?')) return;

        try {
            await borrowAPI.returnEquipment(id);
            alert('Equipment marked as returned!');
            loadRecords();
        } catch (error) {
            alert('Failed to mark as returned');
        }
    };

    if (loading || !user || user.role !== 'admin') {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <>
            <Head>
                <title>Borrowing Management - Equipment Management System</title>
            </Head>

            <Layout user={user} onLogout={logout}>
                <div className="space-y-6">
                    {/* Header */}
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800 mb-2">Borrowing Management</h1>
                        <p className="text-slate-500">Manage equipment borrowing requests and track locations</p>
                    </div>

                    {/* Records */}
                    {loadingData ? (
                        <div className="text-center py-12">
                            <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                        </div>
                    ) : records.length === 0 ? (
                        <div className="card p-12 text-center">
                            <p className="text-slate-500">No borrowing records found</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {records.map((record) => (
                                <div key={record.id} className="card">
                                    <div className="p-6">
                                        <div className="flex items-start justify-between mb-4">
                                            <div>
                                                <h3 className="text-lg font-bold text-slate-800 mb-1">
                                                    {record.item_description}
                                                </h3>
                                                <p className="text-sm text-slate-500">
                                                    PO: {record.po_no} | Item Code: {record.item_code}
                                                </p>
                                            </div>
                                            <div>
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${record.status === 'approved' ? 'bg-green-100 text-green-800' :
                                                        record.status === 'returned' ? 'bg-slate-100 text-slate-800' :
                                                            'bg-yellow-100 text-yellow-800'
                                                    }`}>
                                                    {record.status.toUpperCase()}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                                            <div>
                                                <span className="text-slate-500">To DUID:</span>
                                                <p className="font-medium text-slate-800">{record.to_duid_name}</p>
                                            </div>
                                            <div>
                                                <span className="text-slate-500">Quantity:</span>
                                                <p className="font-medium text-slate-800">{record.quantity} units</p>
                                            </div>
                                            <div>
                                                <span className="text-slate-500">Approved By:</span>
                                                <p className="font-medium text-slate-800">{record.approved_by_username || '-'}</p>
                                            </div>
                                            <div>
                                                <span className="text-slate-500">Approved At:</span>
                                                <p className="font-medium text-slate-800">
                                                    {record.approved_at ? new Date(record.approved_at).toLocaleDateString() : '-'}
                                                </p>
                                            </div>
                                        </div>

                                        {record.status === 'pending' && (
                                            <div className="flex space-x-2">
                                                <button
                                                    onClick={() => handleApprove(record.id)}
                                                    className="btn btn-primary btn-sm"
                                                >
                                                    ✓ Approve
                                                </button>
                                            </div>
                                        )}

                                        {record.status === 'approved' && (
                                            <button
                                                onClick={() => handleReturn(record.id)}
                                                className="btn btn-secondary btn-sm"
                                            >
                                                ↩ Mark as Returned
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </Layout>
        </>
    );
}
