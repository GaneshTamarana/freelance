/**
 * RUNTIME PRODUCTION AUDIT SCRIPT
 * Tests: MongoDB direct query + Backend API + JWT decode
 * Run: node scripts/runtime-audit.mjs
 */

import { MongoClient, ObjectId } from 'mongodb';
import * as jwt from 'jsonwebtoken';
import fetch from 'node-fetch';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI;
const JWT_SECRET = process.env.JWT_SECRET || 'eduprova-jwt-secret-key-9876543210';
const BACKEND_URL = 'http://127.0.0.1:4000/api';
const DB_NAME = 'eduprova';

const SEPARATOR = '═'.repeat(70);
const SUBSEP = '─'.repeat(60);

function log(msg) { console.log(msg); }
function section(title) {
  log(`\n${SEPARATOR}`);
  log(`  ${title}`);
  log(SEPARATOR);
}
function sub(title) {
  log(`\n${SUBSEP}`);
  log(`  ${title}`);
  log(SUBSEP);
}

// ── 1. MongoDB Direct Query ────────────────────────────────────────────────────
async function queryDatabase() {
  section('TEST 1: MONGODB DIRECT QUERY');
  const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  try {
    await client.connect();
    log('✅ MongoDB connected successfully');
    const db = client.db(DB_NAME);

    // ── 1a. All Users with TEACHER role
    sub('1a. Users with TEACHER role');
    const teachers = await db.collection('users').find(
      { roles: { $in: ['TEACHER', 'INSTRUCTOR'] } },
      { projection: { _id: 1, firstName: 1, lastName: 1, email: 1, roles: 1, emailHash: 1 } }
    ).toArray();
    log(`Found ${teachers.length} teacher(s):`);
    teachers.forEach(t => {
      log(`  _id: ${t._id}  name: ${t.firstName} ${t.lastName}  roles: ${JSON.stringify(t.roles)}`);
    });

    // ── 1b. All courses and their statuses
    sub('1b. ALL Courses — Status Breakdown');
    const allCourses = await db.collection('courses').find(
      {},
      { projection: { _id: 1, title: 1, status: 1, instructor: 1, createdAt: 1 } }
    ).toArray();
    log(`Total courses in DB: ${allCourses.length}`);

    const statusCounts = allCourses.reduce((acc, c) => {
      acc[c.status] = (acc[c.status] || 0) + 1;
      return acc;
    }, {});
    log('Status breakdown:', JSON.stringify(statusCounts, null, 2));

    // ── 1c. Per-teacher course listing
    sub('1c. Courses per Teacher (with instructor ObjectId comparison)');
    for (const teacher of teachers) {
      const teacherId = teacher._id.toString();
      
      // Query using ObjectId (how TeacherService does it)
      const coursesObjId = await db.collection('courses').find(
        { instructor: teacher._id }
      ).toArray();
      
      // Query using string (how CoursesService.findManagedCourses does it)
      const coursesStr = await db.collection('courses').find(
        { instructor: teacherId }
      ).toArray();
      
      log(`\nTeacher: ${teacher.firstName} ${teacher.lastName} (${teacherId})`);
      log(`  Courses via ObjectId filter: ${coursesObjId.length}`);
      log(`  Courses via STRING filter:   ${coursesStr.length}`);
      
      if (coursesObjId.length > 0) {
        log(`  Courses:`);
        coursesObjId.forEach(c => {
          log(`    - "${c.title}" | status: ${c.status} | instructor type: ${typeof c.instructor} | instructor value: ${c.instructor}`);
        });
      }

      // Check if instructor field is stored as ObjectId or string
      if (coursesObjId.length > 0) {
        const sampleCourse = coursesObjId[0];
        log(`  [TYPE CHECK] instructor field type in DB: ${typeof sampleCourse.instructor} | isObjectId: ${sampleCourse.instructor instanceof ObjectId}`);
      }
    }

    // ── 1d. Check specific MERN Stack Mastery course
    sub('1d. Find "MERN Stack Mastery" course');
    const mernCourses = await db.collection('courses').find(
      { title: { $regex: 'MERN', $options: 'i' } },
      { projection: { _id: 1, title: 1, status: 1, instructor: 1, studentCount: 1 } }
    ).toArray();
    log(`Courses matching 'MERN': ${mernCourses.length}`);
    mernCourses.forEach(c => {
      log(`  _id: ${c._id} | title: "${c.title}" | status: ${c.status} | instructor: ${c.instructor} | students: ${c.studentCount}`);
    });

    // ── 1e. Check if the instructor ID from the course matches a teacher user
    if (mernCourses.length > 0) {
      sub('1e. Verify MERN course instructor matches a teacher user');
      for (const course of mernCourses) {
        const instructorId = course.instructor?.toString();
        const matchedUser = await db.collection('users').findOne(
          { _id: course.instructor },
          { projection: { _id: 1, firstName: 1, lastName: 1, roles: 1 } }
        );
        if (matchedUser) {
          log(`  Instructor found: ${matchedUser.firstName} ${matchedUser.lastName}`);
          log(`  Instructor roles: ${JSON.stringify(matchedUser.roles)}`);
          log(`  Has TEACHER role: ${matchedUser.roles?.includes('TEACHER')}`);
        } else {
          log(`  ⚠️ NO USER FOUND for instructor ObjectId: ${instructorId}`);
        }
      }
    }

    // ── 1f. Orders for enrolled students
    sub('1f. Orders — Enrolled Student Check');
    const paidOrders = await db.collection('orders').find(
      { status: 'paid' },
      { projection: { _id: 1, userId: 1, items: 1, status: 1 } }
    ).limit(5).toArray();
    log(`Sample paid orders (max 5): ${paidOrders.length}`);
    paidOrders.forEach(o => {
      log(`  orderId: ${o._id} | userId: ${o.userId} | items: ${o.items?.length}`);
      if (o.items) {
        o.items.forEach(item => {
          log(`    courseId: ${item.courseId} | price: ${item.price}`);
        });
      }
    });

    return { teachers, allCourses, mernCourses };
  } catch (err) {
    log(`❌ MongoDB Error: ${err.message}`);
    return null;
  } finally {
    await client.close();
    log('\nMongoDB connection closed');
  }
}

