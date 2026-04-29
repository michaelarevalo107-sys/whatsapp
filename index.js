require('dotenv').config();
const { startBot } = require('./src/bot');
const { addProduct, getAllActiveProducts } = require('./src/database');

function seedProducts() {
  const existing = getAllActiveProducts();
  if (existing.length > 0) return;

  const initial = [
    {
      name: 'AirPods Pro (2da generación)',
      description: 'Cancelación activa de ruido, modo transparencia adaptable, audio espacial personalizado.',
      price: 4999,
      stock: 10,
      specs: 'Chip H2, batería 6h (30h con estuche), resistencia IP54, USB-C',
    },
    {
      name: 'AirPods (3ra generación)',
      description: 'Audio espacial con seguimiento dinámico de cabeza, resistencia al agua y sudor.',
      price: 3499,
      stock: 8,
      specs: 'Chip H1, batería 6h (30h con estuche), resistencia IPX4, Lightning/USB-C',
    },
    {
      name: 'AirPods Max',
      description: 'Audífonos over-ear premium con cancelación de ruido de alta fidelidad y audio espacial.',
      price: 14999,
      stock: 3,
      specs: 'Chip H1 dual, batería 20h, cancelación activa de ruido, aluminio anodizado',
    },
    {
      name: 'Beats Studio Pro',
      description: 'Audífonos profesionales inalámbricos con cancelación de ruido y audio personalizable.',
      price: 5999,
      stock: 5,
      specs: 'Compatible Android/Apple, Bluetooth 5.3, batería 40h, USB-C, jack 3.5mm',
    },
  ];

  for (const p of initial) {
    addProduct(p);
  }
  console.log('📦 Catálogo inicial cargado (4 productos).');
}

if (!process.env.ANTHROPIC_API_KEY) {
  console.error('❌ ERROR: Falta ANTHROPIC_API_KEY en el archivo .env');
  process.exit(1);
}

seedProducts();
startBot();
