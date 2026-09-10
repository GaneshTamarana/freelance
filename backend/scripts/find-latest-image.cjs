const mongoose = require('mongoose');

const MONGODB_URI = "mongodb+srv://dilshajinfotechit_db_user:GdPcQEoTS5sx3Jh4@cluster0.tbmz9i2.mongodb.net/eduprova";

async function findLatestImage() {
  try {
    await mongoose.connect(MONGODB_URI);
    const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));
    const Message = mongoose.model('Message', new mongoose.Schema({}, { strict: false }));

    const user = await User.findOne({ 
      $or: [ { firstName: /Rahul/i, lastName: /Gamer/i }, { username: /RahulGamer/i } ]
    });

    if (!user) {
      console.log('USER_NOT_FOUND');
      process.exit(0);
    }

    const latestMessage = await Message.findOne({
      senderId: user._id,
      attachments: { $exists: true, $ne: [] }
    }).sort({ createdAt: -1 });

    if (!latestMessage) {
      console.log('MESSAGE_NOT_FOUND');
    } else {
      const att = latestMessage.attachments[0];
      const url = typeof att === 'string' ? att : (att.url || 'NO_URL');
      console.log('REAL_DATA_URL: ' + url);
      console.log('REAL_DATA_FILENAME: ' + (att.fileName || 'unknown.png'));
    }

    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
}

findLatestImage();
