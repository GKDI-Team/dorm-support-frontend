import {useEffect, useMemo, useState} from 'react';
import {Outlet, useNavigate, useOutletContext} from 'react-router-dom';
import type {Issue, IssueStatus} from '../api';
import {useAuth} from '../auth/AuthContext';
import Dialog from '../components/Dialog';
import {pluralize, shortId} from '../lib/format';
import {canProcess, changeStatus, fetchIssues, nextStatus} from '../lib/issues';
import {statusLabels} from '../lib/labels';

const filters = {all: 'Все заявки', NEW: 'Новые', IN_PROGRESS: 'В работе', CLOSED: 'Закрытые'};
type Filter = keyof typeof filters;
const pageSizes = [5, 10, 20, 50];
const dateLabel = new Intl.DateTimeFormat('ru', {day: 'numeric', month: 'short', year: 'numeric'});

interface IssueActions {
    created: (issue: Issue) => void;
    updated: (issue: Issue) => void;
    dismiss: () => void;
}

export function useIssueActions() {
    return useOutletContext<IssueActions>();
}

function mergeIssues(list: Issue[], updates: Issue[]) {
    const byId = new Map(list.map(issue => [issue.id, issue]));
    for (const issue of updates) byId.set(issue.id, issue);
    return [...byId.values()];
}

