import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';

// Emulate __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/eduprova';

const ALL_FREELANCERS = [
  { firstName: "Rohit", lastName: "Sharma",  role: "UI/UX Designer",          level: "top_rated", rating: 5.0, reviews: 245, deliveryDays: 2, price: 8500,  bio: "I will design modern and responsive website UI/UX in Figma for your business",   avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80", skills: ["ui/ux", "figma", "design", "ui design", "mobile ui"] },
  { firstName: "Anjali", lastName: "Mehta",  role: "Full Stack Developer",     level: "top_rated", rating: 5.0, reviews: 189, deliveryDays: 5, price: 15000, bio: "I will build scalable web applications using React, Node.js, MongoDB (MERN)",               avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80", skills: ["react", "mern", "full stack", "mongodb", "node.js", "javascript", "web development"] },
  { firstName: "Arjun", lastName: "Verma",  role: "Brand Identity Designer", level: "top_rated", rating: 4.9, reviews: 167, deliveryDays: 3, price: 6000,  bio: "I will create professional logo designs and modern brand identity systems",  avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80", skills: ["logo", "brand", "design", "illustrator", "photoshop"] },
  { firstName: "Priya", lastName: "Nair",   role: "Mobile UI/UX Designer",   level: "top_rated", rating: 4.9, reviews: 153, deliveryDays: 2, price: 3500,  bio: "I will design beautiful and intuitive mobile app UI/UX for iOS and Android",               avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80", skills: ["mobile", "ui/ux", "figma", "design", "app ui"] },
  { firstName: "Siddharth", lastName: "Goel", role: "AI & ML Engineer",      level: "top_rated", rating: 5.0, reviews: 94,  deliveryDays: 7, price: 25000, bio: "I will integrate OpenAI ChatGPT, custom LLMs, and build AI chatbots",               avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80", skills: ["ai", "openai", "chatgpt", "machine learning", "python", "chatbot", "automation"] },
  { firstName: "Vikram", lastName: "Malhotra", role: "Python Developer",     level: "top_rated", rating: 4.8, reviews: 112, deliveryDays: 4, price: 10000, bio: "I will write Python automation scripts, web scrapers, and data pipelines",   avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80", skills: ["python", "automation", "scripts", "scraping", "data analysis"] },
  { firstName: "Neha", lastName: "Sharma",   role: "Next.js Developer",       level: "top_rated", rating: 5.0, reviews: 142, deliveryDays: 3, price: 12500, bio: "I will build fast SEO-friendly web apps using Next.js, React, TailwindCSS",   avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80", skills: ["next.js", "react", "frontend", "tailwindcss", "web development"] },
  { firstName: "Karan", lastName: "Johar",   role: "Video Editor",            level: "top_rated", rating: 4.9, reviews: 208, deliveryDays: 3, price: 7000,  bio: "I will edit high-quality YouTube videos, reels, promos, and corporate video ads",  avatar: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80", skills: ["video editing", "video", "premiere pro", "after effects", "animation"] },
];

async function seedTopRatedFreelancers() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;

    const defaultPassword = await bcrypt.hash('password123', 10);

    for (let i = 0; i < ALL_FREELANCERS.length; i++) {
      const f = ALL_FREELANCERS[i];
      const email = `toprated${i}@example.com`;
      
      // Upsert User
      const userRes = await db.collection('users').findOneAndUpdate(
        { email },
        {
          $set: {
            firstName: f.firstName,
            lastName: f.lastName,
            emailHash: `hash_${email}`,
            username: `toprated_${i}`,
            avatar: f.avatar,
            roles: ['USER', 'FREELANCER'],
            freelancerVerificationStatus: 'VERIFIED',
            password: defaultPassword,
            isActive: true,
            updatedAt: new Date(),
          },
          $setOnInsert: { createdAt: new Date() }
        },
        { upsert: true, returnDocument: 'after' }
      );
      
      const userId = userRes._id || userRes.value._id;
      
      // Upsert FreelancerProfile
      await db.collection('freelancerprofiles').updateOne(
        { userId: userId },
        {
          $set: {
            professionalTitle: f.role,
            description: f.bio,
            skills: f.skills,
            level: f.level,
            avgRating: f.rating,
            reviewCount: f.reviews,
            deliveryTime: f.deliveryDays,
            startingPrice: f.price,
            completedOrders: f.reviews, // mock completed orders based on reviews
            isAvailable: true,
            'onboarding.profileComplete': true,
            updatedAt: new Date()
          },
          $setOnInsert: { createdAt: new Date() }
        },
        { upsert: true }
      );

      console.log(`Seeded user and seller profile for: ${f.firstName} ${f.lastName}`);
    }

    console.log('Successfully seeded top-rated freelancers.');
  } catch (err) {
    console.error('Error seeding data:', err);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

seedTopRatedFreelancers();
