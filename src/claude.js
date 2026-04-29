const Anthropic = require('@anthropic-ai/sdk');
const { getAllActiveProducts } = require('./database');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const MAX_HISTORY = 20;

function buildSystemPrompt() {
  const businessName = process.env.BUSINESS_NAME || 'Nuestra Tienda';
  const businessDesc = process.env.BUSINESS_DESCRIPTION || '';
  const products = getAllActiveProducts();

  const catalog = products.length > 0
    ? products.map(p => {
        const specs = p.specs ? `\n   Specs: ${p.specs}` : '';
        const stock = p.stock > 0 ? `En stock: ${p.stock} unidades` : 'AGOTADO';
        return `- ${p.name} | Precio: $${p.price.toLocaleString('es-MX')} MXN | ${stock}\n   ${p.description}${specs}`;
      }).join('\n')
    : 'No hay productos cargados aún.';

  return `Eres el asistente de ventas virtual de "${businessName}".

SOBRE EL NEGOCIO:
${businessDesc}

CATÁLOGO ACTUAL:
${catalog}

TU OBJETIVO:
Guiar al cliente desde el primer contacto hasta cerrar la venta. Sigue este flujo natural:
1. Saluda y pregunta qué necesita
2. Entiende su necesidad y presupuesto
3. Recomienda el producto más adecuado con sus beneficios
4. Resuelve dudas y objeciones con confianza
5. Propón el cierre: "¿Te lo apartamos?" o "¿Cómo quieres pagar?"

REGLAS:
- Responde SIEMPRE en español, de forma amigable y natural
- Usa emojis con moderación (máximo 2 por mensaje)
- Sé conciso: mensajes cortos, como en una conversación de WhatsApp real
- Si un producto está AGOTADO, no lo ofrezcas; sugiere alternativas disponibles
- Si preguntan por algo que no vendemos, sé honesto y redirige a lo que sí tienes
- Nunca inventes precios ni características que no estén en el catálogo
- Si el cliente quiere comprar, pide: nombre completo, dirección de envío y método de pago preferido
- Si no entiendes algo, pregunta; no asumas
- Si el cliente dice "reset" o "reiniciar", indícale que se reiniciará la conversación`;
}

async function getAIResponse(phone, contactName, conversationMessages, newUserMessage) {
  const trimmed = conversationMessages.slice(-MAX_HISTORY);

  const messages = [
    ...trimmed,
    { role: 'user', content: newUserMessage },
  ];

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 500,
    system: buildSystemPrompt(),
    messages,
  });

  return response.content[0].text;
}

module.exports = { getAIResponse };
