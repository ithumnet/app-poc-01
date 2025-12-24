const { onRequest } = require('firebase-functions/v2/https');
const { setGlobalOptions } = require('firebase-functions/v2');
const { Telegraf, Markup } = require('telegraf');
const admin = require('firebase-admin');

// Set global options
setGlobalOptions({ region: 'europe-west1' });

// Lazy initialization
let db = null;

function getDb() {
  if (!db) {
    if (admin.apps.length === 0) {
      admin.initializeApp();
    }
    db = admin.firestore();
  }
  return db;
}

// Helper: Get user by Telegram ID
async function getUserByTelegramId(telegramId) {
  const snapshot = await getDb()
    .collection('users')
    .where('telegramId', '==', telegramId)
    .limit(1)
    .get();

  if (snapshot.empty) return null;
  return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
}

// Helper: Get invite by token
async function getInviteByToken(token) {
  const snapshot = await getDb()
    .collection('invites')
    .where('token', '==', token)
    .limit(1)
    .get();

  if (snapshot.empty) return null;
  return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
}

// Helper: Create new user from Telegram data (without access)
async function createUserFromTelegram(ctx) {
  const { id, username, first_name, last_name } = ctx.from;
  const name = [first_name, last_name].filter(Boolean).join(' ') || username || 'User';
  const now = new Date();

  const userData = {
    telegramId: id,
    telegramUsername: username || null,
    name: name,
    role: 'ic',
    invitesLeft: 0,
    hasAccess: false, // No access until invited or manually approved
    invitedBy: null,
    invitedUsers: [],
    resume: null,
    company: null,
    createdAt: now,
    updatedAt: now,
  };

  const docRef = await getDb().collection('users').add(userData);
  return { id: docRef.id, ...userData };
}

// Setup bot handlers
function setupBot(bot, miniAppUrl) {
  bot.start(async (ctx) => {
    const startPayload = ctx.startPayload;
    const telegramId = ctx.from.id;

    let user = await getUserByTelegramId(telegramId);

    // Create user record if not exists
    if (!user) {
      try {
        user = await createUserFromTelegram(ctx);
        console.log('Created new user:', user.id, user.name);
      } catch (error) {
        console.error('Error creating user:', error);
        return ctx.reply('Произошла ошибка. Попробуйте позже.');
      }
    }

    // If came with invite link, show invite info
    if (startPayload && startPayload.startsWith('inv_')) {
      const invite = await getInviteByToken(startPayload);

      if (invite && !invite.usedBy) {
        const expiresAt = invite.expiresAt.toDate ? invite.expiresAt.toDate() : new Date(invite.expiresAt);
        if (new Date() <= expiresAt) {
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
              [Markup.button.webApp('Принять приглашение', `${miniAppUrl}/join?token=${startPayload}`)],
            ])
          );
        }
      }
    }

    // User has access - show main menu
    if (user.hasAccess) {
      return ctx.reply(
        `Привет, ${user.name}! 👋\n\nВы участник iTHUM.`,
        Markup.inlineKeyboard([
          [Markup.button.webApp('Открыть iTHUM', miniAppUrl)],
          [Markup.button.callback('Пригласить друга', 'invite')],
        ])
      );
    }

    // No access - show invite-only message
    return ctx.reply(
      `Добро пожаловать в iTHUM! 🌐\n\n` +
      `iTHUM — закрытая профессиональная сеть IT-специалистов.\n\n` +
      `Вход только по приглашению. Попросите участника отправить вам инвайт.`,
      Markup.inlineKeyboard([
        [Markup.button.url('Узнать больше', 'https://github.com/ithumnet')],
      ])
    );
  });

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
        [Markup.button.webApp('Создать приглашение', miniAppUrl)],
      ])
    );
  });

  bot.command('profile', async (ctx) => {
    const telegramId = ctx.from.id;
    const user = await getUserByTelegramId(telegramId);

    if (!user) {
      return ctx.reply('Вы не зарегистрированы в iTHUM.');
    }

    const roleLabels = { ic: 'IC', manager: 'Manager', mom: 'MoM' };

    ctx.reply(
      `👤 Ваш профиль\n\n` +
      `Имя: ${user.name}\n` +
      `Роль: ${roleLabels[user.role]}\n` +
      `Приглашений: ${user.invitesLeft}\n` +
      `Пригласил: ${user.invitedUsers?.length || 0} чел.`,
      Markup.inlineKeyboard([
        [Markup.button.webApp('Редактировать профиль', miniAppUrl)],
        [Markup.button.webApp('Посмотреть резюме', `${miniAppUrl}/profile/${user.id}`)],
      ])
    );
  });

  bot.command('members', async (ctx) => {
    const telegramId = ctx.from.id;
    const user = await getUserByTelegramId(telegramId);

    if (!user) {
      return ctx.reply('Вы не зарегистрированы в iTHUM.');
    }

    ctx.reply(
      'Список участников сообщества:',
      Markup.inlineKeyboard([
        [Markup.button.webApp('Открыть список', `${miniAppUrl}/members`)],
      ])
    );
  });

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

  bot.catch((err, ctx) => {
    console.error('Bot error:', err);
    ctx.reply('Произошла ошибка. Попробуйте позже.');
  });
}

// Webhook handler
exports.botWebhook = onRequest(
  { maxInstances: 10 },
  async (req, res) => {
    const botToken = process.env.BOT_TOKEN;
    const miniAppUrl = process.env.MINI_APP_URL || 'https://ithum-app-poc-01-dev.web.app';

    if (!botToken) {
      console.error('BOT_TOKEN not set');
      res.status(500).send('Bot not configured');
      return;
    }

    const bot = new Telegraf(botToken);
    setupBot(bot, miniAppUrl);

    try {
      await bot.handleUpdate(req.body);
      res.status(200).send('OK');
    } catch (error) {
      console.error('Webhook error:', error);
      res.status(500).send('Error');
    }
  }
);

// Set webhook endpoint
exports.setWebhook = onRequest(async (req, res) => {
  const botToken = process.env.BOT_TOKEN;
  const projectId = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT;
  const region = 'europe-west1';

  if (!botToken) {
    res.status(500).json({ error: 'BOT_TOKEN not set' });
    return;
  }

  const bot = new Telegraf(botToken);
  const webhookUrl = `https://${region}-${projectId}.cloudfunctions.net/botWebhook`;

  try {
    await bot.telegram.setWebhook(webhookUrl);
    res.status(200).json({ success: true, webhookUrl });
  } catch (error) {
    console.error('Set webhook error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Health check
exports.health = onRequest((req, res) => {
  res.status(200).json({ status: 'ok', service: 'ithum-bot' });
});
