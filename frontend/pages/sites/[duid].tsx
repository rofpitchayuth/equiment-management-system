import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Layout from '@/components/Layout';
import MatchStatusBadge from '@/components/MatchStatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { duidAPI, matchAPI, borrowAPI, fieldAdjustmentsAPI } from '@/lib/api';

export default function SiteDetailPage() {
    const { user, loading, logout } = useAuth();
    const router = useRouter();
    const { duid } = router.query;

    const [site, setSite] = useState<any>(null);
    const [equipment, setEquipment] = useState<any[]>([]);
    const [loadingData, setLoadingData] = useState(true);
    const [validating, setValidating] = useState(false);
    const [showBorrowModal, setShowBorrowModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState<any>(null);
    const [recommendations, setRecommendations] = useState<any>(null);
    const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
    const [fieldQuantity, setFieldQuantity] = useState('');
    const [adjustmentReason, setAdjustmentReason] = useState('');
    const [submittingAdjustment, setSubmittingAdjustment] = useState(false);

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (user && duid && typeof duid === 'string') {
            loadSiteData(duid);
        }
    }, [user, duid]);

    const loadSiteData = async (duidStr: string) => {
        try {
            const [siteRes, equipmentRes] = await Promise.all([
                duidAPI.getOne(duidStr),
                duidAPI.getEquipment(duidStr),
            ]);
            setSite(siteRes.data.site);
            setEquipment(equipmentRes.data.equipment);
        } catch (error) {
            console.error('Failed to load site data:', error);
        } finally {
            setLoadingData(false);
        }
    };

    const runValidation = async () => {
        if (!duid || typeof duid !== 'string') return;

        setValidating(true);
        try {
            await matchAPI.validate(duid);
            await loadSiteData(duid);
            alert('SN validation completed successfully!');
        } catch (error: any) {
            alert('Validation failed: ' + (error.response?.data?.error || 'Unknown error'));
        } finally {
            setValidating(false);
        }
    };

    const handleBorrowClick = async (item: any) => {
        if (item.quantity_available >= 0) {
            alert('This item has sufficient quantity. No borrowing needed.');
            return;
        }

        setSelectedItem(item);
        try {
            const res = await borrowAPI.getRecommendations(duid as string, item.item_code);
            setRecommendations(res.data);
            setShowBorrowModal(true);
        } catch (error) {
            alert('Failed to get recommendations');
        }
    };

    const createBorrowRequest = async (fromPoId: number, quantity: number) => {
        try {
            await borrowAPI.createRequest({
                from_po_id: fromPoId,
                to_duid: duid,
                item_code: selectedItem.item_code,
                quantity,
            });
            alert('Borrowing request created successfully!');
            setShowBorrowModal(false);
        } catch (error) {
            alert('Failed to create request');
        }
    };

    const handleAdjustmentClick = (item: any) => {
        setSelectedItem(item);
        setFieldQuantity(item.quantity_allocated.toString());
        setAdjustmentReason('');
        setShowAdjustmentModal(true);
    };

    const submitAdjustment = async () => {
        if (!selectedItem || !site) return;

        const qty = parseInt(fieldQuantity);
        if (isNaN(qty) || qty < 0) {
            alert('Please enter a valid quantity');
            return;
        }

        if (qty === selectedItem.quantity_allocated) {
            alert('Field quantity is the same as PO quantity. No adjustment needed.');
            return;
        }

        if (!adjustmentReason.trim()) {
            alert('Please provide a reason for the quantity difference');
            return;
        }

        setSubmittingAdjustment(true);
        try {
            await fieldAdjustmentsAPI.submit({
                duid_id: site.id,
                po_id: selectedItem.id,
                item_code: selectedItem.item_code,
                item_description: selectedItem.item_description,
                po_quantity: selectedItem.quantity_allocated,
                field_quantity: qty,
                reason: adjustmentReason
            });
            alert('Adjustment request submitted successfully!');
            setShowAdjustmentModal(false);
        } catch (error: any) {
            alert('Failed to submit: ' + (error.response?.data?.error || 'Unknown error'));
        } finally {
            setSubmittingAdjustment(false);
        }
    };

    if (loading || !user || loadingData) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    if (!site) {
        return (
            <Layout user={user} onLogout={logout}>
                <div className="card p-12 text-center">
                    <p className="text-slate-500">Site not found</p>
                </div>
            </Layout>
        );
    }

    return (
        <>
            <Head>
                <title>{site.duid} - Equipment Management System</title>
            </Head>

            <Layout user={user} onLogout={logout}>
                <div className="space-y-6">
                    {/* Site Info Card */}
                    <div className="card">
                        <div className="p-6">
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <h1 className="text-2xl font-bold text-slate-800 mb-2">{site.duid}</h1>
                                    <p className="text-slate-500">{site.site_name || 'No site name'}</p>
                                </div>
                                <button
                                    onClick={runValidation}
                                    disabled={validating}
                                    className="btn btn-primary disabled:opacity-50"
                                >
                                    {validating ? 'Validating...' : '🔍 Run SN Validation'}
                                </button>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                <div>
                                    <span className="text-slate-500">Site Code:</span>
                                    <p className="font-medium text-slate-800">{site.site_code || '-'}</p>
                                </div>
                                <div>
                                    <span className="text-slate-500">Node Name:</span>
                                    <p className="font-medium text-slate-800">{site.node_name || '-'}</p>
                                </div>
                                <div>
                                    <span className="text-slate-500">Province:</span>
                                    <p className="font-medium text-slate-800">{site.province || '-'}</p>
                                </div>
                                <div>
                                    <span className="text-slate-500">Rack:</span>
                                    <p className="font-medium text-slate-800">{site.rack_name || '-'}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Equipment Table */}
                    <div className="card">
                        <div className="p-6">
                            <h2 className="text-xl font-bold text-slate-800 mb-4">Equipment List</h2>

                            {equipment.length === 0 ? (
                                <p className="text-center text-slate-500 py-8">No equipment found</p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b border-slate-200">
                                                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Group</th>
                                                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Description</th>
                                                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">PO No.</th>
                                                <th className="text-center py-3 px-4 text-sm font-medium text-slate-600">Allocated</th>
                                                <th className="text-center py-3 px-4 text-sm font-medium text-slate-600">Used</th>
                                                <th className="text-center py-3 px-4 text-sm font-medium text-slate-600">Available</th>
                                                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">SN Status</th>
                                                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {equipment.map((item, idx) => (
                                                <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                                                    <td className="py-3 px-4 text-sm">{item.asset_group || '-'}</td>
                                                    <td className="py-3 px-4 text-sm font-medium">{item.item_description}</td>
                                                    <td className="py-3 px-4 text-sm">{item.po_no}</td>
                                                    <td className="py-3 px-4 text-center text-sm">{item.quantity_allocated}</td>
                                                    <td className="py-3 px-4 text-center text-sm">{item.quantity_used}</td>
                                                    <td className={`py-3 px-4 text-center text-sm font-medium ${item.quantity_available < 0 ? 'text-red-600' :
                                                        item.quantity_available === 0 ? 'text-yellow-600' :
                                                            'text-green-600'
                                                        }`}>
                                                        {item.quantity_available}
                                                    </td>
                                                    <td className="py-3 px-4 text-sm">
                                                        {item.match_status ? (
                                                            <MatchStatusBadge status={item.match_status} />
                                                        ) : (
                                                            <span className="text-slate-400 text-xs">Not checked</span>
                                                        )}
                                                    </td>
                                                    <td className="py-3 px-4 text-sm">
                                                        <div className="flex gap-2">
                                                            {item.quantity_available < 0 && user.role === 'admin' && (
                                                                <button
                                                                    onClick={() => handleBorrowClick(item)}
                                                                    className="text-primary-600 hover:text-primary-700 font-medium text-xs"
                                                                >
                                                                    Find Borrow
                                                                </button>
                                                            )}
                                                            {user.role === 'field_user' && (
                                                                <button
                                                                    onClick={() => handleAdjustmentClick(item)}
                                                                    className="text-blue-600 hover:text-blue-700 font-medium text-xs"
                                                                >
                                                                    📝 Adjust Qty
                                                                </button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Borrow Modal */}
                {showBorrowModal && recommendations && selectedItem && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
                            <div className="p-6 border-b border-slate-200">
                                <h3 className="text-xl font-bold text-slate-800">Borrowing Recommendations</h3>
                                <p className="text-sm text-slate-500 mt-1">
                                    {selectedItem.item_description} - Need: {recommendations.needed} units
                                </p>
                            </div>

                            <div className="p-6">
                                {recommendations.recommendations.length === 0 ? (
                                    <p className="text-center text-slate-500 py-8">No available sources found</p>
                                ) : (
                                    <div className="space-y-3">
                                        {recommendations.recommendations.map((rec: any, idx: number) => (
                                            <div key={idx} className="p-4 border border-slate-200 rounded-lg hover:border-primary-300 transition-all">
                                                <div className="flex justify-between items-start mb-2">
                                                    <div>
                                                        <p className="font-medium text-slate-800">PO: {rec.po_no}</p>
                                                        <p className="text-sm text-slate-500">From: {rec.from_duid}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-sm text-slate-500">Available: {rec.available}</p>
                                                        <p className="font-bold text-primary-600">Recommend: {rec.recommended}</p>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => createBorrowRequest(rec.po_id, rec.recommended)}
                                                    className="w-full btn btn-primary btn-sm mt-2"
                                                >
                                                    Create Borrow Request ({rec.recommended} units)
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {!recommendations.can_fulfill && (
                                    <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                                        <p className="text-sm text-yellow-800">
                                            ⚠️ Warning: Cannot fully fulfill shortage. Remaining: {recommendations.remaining_shortage} units
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="p-6 border-t border-slate-200">
                                <button
                                    onClick={() => setShowBorrowModal(false)}
                                    className="w-full btn btn-secondary"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Adjustment Modal */}
                {showAdjustmentModal && selectedItem && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full">
                            <div className="p-6 border-b border-slate-200">
                                <h3 className="text-xl font-bold text-slate-800">Report Actual Quantity</h3>
                                <p className="text-sm text-slate-500 mt-1">{selectedItem.item_description}</p>
                            </div>

                            <div className="p-6 space-y-4">
                                <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                                    <p className="text-sm text-blue-800">
                                        💡 Report the actual quantity found on-site if it differs from the PO allocation
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-2">
                                        PO Allocated Quantity
                                    </label>
                                    <input
                                        type="text"
                                        value={selectedItem.quantity_allocated}
                                        disabled
                                        className="w-full px-4 py-2 bg-slate-100 border border-slate-300 rounded-lg text-slate-700"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-2">
                                        Actual Quantity Found *
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={fieldQuantity}
                                        onChange={e => setFieldQuantity(e.target.value)}
                                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                        placeholder="Enter actual quantity found"
                                    />
                                    {parseInt(fieldQuantity) !== selectedItem.quantity_allocated && fieldQuantity && (
                                        <p className={`text-sm mt-1 font-medium ${parseInt(fieldQuantity) > selectedItem.quantity_allocated
                                                ? 'text-green-600'
                                                : 'text-red-600'
                                            }`}>
                                            {parseInt(fieldQuantity) > selectedItem.quantity_allocated ? '+' : ''}
                                            {parseInt(fieldQuantity) - selectedItem.quantity_allocated} difference
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-2">
                                        Reason for Difference *
                                    </label>
                                    <textarea
                                        value={adjustmentReason}
                                        onChange={e => setAdjustmentReason(e.target.value)}
                                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                        rows={3}
                                        placeholder="Example: Found additional items during inspection, or some items were damaged/missing"
                                    />
                                </div>
                            </div>

                            <div className="p-6 border-t border-slate-200 flex gap-3">
                                <button
                                    onClick={() => setShowAdjustmentModal(false)}
                                    className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
                                    disabled={submittingAdjustment}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={submitAdjustment}
                                    disabled={submittingAdjustment}
                                    className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-medium disabled:opacity-50"
                                >
                                    {submittingAdjustment ? 'Submitting...' : 'Submit Request'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </Layout>
        </>
    );
}
