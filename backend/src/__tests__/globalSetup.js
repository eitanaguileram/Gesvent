// Carga variables de entorno de prueba antes de cualquier test
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env.test') });

module.exports = async () => {
  process.env.NODE_ENV = 'test';
};
