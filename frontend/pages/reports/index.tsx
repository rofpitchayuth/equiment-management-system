import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Layout from '@/components/Layout';
import MatchStatusBadge from '@/components/MatchStatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { reportsAPI } from '@/lib/api';

export default function ReportsPage() {
    const { user, loading, logout } = useAuth();
    const router = useRouter();
    const [discrepancies, setDiscrepancies] = useState<any[]>([]);
    const [loadingData, setLoadingData] = useState(true);
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (user) {
            loadDiscrepancies();
        }
    }, [user]);

    const loadDiscrepancies = async () => {
        try {
            const res = await reportsAPI.getDiscrepancies();
            setDiscrepancies(res.data.discrepancies);
        } catch (error) {
            console.error('Failed to load discrepancies:', error);
        } finally {
            setLoadingData(false);
        }
    };

    const filteredDiscrepancies = discrepancies.filter((disc) => {
        if (filter === 'all') return true;
        return disc.match_status === filter;
    });

    if (loading || !user) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <>
            <Head>
                <title>Discrepancy Reports - Equipment Management System</title>
            </Head>

            <Layout user={user} onLogout={logout}>
                <div className="space-y-6">
                    {/* Header */}
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800 mb-2">Discrepancy Reports</h1>
                        <p className="text-slate-500">View all SN matching discrepancies and issues</p>
                    </div>

                    {/* Filters */}
                    <div className="card">
                        <div className="p-4">
                            <div className="flex flex-wrap gap-2">
                                <button
                                    onClick={() => setFilter('all')}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filter === 'all'
                                            ? 'bg-primary-600 text-white'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                        }`}
                                >
                                    All ({discrepancies.length})
                                </button>
                                <button
                                    onClick={() => setFilter('AUTO-SWAP')}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filter === 'AUTO-SWAP'
                                            ? 'bg-yellow-600 text-white'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                        }`}
                                >
                                    Auto-Swap ({discrepancies.filter((d) => d.match_status === 'AUTO-SWAP').length})
                                </button>
                                <button
                                    onClick={() => setFilter('NOT_FOUND')}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filter === 'NOT_FOUND'
                                            ? 'bg-red-600 text-white'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                        }`}
                                >
                                    Not Found ({discrepancies.filter((d) => d.match_status === 'NOT_FOUND').length})
                                </button>
                                <button
                                    onClick={() => setFilter('ISC_ONLY')}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filter === 'ISC_ONLY'
                                            ? 'bg-orange-600 text-white'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                        }`}
                                >
                                    ISC Only ({discrepancies.filter((d) => d.match_status === 'ISC_ONLY').length})
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Discrepancies Table */}
                    {loadingData ? (
                        <div className="text-center py-12">
                            <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                        </div>
                    ) : filteredDiscrepancies.length === 0 ? (
                        <div className="card p-12 text-center">
                            <p className="text-slate-500">No discrepancies found</p>
                        </div>
                    ) : (
                        <div className="card">
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-slate-200 bg-slate-50">
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">DUID</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Site Name</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Item</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Expected SN</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Actual SN</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Status</th>
                                            <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Note</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredDiscrepancies.map((disc, idx) => (
                                            <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                                                <td className="py-3 px-4 text-sm font-mono text-xs">{disc.duid}</td>
                                                <td className="py-3 px-4 text-sm">{disc.site_name || '-'}</td>
                                                <td className="py-3 px-4 text-sm">
                                                    <div className="font-medium">{disc.item_description}</div>
                                                    <div className="text-xs text-slate-500">PO: {disc.po_no}</div>
                                                </td>
                                                <td className="py-3 px-4 text-sm font-mono text-xs">{disc.expected_sn || '-'}</td>
                                                <td className="py-3 px-4 text-sm font-mono text-xs">{disc.actual_sn || '-'}</td>
                                                <td className="py-3 px-4 text-sm">
                                                    <MatchStatusBadge status={disc.match_status} />
                                                </td>
                                                <td className="py-3 px-4 text-sm text-slate-600">{disc.match_note || '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </Layout>
        </>
    );
}
