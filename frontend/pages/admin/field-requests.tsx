import { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout';
import { useAuth } from '@/hooks/useAuth';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function AdminFieldRequestsPage() {
    const { user, loading, logout } = useAuth();
    const router = useRouter();

    const [adjustments, setAdjustments] = useState<any[]>([]);
    const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
    const [loadingData, setLoadingData] = useState(true);
    const [selectedAdjustment, setSelectedAdjustment] = useState<any>(null);
    const [showReviewModal, setShowReviewModal] = useState(false);
    const [reviewAction, setReviewAction] = useState<'approved' | 'rejected'>('approved');
    const [adminNotes, setAdminNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!loading && (!user || user.role !== 'admin')) {
            router.push('/login');
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (user && user.role === 'admin') {
            loadAdjustments();
        }
    }, [user, filter]);

    const loadAdjustments = async () => {
        setLoadingData(true);
        try {
            const token = localStorage.getItem('token');
            const url = filter === 'all'
                ? `${API_BASE}/field-adjustments/all`
                : `${API_BASE}/field-adjustments/all?status=${filter}`;

            const res = await fetch(url, {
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

    const openReviewModal = (adjustment: any, action: 'approved' | 'rejected') => {
        setSelectedAdjustment(adjustment);
        setReviewAction(action);
        setAdminNotes('');
        setShowReviewModal(true);
    };

    const submitReview = async () => {
        if (!selectedAdjustment) return;

        setSubmitting(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE}/field-adjustments/${selectedAdjustment.id}/review`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    status: reviewAction,
                    admin_notes: adminNotes
                })
            });

            if (res.ok) {
                alert(`Request ${reviewAction} successfully!`);
                setShowReviewModal(false);
                loadAdjustments();
            } else {
                const error = await res.json();
                alert('Failed: ' + error.error);
            }
        } catch (error) {
            console.error('Error reviewing adjustment:', error);
            alert('Failed to submit review');
        } finally {
            setSubmitting(false);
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
                <title>Field Quantity Requests - Admin</title>
            </Head>

            <Layout user={user} onLogout={logout}>
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h1 className="text-3xl font-bold text-slate-800">Field Quantity Adjustment Requests</h1>
                    </div>

                    {/* Filter Tabs */}
                    <div className="flex gap-2 border-b border-slate-200">
                        {(['all', 'pending', 'approved', 'rejected'] as const).map(status => (
                            <button
                                key={status}
                                onClick={() => setFilter(status)}
                                className={`px-4 py-2 font-medium capitalize transition-colors ${filter === status
                                        ? 'text-primary-600 border-b-2 border-primary-600'
                                        : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                {status}
                            </button>
                        ))}
                    </div>

                    {/* Adjustments List */}
                    <div className="card">
                        <div className="p-6">
                            {adjustments.length === 0 ? (
                                <p className="text-center text-slate-500 py-8">No requests found</p>
                            ) : (
                                <div className="space-y-4">
                                    {adjustments.map(adj => (
                                        <div key={adj.id} className="border border-slate-200 rounded-lg p-4 hover:border-primary-300 transition-colors">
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
                                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-2">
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
                                                        <div>
                                                            <span className="text-slate-500">Requested by:</span>
                                                            <p className="font-medium text-slate-800">{adj.requested_by_username}</p>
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
                                                        <div className="text-sm bg-slate-50 p-3 rounded-lg">
                                                            <span className="text-slate-500">Reason: </span>
                                                            <span className="text-slate-700">{adj.reason}</span>
                                                        </div>
                                                    )}

                                                    {adj.admin_notes && (
                                                        <div className="text-sm bg-blue-50 p-3 rounded-lg mt-2">
                                                            <span className="text-slate-500">Admin Notes: </span>
                                                            <span className="text-slate-700">{adj.admin_notes}</span>
                                                        </div>
                                                    )}

                                                    {adj.reviewed_by_username && (
                                                        <div className="text-xs text-slate-500 mt-2">
                                                            Reviewed by {adj.reviewed_by_username} on {new Date(adj.reviewed_at).toLocaleString()}
                                                        </div>
                                                    )}
                                                </div>

                                                {adj.status === 'pending' && (
                                                    <div className="flex gap-2 ml-4">
                                                        <button
                                                            onClick={() => openReviewModal(adj, 'approved')}
                                                            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 font-medium text-sm"
                                                        >
                                                            ✓ Approve
                                                        </button>
                                                        <button
                                                            onClick={() => openReviewModal(adj, 'rejected')}
                                                            className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 font-medium text-sm"
                                                        >
                                                            ✗ Reject
                                                        </button>
                                                    </div>
                                                )}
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

                {/* Review Modal */}
                {showReviewModal && selectedAdjustment && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full">
                            <div className="p-6 border-b border-slate-200">
                                <h3 className="text-xl font-bold text-slate-800">
                                    {reviewAction === 'approved' ? 'Approve' : 'Reject'} Request
                                </h3>
                            </div>

                            <div className="p-6 space-y-4">
                                <div className="bg-slate-50 p-4 rounded-lg">
                                    <p className="text-sm text-slate-600 mb-2">
                                        <strong>{selectedAdjustment.item_description}</strong>
                                    </p>
                                    <p className="text-sm text-slate-600">
                                        PO Quantity: <strong>{selectedAdjustment.po_quantity}</strong> →
                                        Field Found: <strong>{selectedAdjustment.field_quantity}</strong>
                                    </p>
                                </div>

                                {reviewAction === 'approved' && (
                                    <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                                        <p className="text-sm text-blue-800">
                                            ℹ️ Approving this will update the equipment quota to match the field quantity.
                                        </p>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-2">
                                        Admin Notes (Optional)
                                    </label>
                                    <textarea
                                        value={adminNotes}
                                        onChange={e => setAdminNotes(e.target.value)}
                                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                        rows={3}
                                        placeholder="Add any notes or comments..."
                                    />
                                </div>
                            </div>

                            <div className="p-6 border-t border-slate-200 flex gap-3">
                                <button
                                    onClick={() => setShowReviewModal(false)}
                                    className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
                                    disabled={submitting}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={submitReview}
                                    disabled={submitting}
                                    className={`flex-1 px-4 py-2 text-white rounded-lg font-medium ${reviewAction === 'approved'
                                            ? 'bg-green-500 hover:bg-green-600'
                                            : 'bg-red-500 hover:bg-red-600'
                                        } disabled:opacity-50`}
                                >
                                    {submitting ? 'Submitting...' : `Confirm ${reviewAction === 'approved' ? 'Approval' : 'Rejection'}`}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </Layout>
        </>
    );
}
