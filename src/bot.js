const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { getAIResponse } = require('./claude');
const { getConversation, upsertConversation, resetConversation } = require('./database');

const TYPING_DELAY_MS = 1500;

function createClient() {
  return new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    },
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function handleMessage(client, message) {
  if (message.fromMe) return;
  if (message.isGroupMsg) return;

  const phone = message.from;
  const body = message.body.trim();

  if (!body) return;

  let contact;
  try {
    contact = await message.getContact();
  } catch {
    contact = { pushname: '' };
  }
  const contactName = contact.pushname || '';

  const conversation = getConversation(phone) || { messages: [], stage: 'greeting' };
  const history = conversation.messages;

  if (body.toLowerCase() === 'reset' || body.toLowerCase() === 'reiniciar') {
    resetConversation(phone);
    await client.sendMessage(phone, '🔄 Conversación reiniciada. ¡Hola de nuevo! ¿En qué te puedo ayudar?');
    return;
  }

  await client.sendPresenceAvailable();

  let aiResponse;
  try {
    aiResponse = await getAIResponse(phone, contactName, history, body);
  } catch (err) {
    console.error(`[ERROR] Claude API: ${err.message}`);
    await client.sendMessage(phone, 'Lo siento, tuve un problema técnico. Por favor intenta de nuevo en un momento.');
    return;
  }

  const updatedMessages = [
    ...history,
    { role: 'user', content: body },
    { role: 'assistant', content: aiResponse },
  ];

  upsertConversation(phone, contactName, updatedMessages, 'active');

  await sleep(TYPING_DELAY_MS);
  await client.sendMessage(phone, aiResponse);

  const ownerPhone = process.env.OWNER_PHONE;
  if (ownerPhone && aiResponse.toLowerCase().includes('dirección de envío')) {
    const notif = `🔔 Posible venta con ${contactName || phone}\nÚltimo mensaje: "${body}"`;
    await client.sendMessage(`${ownerPhone}@c.us`, notif).catch(() => {});
  }
}

function startBot() {
  const client = createClient();

  client.on('qr', qr => {
    console.log('\n📱 Escanea este QR con tu WhatsApp:\n');
    qrcode.generate(qr, { small: true });
  });

  client.on('authenticated', () => {
    console.log('✅ Autenticado correctamente.');
  });

  client.on('ready', () => {
    const name = process.env.BUSINESS_NAME || 'el bot';
    console.log(`\n🚀 ${name} está listo y escuchando mensajes.\n`);
  });

  client.on('auth_failure', msg => {
    console.error('❌ Error de autenticación:', msg);
    process.exit(1);
  });

  client.on('disconnected', reason => {
    console.warn('⚠️  Desconectado:', reason);
    process.exit(1);
  });

  client.on('message', message => {
    handleMessage(client, message).catch(err =>
      console.error('[ERROR] handleMessage:', err)
    );
  });

  client.initialize();
}

module.exports = { startBot };
