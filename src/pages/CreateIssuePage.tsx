import {useEffect, useState} from 'react';
import type {FormEvent} from 'react';
import Dialog from '../components/Dialog';
import {useIssueActions} from './IssuesPage';
import {apiRequest} from '../api';
import type {Issue, IssueCategory} from '../api';
import NoticeBox from '../components/NoticeBox';
import type {Notice} from '../components/NoticeBox';

export default function CreateIssuePage() {
    const {created, dismiss} = useIssueActions();
    const [categories, setCategories] = useState<IssueCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState<Notice>();

    useEffect(() => {
        apiRequest<IssueCategory[]>('/api/v1/categories')
            .then(list => {
                const standard = list.filter(category => category.name !== 'Другое');
                const other = list.filter(category => category.name === 'Другое');
                setCategories([...standard, ...other]);
            })
            .catch(() => setNotice({type: 'error', text: 'Не удалось загрузить категории'}))
            .finally(() => setLoading(false));
    }, []);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setSaving(true);
        setNotice(undefined);
        try {
            const issue = await apiRequest<Issue>('/api/v1/issues', {
                method: 'POST',
                body: JSON.stringify({
                    title: String(form.get('title')).trim(),
                    description: String(form.get('description')).trim(),
                    categoryId: String(form.get('categoryId')),
                    locationDetails: String(form.get('locationDetails')).trim()
                })
            });
            created(issue);
        } catch (e) {
            setNotice({type: 'error', text: e instanceof Error ? e.message : 'Не удалось создать заявку'});
        } finally {
            setSaving(false);
        }
    }

    return <Dialog titleId="create-title" onDismiss={() => !saving && dismiss()}>
        <h2 id="create-title">Новая заявка</h2>
        <form id="create-form" onSubmit={submit}>
            <label>Что случилось?<input name="title" maxLength={150} required/></label>
            <label>Категория
                <select name="categoryId" defaultValue="" disabled={loading} required>
                    <option value="" disabled hidden>{loading ? 'Загружаем категории…' : 'Выберите категорию'}</option>
                    {categories.map(c => <option value={c.id} key={c.id}>{c.name}</option>)}
                </select>
            </label>
            <label>Место<input name="locationDetails" maxLength={250} required/></label>
            <label>Описание<textarea name="description" rows={3} required/></label>
            <NoticeBox notice={notice}/>
            <div className="dialog-actions">
                <button type="button" className="secondary" disabled={saving} onClick={dismiss}>Отмена</button>
                <button className="primary" disabled={saving || loading || !categories.length}>
                    {saving ? 'Отправляем…' : 'Отправить заявку'}
                </button>
            </div>
        </form>
    </Dialog>;
}
