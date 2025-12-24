import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getInviteByToken, isInviteValid } from '../services/invites';
import type { Invite, TelegramUser, UserRole } from '../types';
import './JoinPage.css';

const roleLabels: Record<UserRole, string> = {
  ic: 'Individual Contributor',
  manager: 'Manager',
  mom: 'Manager of Managers',
};

export function JoinPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { signUp, isAuthenticated, telegramUser } = useAuth();

  const [invite, setInvite] = useState<Invite | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const token = searchParams.get('token');

  useEffect(() => {
    const loadInvite = async () => {
      if (!token) {
        setError('Токен приглашения не найден');
        setIsLoading(false);
        return;
      }

      try {
        const valid = await isInviteValid(token);
        if (!valid) {
          setError('Приглашение недействительно или истекло');
          setIsLoading(false);
          return;
        }

        const inviteData = await getInviteByToken(token);
        if (inviteData) {
          setInvite(inviteData);
          // Pre-fill name from Telegram if available
          if (telegramUser) {
            const fullName = [telegramUser.first_name, telegramUser.last_name]
              .filter(Boolean)
              .join(' ');
            setName(fullName);
          }
        } else {
          setError('Приглашение не найдено');
        }
      } catch (err) {
        console.error('Failed to load invite:', err);
        setError('Не удалось загрузить приглашение');
      } finally {
        setIsLoading(false);
      }
    };

    loadInvite();
  }, [token, telegramUser]);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleJoin = async () => {
    if (!invite || !token || !name.trim()) {
      alert('Пожалуйста, введите ваше имя');
      return;
    }

    // Get Telegram user data
    const tg = (window as any).Telegram?.WebApp;
    const tgUser = tg?.initDataUnsafe?.user as TelegramUser | undefined;

    if (!tgUser) {
      alert('Пожалуйста, откройте эту страницу через Telegram');
      return;
    }

    setIsJoining(true);
    try {
      await signUp(tgUser, token, name.trim());
      navigate('/');
    } catch (err: any) {
      console.error('Failed to join:', err);
      alert(err.message || 'Не удалось присоединиться');
    } finally {
      setIsJoining(false);
    }
  };

  if (isLoading) {
    return (
      <div className="join-page">
        <div className="loading">Загрузка приглашения...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="join-page">
        <div className="join-error">
          <h1>Ошибка</h1>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!invite) {
    return null;
  }

  return (
    <div className="join-page">
      <div className="join-card">
        <div className="join-header">
          <h1>iTHUM</h1>
          <p className="tagline">Вас приглашают в сообщество</p>
        </div>

        <div className="invite-info">
          <p className="inviter">
            <strong>{invite.createdByName}</strong> приглашает вас
          </p>
          <div className="invite-role">
            Роль: <strong>{roleLabels[invite.role]}</strong>
          </div>
        </div>

        <div className="invite-recommendation">
          <h3>Рекомендация</h3>
          <blockquote>{invite.reason}</blockquote>
        </div>

        {invite.context && (
          <div className="invite-context">
            <h3>Контекст сотрудничества</h3>
            <p>{invite.context}</p>
          </div>
        )}

        <div className="join-form">
          <h3>Присоединиться</h3>

          {!telegramUser && (
            <div className="telegram-warning">
              <p>Откройте эту страницу через Telegram бота для регистрации</p>
            </div>
          )}

          {telegramUser && (
            <>
              <div className="form-group">
                <label>Ваше имя</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Как вас называть в сообществе"
                />
              </div>

              <button
                className="btn btn-primary btn-join"
                onClick={handleJoin}
                disabled={isJoining || !name.trim()}
              >
                {isJoining ? 'Регистрация...' : 'Принять приглашение'}
              </button>
            </>
          )}
        </div>

        <p className="join-note">
          Принимая приглашение, вы соглашаетесь с принципами сообщества:
          доверие, ответственность за рекомендации, отсутствие спама.
        </p>
      </div>
    </div>
  );
}
