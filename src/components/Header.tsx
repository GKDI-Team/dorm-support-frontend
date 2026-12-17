import {useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {useAuth} from '../auth/AuthContext';
import {roleLabels} from '../lib/labels';
import Dialog from './Dialog';

export default function Header() {
    const {user, signOut} = useAuth();
    const navigate = useNavigate();
    const [confirm, setConfirm] = useState(false);
    const [busy, setBusy] = useState(false);
    if (!user) return null;

    function stay() {
        if (!busy) setConfirm(false);
    }

    async function leave() {
        setBusy(true);
        await signOut();
        navigate('/login', {replace: true});
    }

    return <header className="app-header">
        <div className="navigation">
            <Link className="brand" to="/issues">DormSupport</Link>
            {user.role === 'ADMIN' && <Link to="/users">Пользователи</Link>}
        </div>
        <div className="account">
            <Link to="/profile" title="Мой профиль">
                <strong>{user.fullName}</strong><small>{roleLabels[user.role]}</small>
            </Link>
            <button className="sign-out" aria-label="Выйти из кабинета" title="Выйти из кабинета"
                    aria-haspopup="dialog" onClick={() => setConfirm(true)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                     strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 3 4 8l5 5M4 8h10a6 6 0 0 1 0 12H4"/>
                </svg>
            </button>
        </div>
        {confirm && <Dialog titleId="sign-out-title" onDismiss={stay}>
            <h2 id="sign-out-title">Выйти из кабинета и вернуться на страницу входа?</h2>
            <div className="dialog-actions">
                <button className="secondary" disabled={busy} onClick={stay}>Остаться</button>
                <button className="primary" disabled={busy} onClick={leave}>Выйти</button>
            </div>
        </Dialog>}
    </header>;
}