export default function IssuesPage() {
    const {user} = useAuth();
    const staff = canProcess(user?.role);
    const navigate = useNavigate();
    const [issues, setIssues] = useState<Issue[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filter, setFilter] = useState<Filter>('all');
    const [ascending, setAscending] = useState(false);
    const [page, setPage] = useState(0);
    const [pageLimit, setPageLimit] = useState('5');
    const [selected, setSelected] = useState<string[]>([]);
    const [confirm, setConfirm] = useState(false);
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        const {signal} = controller;
        fetchIssues(signal).then(list => {
            // A direct link can be edited before the last list request finishes.
            setIssues(current => mergeIssues(list, current));
        }).catch(e => {
            if (!signal.aborted) setError(e.message || 'Не удалось загрузить заявки');
        }).finally(() => {
            if (!signal.aborted) setLoading(false);
        });
        return () => controller.abort();
    }, []);

    const filtered = useMemo(() => issues.filter(i => filter === 'all' || i.status === filter)
        .sort((a, b) => (ascending ? 1 : -1) *
            (Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id))),
    [issues, filter, ascending]);
    const pageSize = pageLimit === 'all' ? Math.max(1, filtered.length) : Number(pageLimit);
    const lastPage = Math.max(0, Math.ceil(filtered.length / pageSize) - 1);
    const currentPage = Math.min(page, lastPage);
    const first = currentPage * pageSize;
    const visible = filtered.slice(first, first + pageSize);
    const selection = visible.filter(i => selected.includes(i.id));
    const status = selection[0]?.status;
    const mixed = selection.some(i => i.status !== status);
    const target = status && !mixed ? nextStatus[status] : undefined;
    const direction = ascending ? 'ascending' : 'descending';

    function changePage(index: number) {
        setPage(index);
        setSelected([]);
        setFeedback('');
    }

    function toggle(id: string) {
        setSelected(ids => ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id]);
    }

    function merge(updated: Issue[]) {
        const changes = new Set(updated.map(i => i.id));
        setIssues(list => mergeIssues(list, updated));
        setSelected(ids => ids.filter(id => !changes.has(id)));
    }

    async function apply() {
        if (!target || busy) return;
        setBusy(true);
        const results = await Promise.allSettled(selection.map(i => changeStatus(i.id, target)));
        const successes: Issue[] = [];
        const failures: string[] = [];
        results.forEach((result, index) => {
            if (result.status === 'fulfilled') successes.push(result.value);
            else failures.push(`№${shortId(selection[index].id)} — ${result.reason?.message || 'ошибка запроса'}`);
        });
        merge(successes);
        setFeedback([
            successes.length && 'Обновлены заявки: ' + successes.map(i => '№' + shortId(i.id)).join(', '),
            failures.length && 'Не удалось обработать: ' + failures.join(', ')
        ].filter(Boolean).join('\n'));
        setBusy(false);
        setConfirm(false);
    }

    const actions: IssueActions = {
        dismiss: () => navigate('/issues', {replace: true}),
        created(issue) {
            merge([issue]);
            changePage(0);
            setFilter('NEW');
            setAscending(false);
            setFeedback('Заявка добавлена.');
            actions.dismiss();
        },
        updated(issue) {
            merge([issue]);
            setFeedback('');
        }
    };

    return <>
        <div className="heading">
            <h1>{staff ? 'Заявки жителей' : 'Мои заявки'}</h1>
            {user?.role === 'RESIDENT' &&
                <button className="primary" onClick={() => navigate('/issues/new')}>Новая заявка</button>}
        </div>
        <div className="summary" role="group" aria-label="Заявки по статусам">
            {(Object.keys(filters) as Filter[]).map(key =>
                <button className="stat" key={key} data-filter={key} aria-pressed={filter === key}
                        onClick={() => { setFilter(key); changePage(0); }}>
                    {filters[key]}
                    <strong>{loading || error ? '—' : issues.filter(i => key === 'all' || i.status === key).length}</strong>
                </button>)}
        </div>
        <section className="panel" aria-label="Список заявок">
            <div className="panel-head" data-status={mixed ? 'mixed' : status || ''}>
                {staff && <div className="staff-tools">
                    <p id="staff-hint">Для массовой обработки отметьте заявки одного статуса.</p>
                    <div className="batch">
                        <strong role="status">Выбрано: {selection.length}</strong>
                        <button className="primary" data-target-status={target} disabled={!target}
                                aria-describedby={mixed ? 'batch-hint' : undefined} onClick={() => setConfirm(true)}>
                            {!target ? 'Изменить статус' : target === 'CLOSED' ? 'Закрыть заявки'
                                : status === 'CLOSED' ? 'Вернуть в работу' : 'Взять в работу'}
                        </button>
                        <button className="text-button" onClick={() => {
                            document.querySelector<HTMLInputElement>('.check input:checked')?.focus({preventScroll: true});
                            setSelected([]);
                        }}>Снять выбор</button>
                        <p id="batch-hint">Выберите заявки одного статуса.</p>
                    </div>
                </div>}
                <button className="sort-button" data-direction={direction} title="Сортировка по дате создания"
                        onClick={() => { setAscending(!ascending); changePage(0); }}>
                    <span>{ascending ? 'Сначала старые' : 'Сначала новые'}</span>
                    <span className="sort-arrow" aria-hidden="true">↓</span>
                </button>
            </div>
            <table>
                <thead><tr>
                    {staff && <th className="check" aria-label="Выбор заявки"/>}
                    <th className="status-col">Статус</th>
                    <th className="issue-col">Заявка</th>
                    <th className="place">Место</th>
                    <th className="description-col">Описание</th>
                    <th className="date" aria-sort={direction}>Создана</th>
                </tr></thead>
                <tbody>{visible.map(issue =>
                    <tr key={issue.id} data-status={issue.status} onClick={event => {
                        if (event.target instanceof HTMLInputElement) return;
                        event.currentTarget.querySelector<HTMLButtonElement>('.issue-label')?.focus({preventScroll: true});
                        navigate('/issues/' + issue.id);
                    }}>
                        {staff && <td className="check">{nextStatus[issue.status] &&
                            <input type="checkbox" aria-label={`Выбрать заявку №${shortId(issue.id)}`}
                                   checked={selected.includes(issue.id)} onChange={() => toggle(issue.id)}/>}</td>}
                        <td className="status-col"><span className="pill">{statusLabels[issue.status]}</span></td>
                        <td>
                            <button className="issue-label">
                                {issue.title}
                            </button>
                            <small>{issue.categoryName}</small>
                        </td>
                        <td className="place">{issue.locationDetails}</td>
                        <td className="description-col">
                            <span className="description-preview">{issue.description}</span>
                        </td>
                        <td className="date"><time dateTime={issue.createdAt}>{dateLabel.format(new Date(issue.createdAt))}</time></td>
                    </tr>)}</tbody>
            </table>
            {error ? <p className="empty error" role="alert">{error}</p> :
                !visible.length && <p className="empty">{loading ? 'Загружаем заявки…' : 'Заявок с таким статусом пока нет.'}</p>}
            {filtered.length > 0 && <nav className="pagination" aria-label="Страницы заявок">
                <div className="page-summary">
                    <label>
                        На странице
                        <span className="page-limit">
                            <select value={pageLimit} onChange={event => {
                                setPageLimit(event.target.value);
                                changePage(0);
                            }}>
                                {pageSizes.map(size => <option key={size} value={size}>{size}</option>)}
                                <option value="all">Все заявки</option>
                            </select>
                            <span aria-hidden="true">
                                {pageLimit === 'all' ? 'Все заявки' : `${pageSize} ${pluralize(pageSize)}`}
                            </span>
                        </span>
                    </label>
                    <p role="status">
                        {pageLimit === 'all'
                            ? `${filtered.length} ${pluralize(filtered.length)}`
                            : `${first + 1}–${first + visible.length} из ${filtered.length}`}
                    </p>
                </div>
                {lastPage > 0 && <div>
                    <button className="secondary" disabled={!currentPage} onClick={() => changePage(currentPage - 1)}>Назад</button>
                    <p>{currentPage + 1} из {lastPage + 1}</p>
                    <button className="secondary" disabled={currentPage === lastPage} onClick={() => changePage(currentPage + 1)}>Дальше</button>
                </div>}
            </nav>}
            <div className="feedback" role="status">{feedback}</div>
        </section>
        {confirm && target && <Dialog titleId="confirm-title" onDismiss={() => !busy && setConfirm(false)}>
            <h2 id="confirm-title">Изменить статус заявок?</h2>
            <p>Выбрано заявок: {selection.length}. Новый статус: «{statusLabels[target]}».</p>
            <div className="dialog-actions">
                <button className="secondary" disabled={busy} onClick={() => setConfirm(false)}>Отмена</button>
                <button className="primary" data-target-status={target} disabled={busy} onClick={apply}>
                    {busy ? 'Сохраняем…' : 'Подтвердить'}
                </button>
            </div>
        </Dialog>}
        <Outlet context={actions}/>
    </>;
}
