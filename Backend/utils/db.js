const { MongoClient, ObjectId } = require('mongodb');

process.env.MONGODB_URI = process.env.MONGODB_URI ||'mongodb://tfyhrdtgv5765:OPrP5yR5m5sKkIdgwn8gTNVEP6gUuT0o0iUlC240PuAGTXN7iKx5E1aaEtg1ZYpam0hU5ztVJMPxACDblGJ1ew==@tfyhrdtgv5765.mongo.cosmos.azure.com:10255/?ssl=true&replicaSet=globaldb&retrywrites=false&maxIdleTimeMS=120000&appName=@tfyhrdtgv5765@';

if (!process.env.MONGODB_URI) {
    // throw new Error('Please define the MONGODB_URI environment variable inside .env.local');
    process.env.MONGODB_URI = 'mongodb://localhost:27017';
}

// Connect to MongoDB
async function connectToDB() {
    const client = await MongoClient.connect(process.env.MONGODB_URI);
    const db = client.db('LibraryDB'); 
    db.client = client;
    return db;
}

module.exports = { connectToDB, ObjectId };