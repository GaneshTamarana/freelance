const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://rahulsatvik_db_user:rahul@cluster0.xpdfbvk.mongodb.net/test';

async function test() {
    try {
        await mongoose.connect(MONGODB_URI);
        const db = mongoose.connection.db;
        const courses = await db.collection('courses').find({}).toArray();
        console.log(`Course 0 instructor: ${courses[0].instructor}`);

        const user = await db.collection('users').findOne({ _id: courses[0].instructor });
        console.log(`Instructor found: ${user ? `${user.firstName} ${user.lastName}` : 'NOT FOUND'}`);
        if (user) {
            console.log(`Instructor size: ${JSON.stringify(user).length} bytes`);
        }

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

test();
