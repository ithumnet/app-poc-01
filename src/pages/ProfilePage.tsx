import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getPublicProfile, getFullProfile } from '../services/users';
import { Profile } from '../components/Profile';
import type { PublicProfile, FullProfile } from '../types';
import './ProfilePage.css';

export function ProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const { isAuthenticated, user } = useAuth();
  const [profile, setProfile] = useState<PublicProfile | FullProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      if (!userId) {
        setError('ID пользователя не указан');
        setIsLoading(false);
        return;
      }

      try {
        // Load full profile for authenticated users, public for guests
        const loadedProfile = isAuthenticated
          ? await getFullProfile(userId)
          : await getPublicProfile(userId);

        if (!loadedProfile) {
          setError('Пользователь не найден');
        } else {
          setProfile(loadedProfile);
        }
      } catch (err) {
        console.error('Failed to load profile:', err);
        setError('Не удалось загрузить профиль');
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [userId, isAuthenticated]);

  const isOwnProfile = user?.id === userId;

  return (
    <div className="profile-page">
      <nav className="nav">
        <Link to="/" className="nav-logo">iTHUM</Link>
        <div className="nav-links">
          <Link to="/members">Участники</Link>
          {isAuthenticated && user && (
            <Link to={`/profile/${user.id}`}>Мой профиль</Link>
          )}
        </div>
      </nav>

      <main className="profile-content">
        {isLoading && (
          <div className="loading">Загрузка профиля...</div>
        )}

        {error && (
          <div className="error">
            <p>{error}</p>
            <Link to="/" className="btn btn-primary">На главную</Link>
          </div>
        )}

        {profile && (
          <>
            {isOwnProfile && (
              <div className="own-profile-badge">Это ваш профиль</div>
            )}
            <Profile
              profile={profile}
              isFullView={isAuthenticated}
            />
          </>
        )}
      </main>
    </div>
  );
}
