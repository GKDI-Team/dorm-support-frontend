import {useNavigate} from 'react-router-dom';
import {useAuth} from '../auth/AuthContext';
import Info from '../components/Info';
import SignOutButton from '../components/SignOutButton';
import {formatDate} from '../lib/format';
import {roleLabels} from '../lib/labels';

export default function OverviewPage() {
    const navigate = useNavigate();
    const {user} = useAuth();
    if (!user) return null;

    return <div className="narrow-view">
        <div className="heading"><h1>{user.fullName}</h1></div>
        <section className="panel form-card">
            <h2>Мой профиль</h2>
            <div className="profile-details">
                <Info label="Логин" value={user.login}/>
                <Info label="Роль" value={roleLabels[user.role]}/>
                <Info label="Блок" value={user.block || 'Не указан'}/>
                <Info label="Комната" value={user.roomNumber || 'Не указана'}/>
                <Info label="В системе с" value={formatDate(user.createdAt)}/>
            </div>
            <div className="profile-actions">
                <button type="button" className="secondary" onClick={() => navigate('/issues')}>
                    ← К заявкам
                </button>
                <SignOutButton/>
            </div>
        </section>
    </div>;
}
