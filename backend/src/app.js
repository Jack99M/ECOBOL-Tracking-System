const express = require('express');
const cors = require('cors');
const path = require('path');
const { initializeDatabase } = require('./models/schema');
const { seed } = require('./utils/seeder');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../../frontend')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/envios', require('./routes/envios'));
app.use('/api/sucursales', require('./routes/sucursales'));
app.use('/api/usuarios', require('./routes/usuarios'));
app.use('/api/dashboard', require('./routes/dashboard'));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/index.html'));
});

async function start() {
  await initializeDatabase();
  await seed();
  app.listen(PORT, () => console.log(`✅ ECOBOL corriendo en http://localhost:${PORT}`));
}

start().catch(console.error);
