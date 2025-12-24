require('dotenv').config();
const express = require('express');
const { Telegraf, Markup } = require('telegraf');
const admin = require('firebase-admin');

// Initialize Firebase Admin
const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  : require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();
const bot = new Telegraf(process.env.BOT_TOKEN);

// Mini App URL
const MINI_APP_URL = process.env.MINI_APP_URL || 'https://your-app.web.app';

// Webhook URL (Cloud Run service URL)
const WEBHOOK_DOMAIN = process.env.WEBHOOK_DOMAIN;
const PORT = process.env.PORT || 8080;

// Helper: Get user by Telegram ID
async function getUserByTelegramId(telegramId) {
  const snapshot = await db
    .collection('users')
    .where('telegramId', '==', telegramId)
    .limit(1)
    .get();

  if (snapshot.empty) return null;
  return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
}

// Helper: Get invite by token
async function getInviteByToken(token) {
  const snapshot = await db
    .collection('invites')
    .where('token', '==', token)
    .limit(1)
    .get();

  if (snapshot.empty) return null;
  return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
}

// Start command - handle invite links
bot.start(async (ctx) => {
  const startPayload = ctx.startPayload;
  const telegramId = ctx.from.id;

  const existingUser = await getUserByTelegramId(telegramId);

  if (existingUser) {
    return ctx.reply(
      `Привет, ${existingUser.name}! 👋\n\nВы уже являетесь участником iTHUM.`,
      Markup.inlineKeyboard([
        [Markup.button.webApp('Открыть iTHUM', MINI_APP_URL)],
        [Markup.button.callback('Пригласить друга', 'invite')],
      ])
    );
  }

  if (startPayload && startPayload.startsWith('inv_')) {
    const invite = await getInviteByToken(startPayload);

    if (!invite) {
      return ctx.reply('Приглашение не найдено или недействительно.');
    }

    if (invite.usedBy) {
      return ctx.reply('Это приглашение уже было использовано.');
    }

    const expiresAt = invite.expiresAt.toDate ? invite.expiresAt.toDate() : new Date(invite.expiresAt);
    if (new Date() > expiresAt) {
      return ctx.reply('Срок действия приглашения истёк.');
    }

    const roleLabels = {
      ic: 'Individual Contributor',
      manager: 'Manager',
      mom: 'Manager of Managers',
    };

    return ctx.reply(
      `🎉 Вас приглашают в iTHUM!\n\n` +
      `Пригласил: ${invite.createdByName}\n` +
      `Роль: ${roleLabels[invite.role]}\n\n` +
      `"${invite.reason}"\n\n` +
      `Нажмите кнопку ниже, чтобы принять приглашение:`,
      Markup.inlineKeyboard([
        [Markup.button.webApp('Принять приглашение', `${MINI_APP_URL}/join?token=${startPayload}`)],
      ])
    );
  }

  ctx.reply(
    `Добро пожаловать в iTHUM! 🌐\n\n` +
    `iTHUM — закрытая профессиональная сеть IT-специалистов, построенная на доверии.\n\n` +
    `Вход в сообщество только по приглашению. Попросите знакомого участника отправить вам приглашение.`,
    Markup.inlineKeyboard([
      [Markup.button.url('Узнать больше', 'https://github.com/ithumnet')],
    ])
  );
});

// Handle invite button
bot.action('invite', async (ctx) => {
  const telegramId = ctx.from.id;
  const user = await getUserByTelegramId(telegramId);

  if (!user) {
    return ctx.answerCbQuery('Вы не зарегистрированы в сообществе');
  }

  if (user.invitesLeft <= 0) {
    return ctx.editMessageText(
      'У вас нет доступных приглашений.\n\n' +
      'Новые приглашения можно получить за вклад в сообщество.'
    );
  }

  ctx.editMessageText(
    `У вас ${user.invitesLeft} приглашений.\n\n` +
    `Чтобы создать приглашение, откройте приложение:`,
    Markup.inlineKeyboard([
      [Markup.button.webApp('Создать приглашение', MINI_APP_URL)],
    ])
  );
});

// Profile command
bot.command('profile', async (ctx) => {
  const telegramId = ctx.from.id;
  const user = await getUserByTelegramId(telegramId);

  if (!user) {
    return ctx.reply('Вы не зарегистрированы в iTHUM.');
  }

  const roleLabels = {
    ic: 'IC',
    manager: 'Manager',
    mom: 'MoM',
  };

  ctx.reply(
    `👤 Ваш профиль\n\n` +
    `Имя: ${user.name}\n` +
    `Роль: ${roleLabels[user.role]}\n` +
    `Приглашений: ${user.invitesLeft}\n` +
    `Пригласил: ${user.invitedUsers?.length || 0} чел.`,
    Markup.inlineKeyboard([
      [Markup.button.webApp('Редактировать профиль', MINI_APP_URL)],
      [Markup.button.webApp('Посмотреть резюме', `${MINI_APP_URL}/profile/${user.id}`)],
    ])
  );
});

// Members command
bot.command('members', async (ctx) => {
  const telegramId = ctx.from.id;
  const user = await getUserByTelegramId(telegramId);

  if (!user) {
    return ctx.reply('Вы не зарегистрированы в iTHUM.');
  }

  ctx.reply(
    'Список участников сообщества:',
    Markup.inlineKeyboard([
      [Markup.button.webApp('Открыть список', `${MINI_APP_URL}/members`)],
    ])
  );
});

// Help command
bot.help((ctx) => {
  ctx.reply(
    `iTHUM Bot - команды:\n\n` +
    `/start - Начать / Использовать приглашение\n` +
    `/profile - Ваш профиль\n` +
    `/members - Список участников\n` +
    `/help - Эта справка\n\n` +
    `Для полноценной работы используйте Mini App.`
  );
});

// Error handling
bot.catch((err, ctx) => {
  console.error('Bot error:', err);
  ctx.reply('Произошла ошибка. Попробуйте позже.');
});

// Express app for webhook
const app = express();
app.use(express.json());

// Health check endpoint (for Cloud Run)
app.get('/', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'ithum-bot' });
});

// Webhook endpoint
app.use(bot.webhookCallback('/webhook'));

// Start server
async function start() {
  if (WEBHOOK_DOMAIN) {
    // Production: webhook mode
    const webhookUrl = `${WEBHOOK_DOMAIN}/webhook`;
    await bot.telegram.setWebhook(webhookUrl);
    console.log(`Webhook set to ${webhookUrl}`);

    app.listen(PORT, () => {
      console.log(`Bot server listening on port ${PORT}`);
    });
  } else {
    // Development: polling mode
    console.log('Starting in polling mode (no WEBHOOK_DOMAIN set)');
    await bot.launch();
  }
}

start().catch((err) => {
  console.error('Failed to start bot:', err);
  process.exit(1);
});

// Graceful shutdown
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
