import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getAllUsers } from '../services/users';
import type { User, UserRole } from '../types';
import './MembersPage.css';

const roleLabels: Record<UserRole, string> = {
  ic: 'IC',
  manager: 'Manager',
  mom: 'MoM',
};

export function MembersPage() {
  const { isAuthenticated, user } = useAuth();
  const [members, setMembers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadMembers = async () => {
      try {
        const users = await getAllUsers();
        // Sort by creation date (newest first)
        users.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        setMembers(users);
      } catch (error) {
        console.error('Failed to load members:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadMembers();
  }, []);

  return (
    <div className="members-page">
      <nav className="nav">
        <Link to="/" className="nav-logo">iTHUM</Link>
        <div className="nav-links">
          <Link to="/members" className="active">Участники</Link>
          {isAuthenticated && user && (
            <Link to={`/profile/${user.id}`}>Мой профиль</Link>
          )}
        </div>
      </nav>

      <main className="members-content">
        <h1>Участники сообщества</h1>
        <p className="members-count">
          {members.length} {members.length === 1 ? 'участник' : 'участников'}
        </p>

        {isLoading ? (
          <div className="loading">Загрузка...</div>
        ) : (
          <div className="members-list">
            {members.map((member) => (
              <Link
                key={member.id}
                to={`/profile/${member.id}`}
                className="member-card"
              >
                <div className="member-info">
                  {isAuthenticated ? (
                    <h3 className="member-name">{member.name}</h3>
                  ) : (
                    <h3 className="member-name member-name-hidden">
                      Участник сообщества
                    </h3>
                  )}
                  <span className="member-role">{roleLabels[member.role]}</span>
                </div>

                {member.about && (
                  <p className="member-about">{member.about}</p>
                )}

                {member.skills && member.skills.length > 0 && (
                  <div className="member-skills">
                    {member.skills.slice(0, 5).map((skill, i) => (
                      <span key={i} className="skill-tag">{skill}</span>
                    ))}
                    {member.skills.length > 5 && (
                      <span className="skill-more">
                        +{member.skills.length - 5}
                      </span>
                    )}
                  </div>
                )}

                {isAuthenticated && member.company && (
                  <p className="member-company">{member.company}</p>
                )}
              </Link>
            ))}
          </div>
        )}

        {!isAuthenticated && members.length > 0 && (
          <div className="login-prompt">
            <p>Войдите через Telegram, чтобы увидеть имена и контакты участников</p>
          </div>
        )}
      </main>
    </div>
  );
}