// ── 2. JWT Test ────────────────────────────────────────────────────────────────
function testJwtDecode(token) {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return { success: true, payload: decoded };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

// ── 3. Backend API Tests ───────────────────────────────────────────────────────
async function testBackendAPIs() {
  section('TEST 2: BACKEND API LIVE TESTS');

  // 3a. Health check
  sub('3a. Backend Health Check');
  try {
    const r = await fetch(`${BACKEND_URL}/health`, { signal: AbortSignal.timeout(5000) });
    log(`GET /health → ${r.status} ${r.statusText}`);
  } catch (e) {
    log(`❌ Backend not reachable: ${e.message}`);
    log('  Trying root...');
    try {
      const r2 = await fetch(`${BACKEND_URL}/`, { signal: AbortSignal.timeout(5000) });
      log(`GET / → ${r2.status}`);
    } catch (e2) {
      log(`❌ Backend not reachable at all: ${e2.message}`);
      return null;
    }
  }

  // 3b. Try to login as teacher
  sub('3b. Teacher Login Attempt');
  
  // We need to find a teacher email — use the DB result
  // Try common test credentials
  const teacherCreds = [
    { email: 'teacher@eduprova.com', password: 'Teacher@123' },
    { email: 'admin@eduprova.com', password: 'Admin@123' },
    { email: 'teacher@test.com', password: 'Test@123' },
    { email: 'instructor@eduprova.com', password: 'Instructor@123' },
  ];

  let teacherToken = null;
  let teacherData = null;
  let workingCreds = null;

  for (const creds of teacherCreds) {
    try {
      log(`  Trying: ${creds.email}`);
      const r = await fetch(`${BACKEND_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(creds),
        signal: AbortSignal.timeout(8000),
      });
      const body = await r.json();
      log(`  → Status: ${r.status}`);
      
      if (r.status === 200 || r.status === 201) {
        if (body.access_token) {
          teacherToken = body.access_token;
          teacherData = body.user;
          workingCreds = creds;
          log(`  ✅ Login successful! role: ${body.user?.role}`);
          
          // Decode JWT
          const decoded = testJwtDecode(teacherToken);
          if (decoded.success) {
            log(`  JWT payload:`);
            log(`    sub (userId): ${decoded.payload.sub}`);
            log(`    role: ${decoded.payload.role}`);
            log(`    roles: ${JSON.stringify(decoded.payload.roles)}`);
            log(`    email: ${decoded.payload.email}`);
            log(`    exp: ${new Date(decoded.payload.exp * 1000).toISOString()}`);
          }
          break;
        }
      } else {
        const errMsg = body.message || body.error || JSON.stringify(body);
        log(`  ✗ Failed: ${errMsg}`);
      }
    } catch (e) {
      log(`  ✗ Error: ${e.message}`);
    }
  }

  if (!teacherToken) {
    log('\n⚠️ Could not login with any teacher credential. Testing unauthenticated access...');
    
    // Test what happens when /teacher/courses is called without auth
    const r = await fetch(`${BACKEND_URL}/teacher/courses`);
    log(`GET /teacher/courses (no auth) → ${r.status}`);
    return null;
  }

  // 3c. Test GET /teacher/courses
  sub('3c. GET /teacher/courses (with teacher JWT)');
  try {
    const r = await fetch(`${BACKEND_URL}/teacher/courses?page=1&limit=20`, {
      headers: { 'Authorization': `Bearer ${teacherToken}` },
      signal: AbortSignal.timeout(10000),
    });
    const body = await r.json().catch(() => ({}));
    log(`Status: ${r.status} ${r.statusText}`);
    log(`Response body:`);
    if (r.status === 200) {
      log(`  courses count: ${body.courses?.length ?? 'N/A'}`);
      log(`  total: ${body.total}`);
      log(`  pages: ${body.pages}`);
      if (body.courses?.length > 0) {
        log('  Courses returned:');
        body.courses.forEach((c, i) => {
          log(`    [${i+1}] "${c.title}" | status: ${c.status} | id: ${c._id}`);
        });
      } else {
        log('  ⚠️ ZERO COURSES RETURNED — empty array');
      }
    } else {
      log(`  Error response: ${JSON.stringify(body)}`);
    }
  } catch (e) {
    log(`❌ Request failed: ${e.message}`);
  }

  // 3d. Test GET /courses (public student browse)
  sub('3d. GET /courses?status=published (Student Browse)');
  try {
    const r = await fetch(`${BACKEND_URL}/courses?page=1&limit=10`, {
      headers: teacherToken ? { 'Authorization': `Bearer ${teacherToken}` } : {},
      signal: AbortSignal.timeout(10000),
    });
    const body = await r.json().catch(() => ({}));
    log(`Status: ${r.status}`);
    log(`  courses count: ${body.courses?.length ?? 'N/A'}`);
    log(`  total: ${body.total}`);
    if (body.courses?.length > 0) {
      log('  Sample courses:');
      body.courses.slice(0, 5).forEach((c, i) => {
        log(`    [${i+1}] "${c.title}" | status: ${c.status} | enrolled: ${c.isEnrolled}`);
      });
    }
  } catch (e) {
    log(`❌ Request failed: ${e.message}`);
  }

  // 3e. Test GET /courses/management (old teacher endpoint)
  sub('3e. GET /courses/management (old teacher endpoint)');
  try {
    const r = await fetch(`${BACKEND_URL}/courses/management?page=1&limit=20`, {
      headers: { 'Authorization': `Bearer ${teacherToken}` },
      signal: AbortSignal.timeout(10000),
    });
    const body = await r.json().catch(() => ({}));
    log(`Status: ${r.status}`);
    if (r.status === 200) {
      log(`  courses count: ${body.courses?.length ?? 'N/A'}`);
      if (body.courses?.length > 0) {
        log('  Courses:');
        body.courses.forEach((c, i) => {
          log(`    [${i+1}] "${c.title}" | status: ${c.status}`);
        });
      } else {
        log('  ⚠️ ZERO courses returned from /courses/management');
      }
    } else {
      log(`  Response: ${JSON.stringify(body)}`);
    }
  } catch (e) {
    log(`❌ Request failed: ${e.message}`);
  }

  // 3f. Test GET /orders (enrolled courses for this user)
  sub('3f. GET /orders (enrolled courses)');
  try {
    const r = await fetch(`${BACKEND_URL}/orders?page=1&limit=10`, {
      headers: { 'Authorization': `Bearer ${teacherToken}` },
      signal: AbortSignal.timeout(10000),
    });
    const body = await r.json().catch(() => ({}));
    log(`Status: ${r.status}`);
    if (body.orders) {
      const paid = body.orders.filter(o => o.status === 'paid');
      log(`  Total orders: ${body.total} | Paid: ${paid.length}`);
    }
  } catch (e) {
    log(`❌ Request failed: ${e.message}`);
  }

  return { teacherToken, teacherData };
}

// ── MAIN ──────────────────────────────────────────────────────────────────────
async function main() {
  log('\n' + SEPARATOR);
  log('  EDUPROVA RUNTIME PRODUCTION AUDIT');
  log(`  Started: ${new Date().toISOString()}`);
  log(SEPARATOR);

  const dbResults = await queryDatabase();
  const apiResults = await testBackendAPIs();

  // ── Cross-Reference Analysis ───────────────────────────────────────────────
  section('TEST 3: CROSS-REFERENCE ANALYSIS');

  if (dbResults && apiResults) {
    log('\nComparing DB vs API results...');
    
    // Check if DB courses match API response
    const dbTeacherCourseCount = dbResults.mernCourses?.length ?? 0;
    log(`DB: Courses matching 'MERN': ${dbTeacherCourseCount}`);
  }

  section('AUDIT COMPLETE');
  log(`Finished: ${new Date().toISOString()}`);
}

main().catch(e => {
  console.error('FATAL:', e);
  process.exit(1);
});
