require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 5001;

// Connessione al database
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Rotte API
app.use('/api', apiRoutes);

// Rotta radice
app.get('/', (req, res) => {
  res.json({ message: 'Benvenuto in Fontanelle Milano API' });
});

app.listen(PORT, () => {
  console.log(`Server in ascolto sulla porta ${PORT}`);
});
