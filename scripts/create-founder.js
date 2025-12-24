#!/usr/bin/env node
/**
 * Create founder (first user) in Firestore
 *
 * Usage:
 *   node scripts/create-founder.js <telegramId> <name> [telegramUsername]
 *
 * Example:
 *   node scripts/create-founder.js 123456789 "Leonid" "leonid_username"
 */

const admin = require('firebase-admin');

// Initialize with service account
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function createFounder(telegramId, name, telegramUsername) {
  const now = new Date();

  const founderData = {
    telegramId: parseInt(telegramId),
    telegramUsername: telegramUsername || null,
    name: name,
    role: 'mom', // Manager of Managers - highest role
    invitesLeft: 10, // Founder gets more invites
    invitedBy: null, // No one invited the founder
    invitedUsers: [],
    resume: `# ${name}\n\nFounder of iTHUM community.`,
    company: null,
    createdAt: now,
    updatedAt: now,
    isFounder: true
  };

  try {
    const docRef = await db.collection('users').add(founderData);
    console.log('Founder created successfully!');
    console.log('Document ID:', docRef.id);
    console.log('Data:', JSON.stringify(founderData, null, 2));
    process.exit(0);
  } catch (error) {
    console.error('Error creating founder:', error);
    process.exit(1);
  }
}

// Parse arguments
const args = process.argv.slice(2);

if (args.length < 2) {
  console.log('Usage: node scripts/create-founder.js <telegramId> <name> [telegramUsername]');
  console.log('');
  console.log('To get your Telegram ID, message @userinfobot in Telegram');
  process.exit(1);
}

const [telegramId, name, telegramUsername] = args;

createFounder(telegramId, name, telegramUsername);
