import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {useAuth} from '../auth/AuthContext';
import Dialog from './Dialog';

export default function SignOutButton({iconOnly = false}: {iconOnly?: boolean}) {
    const {signOut} = useAuth();
    const navigate = useNavigate();
    const [confirm, setConfirm] = useState(false);
    const [busy, setBusy] = useState(false);

    function stay() {
        if (!busy) setConfirm(false);
    }

    async function leave() {
        setBusy(true);
        await signOut();
        navigate('/login', {replace: true});
    }

    return <>
        <button type="button" className={iconOnly ? 'sign-out' : 'secondary'}
                title={iconOnly ? 'Выйти из кабинета' : undefined}
                aria-label={iconOnly ? 'Выйти из кабинета' : undefined}
                aria-haspopup="dialog" onClick={() => setConfirm(true)}>
            {iconOnly ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                     strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 3 4 8l5 5M4 8h10a6 6 0 0 1 0 12H4"/>
                </svg>
            ) : 'Выйти из аккаунта'}
        </button>
        {confirm && <Dialog titleId="sign-out-title" onDismiss={stay}>
            <h2 id="sign-out-title">Выйти из кабинета и вернуться на страницу входа?</h2>
            <div className="dialog-actions">
                <button className="secondary" disabled={busy} onClick={stay}>Остаться</button>
                <button className="primary" disabled={busy} onClick={leave}>Выйти</button>
            </div>
        </Dialog>}
    </>;
}
