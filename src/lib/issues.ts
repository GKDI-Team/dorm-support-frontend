import {apiRequest, type Issue, type IssueDetails, type IssueStatus, type UserRole} from '../api';

export const nextStatus: Partial<Record<IssueStatus, IssueStatus>> = {
    NEW: 'IN_PROGRESS',
    IN_PROGRESS: 'CLOSED',
    CLOSED: 'IN_PROGRESS'
};

export function canProcess(role?: UserRole) {
    return role === 'REVIEWER' || role === 'ADMIN';
}

export async function fetchIssues(signal: AbortSignal) {
    const issues = new Map<string, Issue>();
    const limit = 100;
    for (let offset = 0; ; offset += limit) {
        const batch = await apiRequest<Issue[]>(`/api/v1/issues?limit=${limit}&offset=${offset}`, {signal});
        for (const issue of batch) issues.set(issue.id, issue);
        if (batch.length < limit) return [...issues.values()];
    }
}

export function changeStatus(id: string, status: IssueStatus) {
    return apiRequest<IssueDetails>(`/api/v1/issues/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({status})
    });
}
