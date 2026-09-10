import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { JwtService } from '@nestjs/jwt';

async function test() {
  console.log("Booting context...");
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  const jwtService = app.get(JwtService);
  
  const payload = {
    sub: "69aea11c35e20afd0dedbae6",
    email: "rahulsatvik@gmail.com",
    role: "STUDENT",
    roles: ["STUDENT", "FREELANCER"],
    firstName: "Rahul",
    lastName: "Gamer",
    isSetupToken: false
  };
  
  const token = jwtService.sign(payload);
  console.log("Token generated:", token);
  
  try {
    const res = await fetch("http://localhost:4000/api/social/following-ids", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    console.log("Status:", res.status);
    const text = await res.text();
    console.log("Body:", text);
  } catch (err) {
    console.error("Fetch Error:", err);
  } finally {
    await app.close();
  }
}
test().catch(console.error);
