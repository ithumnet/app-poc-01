import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useAuth } from '../hooks/useAuth';
import { updateUser } from '../services/users';
import { validateMarkdown, sanitizeMarkdown, RESUME_TEMPLATE, MARKDOWN_HELP } from '../utils/markdown';
import './ProfileEditor.css';

export function ProfileEditor() {
  const { user, refreshUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    about: user?.about || '',
    company: user?.company || '',
    resume: user?.resume || '',
    skills: user?.skills?.join(', ') || '',
    github: user?.links?.github || '',
    linkedin: user?.links?.linkedin || '',
    website: user?.links?.website || '',
  });

  if (!user) return null;

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Validate markdown in real-time for resume
    if (field === 'resume') {
      const validation = validateMarkdown(value);
      setErrors(validation.errors);
    }
  };

  const handleSave = async () => {
    // Validate and sanitize resume
    const sanitizedResume = sanitizeMarkdown(formData.resume);

    setIsSaving(true);
    try {
      await updateUser(user.id, {
        name: formData.name,
        about: formData.about,
        company: formData.company,
        resume: sanitizedResume,
        skills: formData.skills
          .split(',')
          .map((s) => s.trim())
          .filter((s) => s),
        links: {
          github: formData.github || undefined,
          linkedin: formData.linkedin || undefined,
          website: formData.website || undefined,
        },
      });
      await refreshUser();
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to save profile:', error);
      alert('Не удалось сохранить профиль');
    } finally {
      setIsSaving(false);
    }
  };

  const loadTemplate = () => {
    setFormData((prev) => ({ ...prev, resume: RESUME_TEMPLATE }));
  };

  if (!isEditing) {
    return (
      <div className="profile-editor">
        <button className="btn btn-secondary" onClick={() => setIsEditing(true)}>
          Редактировать профиль
        </button>
      </div>
    );
  }

  return (
    <div className="profile-editor editing">
      <h2>Редактирование профиля</h2>

      <div className="form-group">
        <label>Имя</label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => handleChange('name', e.target.value)}
          placeholder="Как вас называть"
        />
      </div>

      <div className="form-group">
        <label>Компания</label>
        <input
          type="text"
          value={formData.company}
          onChange={(e) => handleChange('company', e.target.value)}
          placeholder="Текущее место работы"
        />
      </div>

      <div className="form-group">
        <label>О себе</label>
        <textarea
          value={formData.about}
          onChange={(e) => handleChange('about', e.target.value)}
          placeholder="Краткое описание"
          rows={3}
        />
      </div>

      <div className="form-group">
        <label>Навыки</label>
        <input
          type="text"
          value={formData.skills}
          onChange={(e) => handleChange('skills', e.target.value)}
          placeholder="JavaScript, React, Node.js (через запятую)"
        />
      </div>

      <div className="form-group">
        <label>
          Резюме (Markdown)
          <button
            type="button"
            className="btn-link"
            onClick={loadTemplate}
          >
            Загрузить шаблон
          </button>
        </label>

        <div className="resume-editor">
          <div className="resume-tabs">
            <button
              className={!showPreview ? 'active' : ''}
              onClick={() => setShowPreview(false)}
            >
              Редактор
            </button>
            <button
              className={showPreview ? 'active' : ''}
              onClick={() => setShowPreview(true)}
            >
              Предпросмотр
            </button>
          </div>

          {!showPreview ? (
            <>
              <textarea
                value={formData.resume}
                onChange={(e) => handleChange('resume', e.target.value)}
                placeholder="Ваше резюме в формате Markdown"
                rows={15}
              />
              {errors.length > 0 && (
                <div className="validation-errors">
                  {errors.map((error, i) => (
                    <p key={i}>{error}</p>
                  ))}
                </div>
              )}
              <details className="markdown-help">
                <summary>Справка по Markdown</summary>
                <pre>{MARKDOWN_HELP}</pre>
              </details>
            </>
          ) : (
            <div className="resume-preview">
              <ReactMarkdown
                allowedElements={[
                  'h1', 'h2', 'h3', 'p', 'strong', 'em',
                  'ul', 'ol', 'li', 'a', 'code',
                ]}
              >
                {formData.resume}
              </ReactMarkdown>
            </div>
          )}
        </div>
      </div>

      <div className="form-group">
        <label>Ссылки</label>
        <input
          type="url"
          value={formData.github}
          onChange={(e) => handleChange('github', e.target.value)}
          placeholder="GitHub URL"
        />
        <input
          type="url"
          value={formData.linkedin}
          onChange={(e) => handleChange('linkedin', e.target.value)}
          placeholder="LinkedIn URL"
        />
        <input
          type="url"
          value={formData.website}
          onChange={(e) => handleChange('website', e.target.value)}
          placeholder="Личный сайт"
        />
      </div>

      <div className="form-actions">
        <button
          className="btn btn-primary"
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? 'Сохранение...' : 'Сохранить'}
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => setIsEditing(false)}
          disabled={isSaving}
        >
          Отмена
        </button>
      </div>
    </div>
  );
}
