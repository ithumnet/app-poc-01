// Markdown sanitizer with restrictions
// Allowed: h1-h3, bold, italic, lists (ul, ol), links, code inline

// Strip dangerous HTML
function stripHtml(text: string): string {
  return text.replace(/<[^>]*>/g, '');
}

// Validate markdown content
export function validateMarkdown(content: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Check for disallowed patterns
  const disallowed = [
    { pattern: /^#{4,} /gm, name: 'h4+ headers' },
    { pattern: /```[\s\S]*?```/g, name: 'code blocks' },
    { pattern: /^>/gm, name: 'blockquotes' },
    { pattern: /!\[[^\]]*\]\([^)]+\)/g, name: 'images' },
    { pattern: /^---+$/gm, name: 'horizontal rules' },
    { pattern: /\|.*\|/g, name: 'tables' },
  ];

  for (const { pattern, name } of disallowed) {
    if (pattern.test(content)) {
      errors.push(`${name} are not allowed`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// Sanitize markdown to allowed subset
export function sanitizeMarkdown(content: string): string {
  // First strip any HTML
  let sanitized = stripHtml(content);

  // Remove code blocks (keep inline code)
  sanitized = sanitized.replace(/```[\s\S]*?```/g, '');

  // Remove blockquotes
  sanitized = sanitized.replace(/^> .+$/gm, '');

  // Remove images
  sanitized = sanitized.replace(/!\[[^\]]*\]\([^)]+\)/g, '');

  // Remove horizontal rules
  sanitized = sanitized.replace(/^---+$/gm, '');

  // Convert h4+ to h3
  sanitized = sanitized.replace(/^#{4,} (.+)$/gm, '### $1');

  // Remove tables
  sanitized = sanitized.replace(/\|.*\|/g, '');

  // Clean up multiple empty lines
  sanitized = sanitized.replace(/\n{3,}/g, '\n\n');

  return sanitized.trim();
}

// Resume template
export const RESUME_TEMPLATE = `# Имя Фамилия

## О себе
Краткое описание вашего опыта и специализации.

## Опыт работы

### Компания 1 (2022 - настоящее время)
- Роль: Senior Developer
- Достижения и обязанности

### Компания 2 (2019 - 2022)
- Роль: Middle Developer
- Достижения и обязанности

## Навыки
- JavaScript, TypeScript, React
- Node.js, Python
- PostgreSQL, MongoDB

## Образование
- Университет, специальность (год)

## Контакты
- [GitHub](https://github.com/username)
- [LinkedIn](https://linkedin.com/in/username)
`;

// Markdown help text
export const MARKDOWN_HELP = `
**Доступные элементы:**

# Заголовок 1
## Заголовок 2
### Заголовок 3

**Жирный текст**
*Курсив*

- Элемент списка
- Еще элемент

1. Нумерованный
2. Список

[Ссылка](https://example.com)

\`код\`
`;
