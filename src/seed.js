'use strict';

const { openDb, seedIfEmpty } = require('./db');

const db = openDb();
const result = seedIfEmpty(db);
console.log(result.seeded
  ? `Seeded ${result.documents} fictional sample documents.`
  : `Registry already has ${result.documents} document(s); nothing seeded.`);
db.close();
