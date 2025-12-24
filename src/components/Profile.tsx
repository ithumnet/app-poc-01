import ReactMarkdown from 'react-markdown';
import { useAuth } from '../hooks/useAuth';
import type { PublicProfile, FullProfile, UserRole } from '../types';
import './Profile.css';

interface ProfileProps {
  profile: PublicProfile | FullProfile;
  isFullView?: boolean;
}

const roleLabels: Record<UserRole, string> = {
  ic: 'Individual Contributor',
  manager: 'Manager',
  mom: 'Manager of Managers',
};

function isFullProfile(profile: PublicProfile | FullProfile): profile is FullProfile {
  return 'name' in profile;
}

export function Profile({ profile, isFullView = false }: ProfileProps) {
  const { isAuthenticated } = useAuth();
  const showFullInfo = isAuthenticated && isFullView && isFullProfile(profile);

  return (
    <div className="profile">
      <div className="profile-header">
        {showFullInfo ? (
          <>
            <h1 className="profile-name">{profile.name}</h1>
            {profile.company && (
              <p className="profile-company">{profile.company}</p>
            )}
          </>
        ) : (
          <h1 className="profile-name profile-name-hidden">
            Участник сообщества
          </h1>
        )}
        <span className="profile-role">{roleLabels[profile.role]}</span>
      </div>

      {profile.about && (
        <div className="profile-section">
          <h2>О себе</h2>
          <p>{profile.about}</p>
        </div>
      )}

      {profile.skills && profile.skills.length > 0 && (
        <div className="profile-section">
          <h2>Навыки</h2>
          <div className="profile-skills">
            {profile.skills.map((skill, index) => (
              <span key={index} className="skill-tag">
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {profile.resume && (
        <div className="profile-section profile-resume">
          <h2>Резюме</h2>
          <div className="resume-content">
            <ReactMarkdown
              allowedElements={[
                'h1', 'h2', 'h3', 'p', 'strong', 'em',
                'ul', 'ol', 'li', 'a', 'code',
              ]}
            >
              {profile.resume}
            </ReactMarkdown>
          </div>
        </div>
      )}

      {profile.links && Object.keys(profile.links).length > 0 && (
        <div className="profile-section">
          <h2>Ссылки</h2>
          <div className="profile-links">
            {profile.links.github && (
              <a href={profile.links.github} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            )}
            {profile.links.linkedin && (
              <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer">
                LinkedIn
              </a>
            )}
            {profile.links.website && (
              <a href={profile.links.website} target="_blank" rel="noopener noreferrer">
                Сайт
              </a>
            )}
          </div>
        </div>
      )}

      {profile.inviteReason && (
        <div className="profile-section profile-recommendation">
          <h2>Рекомендация</h2>
          <blockquote>{profile.inviteReason}</blockquote>
          {showFullInfo && profile.invitedBy && (
            <p className="recommendation-author">
              — {profile.invitedBy.name}
            </p>
          )}
        </div>
      )}

      {showFullInfo && profile.invitedUsers && profile.invitedUsers.length > 0 && (
        <div className="profile-section">
          <h2>Пригласил в сообщество</h2>
          <ul className="invited-list">
            {profile.invitedUsers.map((invited) => (
              <li key={invited.id}>
                <a href={`/profile/${invited.id}`}>
                  {invited.name}
                </a>
                <span className="invited-role">{roleLabels[invited.role]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Contact button - only for authenticated users */}
      {isAuthenticated && showFullInfo && profile.telegramUsername && (
        <div className="profile-contact">
          <a
            href={`https://t.me/${profile.telegramUsername}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            Написать в Telegram
          </a>
        </div>
      )}

      {!isAuthenticated && (
        <div className="profile-login-prompt">
          <p>Войдите через Telegram, чтобы увидеть контакты и имя участника</p>
        </div>
      )}
    </div>
  );
}
