interface MatchStatusBadgeProps {
    status: string;
}

export default function MatchStatusBadge({ status }: MatchStatusBadgeProps) {
    const badgeConfig: Record<string, { className: string; label: string }> = {
        MATCH: { className: 'badge-success', label: '✓ Match' },
        'AUTO-SWAP': { className: 'badge-warning', label: '⚠ Auto-Swap' },
        ISC_ONLY: { className: 'badge-danger', label: '✗ ISC Only' },
        NETWORK_ONLY: { className: 'badge-info', label: 'i Network Only' },
        NOT_FOUND: { className: 'badge-danger', label: '✗ Not Found' },
    };

    const config = badgeConfig[status] || { className: 'badge', label: status };

    return <span className={`badge ${config.className}`}>{config.label}</span>;
}
