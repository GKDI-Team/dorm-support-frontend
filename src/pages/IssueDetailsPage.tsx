import {useEffect, useRef, useState} from 'react';
import {useParams} from 'react-router-dom';
import {apiRequest, type IssueDetails} from '../api';
import {useAuth} from '../auth/AuthContext';
import Dialog from '../components/Dialog';
import {formatDate, shortId} from '../lib/format';
import {canProcess, changeStatus, nextStatus} from '../lib/issues';
import {statusLabels} from '../lib/labels';
import {useIssueActions} from './IssuesPage';

export default function IssueDetailsPage() {
    const {issueId = ''} = useParams();
    return <IssueCard key={issueId} id={issueId}/>;
}

function IssueCard({id}: {id: string}) {
    const {user} = useAuth();
    const {dismiss, updated} = useIssueActions();
    const [issue, setIssue] = useState<IssueDetails>();
    const closeButton = useRef<HTMLButtonElement>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const target = issue && canProcess(user?.role) ? nextStatus[issue.status] : undefined;

    useEffect(() => {
        const controller = new AbortController();
        const {signal} = controller;
        apiRequest<IssueDetails>(`/api/v1/issues/${encodeURIComponent(id)}`, {signal})
            .then(setIssue)
            .catch(e => { if (!signal.aborted) setError(e.message); });
        return () => controller.abort();
    }, [id]);

    async function apply() {
        if (!target || saving) return;
        setSaving(true);
        setError('');
        setMessage('');
        try {
            const result = await changeStatus(id, target);
            setIssue(result);
            updated(result);
            if (!nextStatus[result.status]) closeButton.current?.focus({preventScroll: true});
            setMessage('Статус обновлён.');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Не удалось изменить статус');
        } finally {
            setSaving(false);
        }
    }

    return <Dialog detail titleId="detail-title" onDismiss={dismiss}>
        <div className="detail-content">
            <header className="detail-header">
                <h2 id="detail-title">{issue?.title || (error ? 'Заявка недоступна' : 'Загружаем заявку…')}</h2>
                <small>Заявка №{shortId(id)}</small>
            </header>
            {issue && <div className="detail-body">
                <dl className="details-meta">
                    <div><dt>Статус</dt><dd><span className="pill" data-status={issue.status}>{statusLabels[issue.status]}</span></dd></div>
                    <div><dt>Создана</dt><dd>{formatDate(issue.createdAt)}</dd></div>
                    <div><dt>Категория</dt><dd>{issue.categoryName}</dd></div>
                    <div><dt>Место</dt><dd>{issue.locationDetails}</dd></div>
                    <div><dt>Блок</dt><dd>{issue.block || '—'}</dd></div>
                    <div><dt>Комната</dt><dd>{issue.roomNumber || '—'}</dd></div>
                </dl>
                <h3>Описание</h3>
                <p className="description">{issue.description}</p>
                <section className="history">
                    <h3>История статусов</h3>
                    {issue.statusHistory.map(entry => <div key={entry.id}>
                        <span className="pill" data-status={entry.toStatus}>
                            {entry.toStatus === 'NEW' ? 'Заявка создана' : statusLabels[entry.toStatus]}
                        </span>
                        <time dateTime={entry.changedAt}>{formatDate(entry.changedAt)}</time>
                    </div>)}
                </section>
            </div>}
        </div>
        <footer className="detail-footer">
            <p className={error ? 'detail-message error' : 'detail-message'} role="status">{error || message}</p>
            <div className="detail-actions">
                <button ref={closeButton} className="secondary" onClick={dismiss}>Закрыть</button>
                {target && <button className="primary" data-target-status={target} disabled={saving} onClick={apply}>
                    {saving ? 'Сохраняем…' : target === 'CLOSED'
                        ? 'Закрыть заявку'
                        : issue.status === 'CLOSED' ? 'Вернуть в работу' : 'Взять в работу'}
                </button>}
            </div>
        </footer>
    </Dialog>;
}
