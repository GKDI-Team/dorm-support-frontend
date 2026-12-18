import {Link, useMatch} from 'react-router-dom';
import {useAuth} from '../auth/AuthContext';
import {roleLabels} from '../lib/labels';
import SignOutButton from './SignOutButton';

export default function Header() {
    const {user} = useAuth();
    const inProfile = useMatch('/profile');
    if (!user) return null;

    return <header className="app-header">
        <div className="navigation">
            <Link className="brand" to="/issues">DormSupport</Link>
            {user.role === 'ADMIN' && <Link to="/users">+ Добавить пользователя</Link>}
        </div>
        <div className="account">
            <Link to={inProfile ? '/issues' : '/profile'} title={inProfile ? 'К заявкам' : 'Мой профиль'}>
                <strong>{user.fullName}</strong><small>{roleLabels[user.role]}</small>
            </Link>
            <SignOutButton iconOnly/>
        </div>
    </header>;
}
