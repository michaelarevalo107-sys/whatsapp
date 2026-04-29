const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'store.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      stock INTEGER DEFAULT 0,
      specs TEXT,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT NOT NULL UNIQUE,
      contact_name TEXT,
      messages TEXT DEFAULT '[]',
      stage TEXT DEFAULT 'greeting',
      last_seen TEXT DEFAULT (datetime('now')),
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
}

// ---------- Products ----------

function getAllActiveProducts() {
  return getDb().prepare('SELECT * FROM products WHERE active = 1 ORDER BY name').all();
}

function getAllProducts() {
  return getDb().prepare('SELECT * FROM products ORDER BY active DESC, name').all();
}

function getProductById(id) {
  return getDb().prepare('SELECT * FROM products WHERE id = ?').get(id);
}

function addProduct({ name, description, price, stock, specs }) {
  const stmt = getDb().prepare(`
    INSERT INTO products (name, description, price, stock, specs)
    VALUES (@name, @description, @price, @stock, @specs)
  `);
  return stmt.run({ name, description: description || '', price, stock: stock || 0, specs: specs || '' });
}

function updateProduct(id, fields) {
  const allowed = ['name', 'description', 'price', 'stock', 'specs', 'active'];
  const sets = Object.keys(fields)
    .filter(k => allowed.includes(k))
    .map(k => `${k} = @${k}`)
    .join(', ');
  if (!sets) return;
  getDb().prepare(`UPDATE products SET ${sets}, updated_at = datetime('now') WHERE id = @id`)
    .run({ ...fields, id });
}

function deleteProduct(id) {
  getDb().prepare("UPDATE products SET active = 0, updated_at = datetime('now') WHERE id = ?").run(id);
}

// ---------- Conversations ----------

function getConversation(phone) {
  const row = getDb().prepare('SELECT * FROM conversations WHERE phone = ?').get(phone);
  if (!row) return null;
  return { ...row, messages: JSON.parse(row.messages) };
}

function upsertConversation(phone, contactName, messages, stage) {
  const existing = getDb().prepare('SELECT id FROM conversations WHERE phone = ?').get(phone);
  if (existing) {
    getDb().prepare(`
      UPDATE conversations
      SET contact_name = ?, messages = ?, stage = ?, last_seen = datetime('now')
      WHERE phone = ?
    `).run(contactName, JSON.stringify(messages), stage, phone);
  } else {
    getDb().prepare(`
      INSERT INTO conversations (phone, contact_name, messages, stage)
      VALUES (?, ?, ?, ?)
    `).run(phone, contactName, JSON.stringify(messages), stage);
  }
}

function resetConversation(phone) {
  getDb().prepare(`
    UPDATE conversations SET messages = '[]', stage = 'greeting', last_seen = datetime('now')
    WHERE phone = ?
  `).run(phone);
}

module.exports = {
  getAllActiveProducts,
  getAllProducts,
  getProductById,
  addProduct,
  updateProduct,
  deleteProduct,
  getConversation,
  upsertConversation,
  resetConversation,
};
