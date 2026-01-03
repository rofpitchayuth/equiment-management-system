interface StatCardProps {
    title: string;
    value: string | number;
    icon?: string;
    trend?: {
        value: string;
        positive: boolean;
    };
    color?: 'blue' | 'green' | 'yellow' | 'red';
}

export default function StatCard({ title, value, icon, trend, color = 'blue' }: StatCardProps) {
    const colorClasses = {
        blue: 'from-blue-500 to-blue-600',
        green: 'from-green-500 to-green-600',
        yellow: 'from-yellow-500 to-yellow-600',
        red: 'from-red-500 to-red-600',
    };

    return (
        <div className="card hover:shadow-xl transition-all duration-300">
            <div className="p-6">
                <div className="flex items-center justify-between">
                    <div className="flex-1">
                        <p className="text-sm font-medium text-slate-500 uppercase tracking-wide">{title}</p>
                        <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
                        {trend && (
                            <div className="mt-2 flex items-center text-sm">
                                <span className={trend.positive ? 'text-green-600' : 'text-red-600'}>
                                    {trend.positive ? '↑' : '↓'} {trend.value}
                                </span>
                                <span className="ml-2 text-slate-500">from last week</span>
                            </div>
                        )}
                    </div>
                    {icon && (
                        <div className={`w-14 h-14 bg-gradient-to-br ${colorClasses[color]} rounded-xl flex items-center justify-center shadow-lg`}>
                            <span className="text-2xl">{icon}</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
