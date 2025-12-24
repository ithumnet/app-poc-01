import { useAuth } from '../hooks/useAuth';
import { ProfileEditor } from '../components/ProfileEditor';
import { InviteForm } from '../components/InviteForm';
import './HomePage.css';

export function HomePage() {
  const { user, isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <div className="home-page">
        <div className="loading">Загрузка...</div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="home-page">
        <div className="welcome">
          <h1>iTHUM</h1>
          <p className="tagline">The Human Layer of IT</p>
          <p className="description">
            Закрытая профессиональная сеть IT-специалистов,
            построенная на доверии и личной ответственности.
          </p>
          <div className="features">
            <div className="feature">
              <h3>Вход по приглашению</h3>
              <p>Сюда нельзя просто зарегистрироваться. Нужно, чтобы кто-то за тебя поручился.</p>
            </div>
            <div className="feature">
              <h3>Ответственность за рекомендацию</h3>
              <p>Приглашая человека, ты несёшь репутационную ответственность за него.</p>
            </div>
            <div className="feature">
              <h3>Цепочка доверия</h3>
              <p>Можно проследить, как любой участник попал в сообщество.</p>
            </div>
          </div>
          <p className="cta">
            Получили приглашение? Откройте ссылку через Telegram бота.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="home-page">
      <nav className="nav">
        <a href="/" className="nav-logo">iTHUM</a>
        <div className="nav-links">
          <a href="/members">Участники</a>
          <a href={`/profile/${user.id}`}>Мой профиль</a>
        </div>
      </nav>

      <div className="dashboard">
        <section className="dashboard-section">
          <h2>Добро пожаловать, {user.name}!</h2>
          <p className="user-stats">
            Роль: <strong>{user.role === 'ic' ? 'IC' : user.role === 'manager' ? 'Manager' : 'MoM'}</strong>
            {' | '}
            Приглашений: <strong>{user.invitesLeft}</strong>
            {' | '}
            Пригласил: <strong>{user.invitedUsers?.length || 0}</strong> человек
          </p>
        </section>

        <section className="dashboard-section">
          <InviteForm />
        </section>

        <section className="dashboard-section">
          <ProfileEditor />
        </section>
      </div>
    </div>
  );
}
