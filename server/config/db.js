const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      dbName: 'dbSpaziali',
    });
    console.log(`MongoDB connesso: ${conn.connection.host}`);
  } catch (err) {
    console.error('Errore connessione MongoDB:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
