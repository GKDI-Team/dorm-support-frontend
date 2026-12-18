import {useState} from 'react';
import type {FormEvent} from 'react';
import {Navigate, useLocation} from 'react-router-dom';
import {useAuth} from '../auth/AuthContext';
import type {Notice} from '../components/NoticeBox';

export default function LoginPage() {
    const {user, signIn} = useAuth();
    const location = useLocation();
    const from = (location.state as { from?: string } | null)?.from || '/';

    const [show, setShow] = useState(false);
    const [login, setLogin] = useState('');
    const [password, setPassword] = useState('');
    const [notice, setNotice] = useState<Notice>();
    const [loading, setLoading] = useState(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setLoading(true);
        setNotice(undefined);
        try {
            await signIn(login, password);
        } catch (e) {
            setNotice({type: 'error', text: e instanceof Error ? e.message : 'Не удалось войти'});
        } finally {
            setLoading(false);
        }
    }

    // Уже авторизован — на странице входа делать нечего.
    if (user) return <Navigate to={from} replace/>;

    return <main className="login-page">
        <div className="login-layout">
            <header className="login-intro">
                <div className="brand"><span className="login-brand-mark" aria-hidden="true">D</span>DormSupport</div>
                <div>
                    <h1>Заявки по общежитию</h1>
                    <p>Сообщайте о бытовых проблемах и следите за статусом заявок в личном кабинете.</p>
                </div>
            </header>
            <section className="login-box" aria-labelledby="login-title">
                <h2 id="login-title">Вход в кабинет</h2>
                <form className="login-form" onSubmit={submit}>
                    <div>
                        <label htmlFor="login">Логин</label>
                        <input id="login" name="login" autoComplete="username" autoCapitalize="none" spellCheck={false}
                               value={login} onChange={e => setLogin(e.target.value)} required/>
                    </div>
                    <div>
                        <label htmlFor="password">Пароль</label>
                        <div className="password-field">
                            <input id="password" name="password" type={show ? 'text' : 'password'}
                                   autoComplete="current-password" value={password}
                                   onChange={e => setPassword(e.target.value)} required/>
                            <button type="button" className="secondary" aria-controls="password" onClick={() => setShow(!show)}>
                                {show ? 'Скрыть' : 'Показать'}
                            </button>
                        </div>
                    </div>
                    <p className="login-error" role="alert">{notice?.text}</p>
                    <button className="primary" disabled={loading}>{loading ? 'Входим…' : 'Войти'}</button>
                    <p className="login-help">Логин и первоначальный пароль выдаёт администратор общежития.</p>
                </form>
            </section>
        </div>
    </main>;
}
