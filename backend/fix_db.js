const mongoose = require('mongoose');

async function updateDb() {
  try {
    await mongoose.connect('mongodb://localhost:27017/medical_bazzar');
    
    console.log('Connected to DB');
    const db = mongoose.connection.db;
    const usersCollection = db.collection('users');
    
    const users = await usersCollection.find({ email: /medicalbazzar\.com/i }).toArray();
    for (const user of users) {
      const newEmail = user.email.replace(/medicalbazzar\.com/i, 'curehivenepal.com');
      await usersCollection.updateOne({ _id: user._id }, { $set: { email: newEmail } });
    }
    
    console.log(`Updated ${users.length} users with medicalbazzar.com.`);
    
    const users2 = await usersCollection.find({ email: /CureHive Nepal\.com/i }).toArray();
    for (const user of users2) {
      const newEmail = user.email.replace(/CureHive Nepal\.com/i, 'curehivenepal.com');
      await usersCollection.updateOne({ _id: user._id }, { $set: { email: newEmail } });
    }
    
    console.log(`Updated ${users2.length} users with CureHive Nepal.com.`);
    
    await mongoose.disconnect();
    console.log('Done');
  } catch (error) {
    console.error(error);
  }
}

updateDb();
