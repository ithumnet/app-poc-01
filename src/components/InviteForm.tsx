import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { createInvite } from '../services/invites';
import type { UserRole } from '../types';
import './InviteForm.css';

const roleLabels: Record<UserRole, string> = {
  ic: 'Individual Contributor',
  manager: 'Manager',
  mom: 'Manager of Managers',
};

// Which roles can invite which
const canInvite: Record<UserRole, UserRole[]> = {
  ic: ['ic'],
  manager: ['ic', 'manager'],
  mom: ['ic', 'manager', 'mom'],
};

export function InviteForm() {
  const { user, refreshUser } = useAuth();
  const [isCreating, setIsCreating] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const [formData, setFormData] = useState({
    role: 'ic' as UserRole,
    reason: '',
    context: '',
  });

  if (!user) return null;

  const availableRoles = canInvite[user.role];

  const handleCreate = async () => {
    if (!formData.reason.trim() || !formData.context.trim()) {
      alert('Пожалуйста, заполните все поля');
      return;
    }

    setIsSending(true);
    try {
      const invite = await createInvite(
        user.id,
        user.name,
        formData.role,
        formData.reason,
        formData.context
      );

      // Generate invite link for Telegram bot
      const botUsername = import.meta.env.VITE_TELEGRAM_BOT_USERNAME || 'ithumbot';
      const link = `https://t.me/${botUsername}?start=${invite.token}`;
      setInviteLink(link);

      await refreshUser();
    } catch (error) {
      console.error('Failed to create invite:', error);
      alert('Не удалось создать приглашение');
    } finally {
      setIsSending(false);
    }
  };

  const copyLink = async () => {
    if (inviteLink) {
      try {
        await navigator.clipboard.writeText(inviteLink);
        const tg = (window as any).Telegram?.WebApp;
        if (tg?.showAlert) {
          tg.showAlert('Ссылка скопирована!');
        } else {
          alert('Ссылка скопирована!');
        }
      } catch {
        alert('Не удалось скопировать');
      }
    }
  };

  const shareToTelegram = () => {
    if (!inviteLink) return;

    const tg = (window as any).Telegram?.WebApp;
    const text = `Приглашаю тебя в iTHUM — закрытое сообщество IT-профессионалов!`;
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(inviteLink)}&text=${encodeURIComponent(text)}`;

    // Use native Telegram API if available
    if (tg?.openTelegramLink) {
      tg.openTelegramLink(shareUrl);
    } else {
      window.open(shareUrl, '_blank');
    }
  };

  const resetForm = () => {
    setInviteLink(null);
    setFormData({ role: 'ic', reason: '', context: '' });
    setIsCreating(false);
  };

  if (user.invitesLeft <= 0) {
    return (
      <div className="invite-form">
        <div className="no-invites">
          <h3>Нет доступных приглашений</h3>
          <p>Вы использовали все свои приглашения. Новые можно получить за вклад в сообщество.</p>
        </div>
      </div>
    );
  }

  if (inviteLink) {
    return (
      <div className="invite-form">
        <div className="invite-success">
          <h3>Приглашение создано!</h3>
          <p>Отправьте эту ссылку человеку, которого хотите пригласить:</p>

          <div className="invite-link-box">
            <input type="text" value={inviteLink} readOnly />
            <button className="btn btn-secondary" onClick={copyLink}>
              Копировать
            </button>
          </div>

          <div className="invite-actions">
            <button className="btn btn-primary" onClick={shareToTelegram}>
              Отправить в Telegram
            </button>
            <button className="btn btn-secondary" onClick={resetForm}>
              Создать ещё
            </button>
          </div>

          <p className="invite-note">
            Ссылка действительна 7 дней. После использования она станет недействительной.
          </p>
        </div>
      </div>
    );
  }

  if (!isCreating) {
    return (
      <div className="invite-form">
        <div className="invite-status">
          <p>
            У вас <strong>{user.invitesLeft}</strong> приглашений
          </p>
          <button className="btn btn-primary" onClick={() => setIsCreating(true)}>
            Пригласить человека
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="invite-form creating">
      <h3>Создание приглашения</h3>

      <div className="form-group">
        <label>Роль приглашаемого</label>
        <select
          value={formData.role}
          onChange={(e) => setFormData((prev) => ({ ...prev, role: e.target.value as UserRole }))}
        >
          {availableRoles.map((role) => (
            <option key={role} value={role}>
              {roleLabels[role]}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label>Почему этот человек достоин быть здесь?</label>
        <textarea
          value={formData.reason}
          onChange={(e) => setFormData((prev) => ({ ...prev, reason: e.target.value }))}
          placeholder="Опишите профессиональные качества человека, его сильные стороны..."
          rows={4}
        />
        <p className="field-hint">
          Этот текст будет виден в профиле приглашённого как ваша рекомендация.
        </p>
      </div>

      <div className="form-group">
        <label>Контекст совместной работы</label>
        <textarea
          value={formData.context}
          onChange={(e) => setFormData((prev) => ({ ...prev, context: e.target.value }))}
          placeholder="Где работали вместе, над чем, как долго, в каких ролях..."
          rows={4}
        />
      </div>

      <div className="invite-warning">
        <p>
          <strong>Важно:</strong> Вы несёте репутационную ответственность за приглашённого.
          Если он нарушит правила сообщества — это повлияет и на вашу репутацию.
        </p>
      </div>

      <div className="form-actions">
        <button
          className="btn btn-primary"
          onClick={handleCreate}
          disabled={isSending}
        >
          {isSending ? 'Создание...' : 'Создать приглашение'}
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => setIsCreating(false)}
          disabled={isSending}
        >
          Отмена
        </button>
      </div>
    </div>
  );
}
