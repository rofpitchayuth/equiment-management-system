import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';
import Layout from '@/components/Layout';
import { useAuth } from '@/hooks/useAuth';
import { duidAPI } from '@/lib/api';

export default function SitesPage() {
    const { user, loading, logout } = useAuth();
    const router = useRouter();
    const [sites, setSites] = useState<any[]>([]);
    const [loadingData, setLoadingData] = useState(true);
    const [search, setSearch] = useState('');

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (user) {
            loadSites();
        }
    }, [user]);

    const loadSites = async () => {
        try {
            const res = await duidAPI.getAll();
            setSites(res.data.sites);
        } catch (error) {
            console.error('Failed to load sites:', error);
        } finally {
            setLoadingData(false);
        }
    };

    const filteredSites = sites.filter((site) =>
        site.duid.toLowerCase().includes(search.toLowerCase()) ||
        site.site_name?.toLowerCase().includes(search.toLowerCase())
    );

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
                <title>Sites - Equipment Management System</title>
            </Head>

            <Layout user={user} onLogout={logout}>
                <div className="space-y-6">
                    {/* Header */}
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800 mb-2">Sites (DUID)</h1>
                        <p className="text-slate-500">Browse and manage all site locations</p>
                    </div>

                    {/* Search */}
                    <div className="card">
                        <div className="p-4">
                            <input
                                type="text"
                                placeholder="🔍 Search by DUID or site name..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="input"
                            />
                        </div>
                    </div>

                    {/* Sites List */}
                    {loadingData ? (
                        <div className="text-center py-12">
                            <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                        </div>
                    ) : filteredSites.length === 0 ? (
                        <div className="card p-12 text-center">
                            <p className="text-slate-500">No sites found</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4">
                            {filteredSites.map((site) => (
                                <Link key={site.id} href={`/sites/${site.duid}`}>
                                    <div className="card hover:shadow-xl transition-all duration-300 cursor-pointer">
                                        <div className="p-6">
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <h3 className="text-lg font-bold text-slate-800 mb-2">{site.duid}</h3>
                                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                                        <div>
                                                            <span className="text-slate-500">Site Name:</span>
                                                            <p className="font-medium text-slate-800">{site.site_name || '-'}</p>
                                                        </div>
                                                        <div>
                                                            <span className="text-slate-500">Site Code:</span>
                                                            <p className="font-medium text-slate-800">{site.site_code || '-'}</p>
                                                        </div>
                                                        <div>
                                                            <span className="text-slate-500">Province:</span>
                                                            <p className="font-medium text-slate-800">{site.province || '-'}</p>
                                                        </div>
                                                        <div>
                                                            <span className="text-slate-500">Node:</span>
                                                            <p className="font-medium text-slate-800">{site.node_name || '-'}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="ml-4">
                                                    <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center">
                                                        <span className="text-white text-xl">→</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </Layout>
        </>
    );
}
