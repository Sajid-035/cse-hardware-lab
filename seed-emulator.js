// seed-emulator.js - Run this to populate emulator with test data

import admin from 'firebase-admin';

// Initialize Firebase Admin with emulator settings
process.env.FIRESTORE_EMULATOR_HOST = 'localhost:8080';

admin.initializeApp({
  projectId: 'cse-hardware-lab' // Replace with your Firebase project ID
});

const db = admin.firestore();

async function seedData() {
  console.log('🌱 Seeding Firestore Emulator with test data...');

  try {
    // Create test admin user
    await db.collection('users').doc('admin-test-id').set({
      name: 'Admin Test User',
      email: 'omi.21cse034@gmail.com', // CHANGE THIS to your email
      role: 'teacher',
      isAdmin: true,
      teacher_id: 'T004',
      createdAt: new Date().toISOString()
    });
    console.log('✅ Admin user created');

    // Create test student
    await db.collection('users').doc('student-test-id').set({
      name: 'Test Student',
      email: 'sajid.21cse035@example.com',
      role: 'student',
      isAdmin: false,
      studentId: 'S-2024-001',
      createdAt: new Date().toISOString()
    });
    console.log('✅ Student user created');

    // Create test teacher
    await db.collection('users').doc('teacher-test-id').set({
      name: 'Test Teacher',
      email: 'teacher@example.com',
      role: 'teacher',
      isAdmin: false,
      teacher_id: 'T-2024-002',
      createdAt: new Date().toISOString()
    });
    console.log('✅ Teacher user created');

    // Create test components
    await db.collection('components').doc('component-1').set({
      name: 'Arduino Uno',
      category: 'Microcontroller',
      quantity_total: 10,
      quantity_available: 10,
      description: 'Arduino Uno R3 development board',
      createdAt: new Date().toISOString()
    });
    console.log('✅ Component created');

    await db.collection('components').doc('component-2').set({
      name: 'Raspberry Pi 4',
      category: 'Single Board Computer',
      quantity_total: 5,
      quantity_available: 5,
      description: 'Raspberry Pi 4 Model B - 4GB RAM',
      createdAt: new Date().toISOString()
    });
    console.log('✅ Component created');

    console.log('\n🎉 Seeding complete!');
    console.log('\n📧 Email notifications will be sent to: your-admin-email@gmail.com');
    console.log('\nNow you can:');
    console.log('1. Submit a borrow request');
    console.log('2. Submit a promotion request');
    console.log('3. Check your email for admin notifications\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
}

seedData();