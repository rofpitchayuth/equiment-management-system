import { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout';
import { useAuth } from '@/hooks/useAuth';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function AdminDataImportPage() {
    const { user, loading, logout } = useAuth();
    const router = useRouter();

    const [stats, setStats] = useState<any>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [dataType, setDataType] = useState<'isc' | 'network'>('isc');
    const [importMode, setImportMode] = useState<'replace' | 'append'>('append');
    const [preview, setPreview] = useState<any>(null);
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        if (!loading && (!user || user.role !== 'admin')) {
            router.push('/login');
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (user && user.role === 'admin') {
            loadStats();
        }
    }, [user]);

    const loadStats = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE}/admin/stats`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            setStats(data);
        } catch (error) {
            console.error('Failed to load stats:', error);
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setSelectedFile(e.target.files[0]);
            setPreview(null);
        }
    };

    const handlePreview = async () => {
        if (!selectedFile) return;

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', selectedFile);
            formData.append('dataType', dataType);

            const token = localStorage.getItem('token');
            const res = await fetch(`${API_BASE}/admin/preview`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
                body: formData
            });

            const data = await res.json();
            if (res.ok) {
                setPreview(data);
            } else {
                alert('Preview failed: ' + data.error);
            }
        } catch (error) {
            console.error('Preview error:', error);
            alert('Failed to preview file');
        } finally {
            setUploading(false);
        }
    };

    const handleImport = async () => {
        if (!selectedFile) return;

        if (importMode === 'replace' && !confirm('WARNING: This will delete all existing data. Are you sure?')) {
            return;
        }

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', selectedFile);
            formData.append('importMode', importMode);

            const token = localStorage.getItem('token');
            const endpoint = dataType === 'isc' ? 'import/isc' : 'import/network';

            const res = await fetch(`${API_BASE}/admin/${endpoint}`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
                body: formData
            });

            const data = await res.json();
            if (res.ok) {
                alert(`Success! Inserted: ${data.insertedCount}, Updated: ${data.skippedCount}`);
                setSelectedFile(null);
                setPreview(null);
                loadStats();
            } else {
                alert('Import failed: ' + (data.error || 'Unknown error'));
                if (data.validationErrors) {
                    console.error('Validation errors:', data.validationErrors);
                }
            }
        } catch (error) {
            console.error('Import error:', error);
            alert('Failed to import file');
        } finally {
            setUploading(false);
        }
    };

    const handleClearData = async (type: 'isc' | 'network') => {
        if (!confirm(`Are you sure you want to clear ALL ${type.toUpperCase()} data? This cannot be undone!`)) {
            return;
        }

        try {
            const token = localStorage.getItem('token');
            const endpoint = type === 'isc' ? 'clear/isc' : 'clear/network';

            const res = await fetch(`${API_BASE}/admin/${endpoint}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            });

            const data = await res.json();
            if (res.ok) {
                alert(`Cleared ${data.deletedCount} records`);
                loadStats();
            } else {
                alert('Failed to clear data');
            }
        } catch (error) {
            console.error('Clear error:', error);
            alert('Failed to clear data');
        }
    };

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
                <title>Data Import - Admin</title>
            </Head>

            <Layout user={user} onLogout={logout}>
                <div className="space-y-6">
                    <h1 className="text-3xl font-bold text-slate-800">Data Import & Management</h1>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="card">
                            <div className="p-6">
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-800">ISC Records</h3>
                                        <p className="text-3xl font-bold text-primary-600 mt-2">
                                            {stats?.isc_records?.toLocaleString() || 0}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => handleClearData('isc')}
                                        className="px-3 py-1 text-sm text-red-600 border border-red-300 rounded-lg hover:bg-red-50"
                                    >
                                        Clear All
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="card">
                            <div className="p-6">
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-800">Network Records</h3>
                                        <p className="text-3xl font-bold text-primary-600 mt-2">
                                            {stats?.network_records?.toLocaleString() || 0}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => handleClearData('network')}
                                        className="px-3 py-1 text-sm text-red-600 border border-red-300 rounded-lg hover:bg-red-50"
                                    >
                                        Clear All
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Import Section */}
                    <div className="card">
                        <div className="p-6">
                            <h2 className="text-xl font-bold text-slate-800 mb-4">Import Excel Data</h2>

                            <div className="space-y-4">
                                {/* Data Type Selection */}
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-2">
                                        Data Type
                                    </label>
                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => setDataType('isc')}
                                            className={`px-4 py-2 rounded-lg font-medium ${dataType === 'isc'
                                                    ? 'bg-primary-500 text-white'
                                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                                }`}
                                        >
                                            ISC Records
                                        </button>
                                        <button
                                            onClick={() => setDataType('network')}
                                            className={`px-4 py-2 rounded-lg font-medium ${dataType === 'network'
                                                    ? 'bg-primary-500 text-white'
                                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                                }`}
                                        >
                                            Network Data
                                        </button>
                                    </div>
                                </div>

                                {/* Import Mode Selection */}
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-2">
                                        Import Mode
                                    </label>
                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => setImportMode('append')}
                                            className={`px-4 py-2 rounded-lg font-medium ${importMode === 'append'
                                                    ? 'bg-green-500 text-white'
                                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                                }`}
                                        >
                                            Append / Update
                                        </button>
                                        <button
                                            onClick={() => setImportMode('replace')}
                                            className={`px-4 py-2 rounded-lg font-medium ${importMode === 'replace'
                                                    ? 'bg-red-500 text-white'
                                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                                }`}
                                        >
                                            Replace All (⚠️ Deletes existing)
                                        </button>
                                    </div>
                                    <p className="text-sm text-slate-500 mt-2">
                                        {importMode === 'append'
                                            ? 'New records will be added, existing records will be updated based on serial number'
                                            : 'All existing data will be deleted before importing new data'}
                                    </p>
                                </div>

                                {/* File Upload */}
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-2">
                                        Excel File
                                    </label>
                                    <input
                                        type="file"
                                        accept=".xlsx,.xls"
                                        onChange={handleFileSelect}
                                        className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                                    />
                                </div>

                                {/* Expected Format Info */}
                                <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                                    <p className="text-sm font-medium text-blue-800 mb-2">
                                        Expected Excel Columns:
                                    </p>
                                    {dataType === 'isc' ? (
                                        <ul className="text-sm text-blue-700 space-y-1">
                                            <li>• project_code, contract_no, location_code</li>
                                            <li>• item_code, item_description</li>
                                            <li>• serial_number, transaction_date</li>
                                        </ul>
                                    ) : (
                                        <ul className="text-sm text-blue-700 space-y-1">
                                            <li>• source_type (card/subcard/frame/ne/router)</li>
                                            <li>• ne_name, equipment_name</li>
                                            <li>• pn_bom_code, serial_number</li>
                                            <li>• vendor_pn, model, ne_type (optional)</li>
                                        </ul>
                                    )}
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-3">
                                    <button
                                        onClick={handlePreview}
                                        disabled={!selectedFile || uploading}
                                        className="px-6 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                                    >
                                        👁️ Preview
                                    </button>
                                    <button
                                        onClick={handleImport}
                                        disabled={!selectedFile || uploading}
                                        className="px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                                    >
                                        {uploading ? '⏳ Processing...' : '📤 Import'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Preview Section */}
                    {preview && (
                        <div className="card">
                            <div className="p-6">
                                <h2 className="text-xl font-bold text-slate-800 mb-4">
                                    Preview ({preview.rowCount} rows)
                                </h2>

                                {!preview.validation.valid && (
                                    <div className="bg-red-50 border border-red-200 p-4 rounded-lg mb-4">
                                        <p className="text-sm font-medium text-red-800 mb-2">
                                            ⚠️ Validation Errors:
                                        </p>
                                        <ul className="text-sm text-red-700 space-y-1">
                                            {preview.validation.errors.slice(0, 10).map((err: string, idx: number) => (
                                                <li key={idx}>• {err}</li>
                                            ))}
                                            {preview.validation.errors.length > 10 && (
                                                <li>... and {preview.validation.errors.length - 10} more errors</li>
                                            )}
                                        </ul>
                                    </div>
                                )}

                                {preview.validation.valid && (
                                    <div className="bg-green-50 border border-green-200 p-4 rounded-lg mb-4">
                                        <p className="text-sm font-medium text-green-800">
                                            ✓ Data validation passed - Ready to import
                                        </p>
                                    </div>
                                )}

                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b border-slate-200">
                                                {preview.columns.map((col: string) => (
                                                    <th key={col} className="text-left py-2 px-3 font-medium text-slate-600">
                                                        {col}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {preview.preview.map((row: any, idx: number) => (
                                                <tr key={idx} className="border-b border-slate-100">
                                                    {preview.columns.map((col: string) => (
                                                        <td key={col} className="py-2 px-3 text-slate-700">
                                                            {row[col] || '-'}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </Layout>
        </>
    );
}
