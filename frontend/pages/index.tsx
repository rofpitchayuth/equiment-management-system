import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Layout from '@/components/Layout';
import StatCard from '@/components/StatCard';
import { useAuth } from '@/hooks/useAuth';
import { reportsAPI } from '@/lib/api';

export default function DashboardPage() {
    const { user, loading, logout } = useAuth();
    const router = useRouter();
    const [summary, setSummary] = useState<any>(null);
    const [loadingData, setLoadingData] = useState(true);

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (user) {
            loadSummary();
        }
    }, [user]);

    const loadSummary = async () => {
        try {
            const res = await reportsAPI.getSummary();
            setSummary(res.data);
        } catch (error) {
            console.error('Failed to load summary:', error);
        } finally {
            setLoadingData(false);
        }
    };

    if (loading || !user) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600">Loading...</p>
                </div>
            </div>
        );
    }

    return (
        <>
            <Head>
                <title>Dashboard - Equipment Management System</title>
            </Head>

            <Layout user={user} onLogout={logout}>
                <div className="space-y-8">
                    {/* Page Header */}
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800 mb-2">Dashboard</h1>
                        <p className="text-slate-500">Overview of equipment status and operations</p>
                    </div>

                    {/* Stats Grid */}
                    {loadingData ? (
                        <div className="text-center py-12">
                            <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                        </div>
                    ) : summary ? (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                <StatCard
                                    title="Total Sites (DUID)"
                                    value={summary.total_duids}
                                    icon="🏢"
                                    color="blue"
                                />
                                <StatCard
                                    title="Total Equipment"
                                    value={summary.total_equipment}
                                    icon="📦"
                                    color="green"
                                />
                                <StatCard
                                    title="Pending Checks"
                                    value={summary.pending_checks}
                                    icon="⏳"
                                    color="yellow"
                                />
                                <StatCard
                                    title="Discrepancies"
                                    value={summary.discrepancies}
                                    icon="⚠️"
                                    color="red"
                                />
                            </div>

                            {/* Match Statistics */}
                            {summary.match_statistics && summary.match_statistics.length > 0 && (
                                <div className="card">
                                    <div className="p-6">
                                        <h2 className="text-xl font-bold text-slate-800 mb-4">SN Match Statistics</h2>
                                        <div className="space-y-3">
                                            {summary.match_statistics.map((stat: any) => (
                                                <div key={stat.match_status} className="flex items-center justify-between">
                                                    <div className="flex items-center space-x-3">
                                                        <div className={`w-3 h-3 rounded-full ${stat.match_status === 'MATCH' ? 'bg-green-500' :
                                                                stat.match_status === 'AUTO-SWAP' ? 'bg-yellow-500' :
                                                                    'bg-red-500'
                                                            }`}></div>
                                                        <span className="text-sm font-medium text-slate-700">{stat.match_status}</span>
                                                    </div>
                                                    <span className="text-2xl font-bold text-slate-800">{stat.count}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="card p-12 text-center">
                            <p className="text-slate-500">No data available</p>
                        </div>
                    )}

                    {/* Quick Actions */}
                    <div className="card">
                        <div className="p-6">
                            <h2 className="text-xl font-bold text-slate-800 mb-4">Quick Actions</h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <button
                                    onClick={() => router.push('/sites')}
                                    className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200 rounded-lg border border-blue-200 transition-all text-left"
                                >
                                    <div className="text-2xl mb-2">🏢</div>
                                    <div className="font-medium text-slate-800">View All Sites</div>
                                    <div className="text-xs text-slate-500 mt-1">Browse DUID sites</div>
                                </button>

                                {user.role === 'admin' && (
                                    <>
                                        <button
                                            onClick={() => router.push('/admin/borrowing')}
                                            className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 hover:from-purple-100 hover:to-purple-200 rounded-lg border border-purple-200 transition-all text-left"
                                        >
                                            <div className="text-2xl mb-2">🔄</div>
                                            <div className="font-medium text-slate-800">Manage Borrowing</div>
                                            <div className="text-xs text-slate-500 mt-1">Approve requests</div>
                                        </button>

                                        <button
                                            onClick={() => router.push('/reports')}
                                            className="p-4 bg-gradient-to-br from-green-50 to-green-100 hover:from-green-100 hover:to-green-200 rounded-lg border border-green-200 transition-all text-left"
                                        >
                                            <div className="text-2xl mb-2">📊</div>
                                            <div className="font-medium text-slate-800">View Reports</div>
                                            <div className="text-xs text-slate-500 mt-1">Discrepancies & analysis</div>
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </Layout>
        </>
    );
}
