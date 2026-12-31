// server/config/db.js
const mongoose = require("mongoose");

// The server passes retry so it stays up while the database is down; scripts exit instead.
const connectDB = async ({ retry = false } = {}) => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      // Mongoose 6 no longer needs these, but good to be aware if using older versions:
      // useNewUrlParser: true,
      // useUnifiedTopology: true,
      // useCreateIndex: true, // Not needed
      // useFindAndModify: false // Not needed
    });
    console.log(`DB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error connecting to DB: ${error.message}`);
    if (!retry) process.exit(1); // Exit process with failure
    setTimeout(() => connectDB({ retry }), 10000);
  }
};

module.exports = connectDB;
