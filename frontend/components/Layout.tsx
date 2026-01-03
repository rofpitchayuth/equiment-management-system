import { ReactNode } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';

interface LayoutProps {
    children: ReactNode;
    user?: any;
    onLogout?: () => void;
}

export default function Layout({ children, user, onLogout }: LayoutProps) {
    const router = useRouter();

    return (
        <div className="min-h-screen flex flex-col">
            {/* Header */}
            {user && (
                <header className="bg-white shadow-md border-b border-slate-200">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex justify-between items-center h-16">
                            <div className="flex items-center space-x-8">
                                <Link href="/" className="flex items-center space-x-3">
                                    <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center shadow-lg">
                                        <span className="text-white font-bold text-xl">EMS</span>
                                    </div>
                                    <span className="text-xl font-bold text-slate-800">Equipment Management</span>
                                </Link>

                                <nav className="hidden md:flex space-x-1">
                                    <Link
                                        href="/"
                                        className={`px-4 py-2 rounded-lg transition-all ${router.pathname === '/'
                                            ? 'bg-primary-100 text-primary-700 font-medium'
                                            : 'text-slate-600 hover:bg-slate-100'
                                            }`}
                                    >
                                        Dashboard
                                    </Link>
                                    <Link
                                        href="/sites"
                                        className={`px-4 py-2 rounded-lg transition-all ${router.pathname.startsWith('/sites')
                                            ? 'bg-primary-100 text-primary-700 font-medium'
                                            : 'text-slate-600 hover:bg-slate-100'
                                            }`}
                                    >
                                        Sites
                                    </Link>

                                    {/* Field User Menu */}
                                    {user.role === 'field_user' && (
                                        <Link
                                            href="/my-adjustments"
                                            className={`px-4 py-2 rounded-lg transition-all ${router.pathname === '/my-adjustments'
                                                ? 'bg-primary-100 text-primary-700 font-medium'
                                                : 'text-slate-600 hover:bg-slate-100'
                                                }`}
                                        >
                                            My Adjustments
                                        </Link>
                                    )}

                                    {/* Admin Menu */}
                                    {user.role === 'admin' && (
                                        <>
                                            <Link
                                                href="/admin/field-requests"
                                                className={`px-4 py-2 rounded-lg transition-all ${router.pathname === '/admin/field-requests'
                                                    ? 'bg-primary-100 text-primary-700 font-medium'
                                                    : 'text-slate-600 hover:bg-slate-100'
                                                    }`}
                                            >
                                                Field Requests
                                            </Link>
                                            <Link
                                                href="/admin/data-import"
                                                className={`px-4 py-2 rounded-lg transition-all ${router.pathname === '/admin/data-import'
                                                    ? 'bg-primary-100 text-primary-700 font-medium'
                                                    : 'text-slate-600 hover:bg-slate-100'
                                                    }`}
                                            >
                                                Data Import
                                            </Link>
                                            <Link
                                                href="/admin/borrowing"
                                                className={`px-4 py-2 rounded-lg transition-all ${router.pathname === '/admin/borrowing'
                                                    ? 'bg-primary-100 text-primary-700 font-medium'
                                                    : 'text-slate-600 hover:bg-slate-100'
                                                    }`}
                                            >
                                                Borrowing
                                            </Link>
                                            <Link
                                                href="/reports"
                                                className={`px-4 py-2 rounded-lg transition-all ${router.pathname.startsWith('/reports')
                                                    ? 'bg-primary-100 text-primary-700 font-medium'
                                                    : 'text-slate-600 hover:bg-slate-100'
                                                    }`}
                                            >
                                                Reports
                                            </Link>
                                        </>
                                    )}
                                </nav>
                            </div>

                            <div className="flex items-center space-x-4">
                                <div className="text-right">
                                    <div className="text-sm font-medium text-slate-800">{user.username}</div>
                                    <div className="text-xs text-slate-500 capitalize">{user.role.replace('_', ' ')}</div>
                                </div>
                                <button
                                    onClick={onLogout}
                                    className="px-4 py-2 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-all"
                                >
                                    Logout
                                </button>
                            </div>
                        </div>
                    </div>
                </header>
            )}

            {/* Main Content */}
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {children}
            </main>

            {/* Footer */}
            <footer className="bg-white border-t border-slate-200 mt-auto">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <p className="text-center text-sm text-slate-500">
                        Equipment Management System © 2024
                    </p>
                </div>
            </footer>
        </div>
    );
}
