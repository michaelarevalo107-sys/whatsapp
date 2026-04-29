#!/usr/bin/env node
/**
 * CLI para gestionar el catálogo de productos.
 * Uso:
 *   npm run products -- list
 *   npm run products -- add
 *   npm run products -- edit <id>
 *   npm run products -- delete <id>
 *   npm run products -- stock <id> <cantidad>
 */

require('dotenv').config();
const readline = require('readline');
const db = require('../src/database');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise(resolve => rl.question(q, resolve));

function printTable(products) {
  if (products.length === 0) {
    console.log('  (sin productos)\n');
    return;
  }
  console.log('\n ID | Activo | Nombre                          | Precio       | Stock');
  console.log('----+--------+---------------------------------+--------------+-------');
  for (const p of products) {
    const active = p.active ? '  ✓  ' : '  ✗  ';
    console.log(
      ` ${String(p.id).padEnd(3)}| ${active}  | ${p.name.padEnd(31)} | $${String(p.price.toLocaleString('es-MX')).padEnd(11)} | ${p.stock}`
    );
  }
  console.log('');
}

async function cmdList() {
  const products = db.getAllProducts();
  printTable(products);
}

async function cmdAdd() {
  console.log('\n📦 Agregar producto nuevo\n');
  const name = await ask('Nombre del producto: ');
  const description = await ask('Descripción: ');
  const priceStr = await ask('Precio (ej: 1299.00): ');
  const stockStr = await ask('Stock disponible: ');
  const specs = await ask('Especificaciones técnicas (opcional): ');

  const price = parseFloat(priceStr);
  const stock = parseInt(stockStr, 10);

  if (!name || isNaN(price)) {
    console.log('❌ Nombre y precio son obligatorios.\n');
    return;
  }

  db.addProduct({ name, description, price, stock: isNaN(stock) ? 0 : stock, specs });
  console.log(`✅ Producto "${name}" agregado correctamente.\n`);
}

async function cmdEdit(id) {
  const product = db.getProductById(id);
  if (!product) {
    console.log(`❌ Producto con ID ${id} no encontrado.\n`);
    return;
  }

  console.log(`\n✏️  Editando: ${product.name} (deja en blanco para no cambiar)\n`);
  const name = (await ask(`Nombre [${product.name}]: `)) || product.name;
  const description = (await ask(`Descripción [${product.description}]: `)) || product.description;
  const priceStr = await ask(`Precio [${product.price}]: `);
  const stockStr = await ask(`Stock [${product.stock}]: `);
  const specs = (await ask(`Specs [${product.specs}]: `)) || product.specs;

  const price = priceStr ? parseFloat(priceStr) : product.price;
  const stock = stockStr ? parseInt(stockStr, 10) : product.stock;

  db.updateProduct(id, { name, description, price, stock, specs });
  console.log(`✅ Producto actualizado.\n`);
}

async function cmdDelete(id) {
  const product = db.getProductById(id);
  if (!product) {
    console.log(`❌ Producto con ID ${id} no encontrado.\n`);
    return;
  }
  const confirm = await ask(`¿Desactivar "${product.name}"? (s/N): `);
  if (confirm.toLowerCase() === 's') {
    db.deleteProduct(id);
    console.log('✅ Producto desactivado.\n');
  } else {
    console.log('Cancelado.\n');
  }
}

async function cmdStock(id, cantidad) {
  const product = db.getProductById(id);
  if (!product) {
    console.log(`❌ Producto con ID ${id} no encontrado.\n`);
    return;
  }
  const stock = parseInt(cantidad, 10);
  if (isNaN(stock)) {
    console.log('❌ Cantidad inválida.\n');
    return;
  }
  db.updateProduct(id, { stock });
  console.log(`✅ Stock de "${product.name}" actualizado a ${stock}.\n`);
}

async function main() {
  const [, , cmd, ...args] = process.argv;

  const commands = {
    list: cmdList,
    add: cmdAdd,
    edit: () => cmdEdit(parseInt(args[0], 10)),
    delete: () => cmdDelete(parseInt(args[0], 10)),
    stock: () => cmdStock(parseInt(args[0], 10), args[1]),
  };

  if (!cmd || !commands[cmd]) {
    console.log('\nUso: npm run products -- <comando>\n');
    console.log('  list              Ver todos los productos');
    console.log('  add               Agregar producto nuevo');
    console.log('  edit <id>         Editar producto');
    console.log('  delete <id>       Desactivar producto');
    console.log('  stock <id> <qty>  Actualizar stock\n');
    rl.close();
    return;
  }

  await commands[cmd]();
  rl.close();
}

main().catch(err => {
  console.error(err);
  rl.close();
  process.exit(1);
});
