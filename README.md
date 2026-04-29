# WhatsApp Sales Bot

Bot de ventas para WhatsApp impulsado por Claude (Anthropic).

## Instalación

```bash
npm install
cp .env.example .env
# Edita .env con tu API Key de Anthropic y datos de tu negocio
```

## Uso

```bash
# Iniciar el bot
npm start
# → Escanea el QR con tu WhatsApp

# Gestionar productos
npm run products -- list              # Ver catálogo
npm run products -- add               # Agregar producto
npm run products -- edit 3            # Editar producto con ID 3
npm run products -- delete 3          # Desactivar producto
npm run products -- stock 3 15        # Actualizar stock del producto 3 a 15 unidades
```

## Comandos de cliente en WhatsApp

- `reset` o `reiniciar` → Borra el historial de conversación

## Estructura

```
├── index.js                  # Punto de entrada
├── src/
│   ├── bot.js                # Lógica de WhatsApp
│   ├── claude.js             # Integración con Claude API
│   └── database.js           # SQLite: productos y conversaciones
├── scripts/
│   └── manage-products.js    # CLI de gestión de productos
├── data/
│   └── store.db              # Base de datos (auto-generada)
└── .env                      # Variables de entorno (no subir a git)
```
