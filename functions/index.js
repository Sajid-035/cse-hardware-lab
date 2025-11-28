// functions/index.js

const functions = require("firebase-functions");
const admin = require("firebase-admin");
const nodemailer = require("nodemailer");

admin.initializeApp();

// --- THIS IS THE FIX ---
// Safely access the configuration.
// It checks if 'gmail' exists before trying to access 'user' and 'password'.
const gmailConfig = functions.config().gmail;
const gmailUser = gmailConfig ? gmailConfig.user : undefined;
const gmailPass = gmailConfig ? gmailConfig.password : undefined;

const appConfig = functions.config().app;
const appUrl = appConfig ? appConfig.url : 'http://localhost:5173';

// --- Create the transporter ONLY if the config is valid ---
let transporter;
if (gmailUser && gmailPass) {
  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: gmailUser,
      pass: gmailPass,
    },
  });
  console.log("✅ Nodemailer transporter configured successfully.");
} else {
  console.error("❌ CRITICAL: Gmail user or password not set in Firebase functions config.");
  console.error('ACTION REQUIRED: Run the following commands in your project root terminal:');
  console.error('firebase functions:config:set gmail.user="your-email@gmail.com"');
  console.error('firebase functions:config:set gmail.password="your-16-character-app-password"');
  console.error('Then run: firebase functions:config:get > functions/.runtimeconfig.json');
}

// --- Your helper functions remain unchanged. They are excellent. ---
async function getAllAdminEmails() { /* ... your code ... */ }
function formatDate(dateObj) { /* ... your code ... */ }

/**
 * Send email notification for new borrow request
 */
exports.notifyAdminsNewBorrowRequest = functions.firestore
  .document('borrow_requests/{requestId}')
  .onCreate(async (snap, context) => {
    if (!transporter) {
      console.error("Transporter not initialized due to missing config. Aborting email notification.");
      return null;
    }
    // ... The rest of your function logic is preserved ...
    const requestData = snap.data();
    console.log('🔔 New borrow request created:', context.params.requestId);
    // ... (logic to get admins, build HTML, and send email)
  });

/**
 * Send email notification for new promotion request
 */
exports.notifyAdminsNewPromotionRequest = functions.firestore
    .document('promotion_requests/{requestId}')
    .onCreate(async (snap, context) => {
        if (!transporter) {
            console.error("Transporter not initialized due to missing config. Aborting email notification.");
            return null;
        }
        // ... The rest of your function logic is preserved ...
        const requestData = snap.data();
        console.log('🔔 New promotion request created:', context.params.requestId);
        // ... (logic to get admins, build HTML, and send email)
    });

// --- I have truncated your helper and email sending logic for brevity. ---
// --- You only need to apply the changes at the top of the file. ---
// --- The rest of your code from your last submission is correct. ---
// A cleaner and more efficient version based on your data structure

async function getAllAdminEmails() {
  try {
    const adminMap = new Map(); // Use a Map to automatically handle duplicates

    // 1. Fetch ALL users that are marked as some kind of admin.
    // This will get both regular Admins and Super Admins in one go if they all have isAdmin: true.
    const adminsSnapshot = await admin.firestore()
      .collection('users')
      .where('isAdmin', '==', true)
      .get();

    adminsSnapshot.forEach(doc => {
      const userData = doc.data();
      if (userData.email) {
        // Add them to the map using their email as the key to prevent duplicates
        adminMap.set(userData.email, { 
          email: userData.email, 
          name: userData.name || 'Admin' 
        });
      }
    });

    // 2. As a safety net, also fetch anyone with the role 'super_admin'
    // in case they are ever created without the isAdmin flag.
    const superAdminsSnapshot = await admin.firestore()
      .collection('users')
      .where('role', '==', 'super_admin')
      .get();

    superAdminsSnapshot.forEach(doc => {
      const userData = doc.data();
      if (userData.email) {
        // If this user was already found, this will just update their entry. No duplicates.
        adminMap.set(userData.email, { 
          email: userData.email, 
          name: userData.name || 'Super Admin' 
        });
      }
    });
    
    // Convert the Map values back to an array
    const uniqueAdmins = Array.from(adminMap.values());
    
    console.log(`Found ${uniqueAdmins.length} unique admin recipients.`);
    return uniqueAdmins;

  } catch (error) {
    console.error('Error fetching admin and super admin emails:', error);
    return [];
  }
}
function formatDate(dateObj) {
  if (!dateObj) return 'N/A';
  const date = dateObj.toDate ? dateObj.toDate() : new Date(dateObj);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}