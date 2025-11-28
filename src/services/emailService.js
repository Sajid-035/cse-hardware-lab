// src/services/emailService.js

import emailjs from '@emailjs/browser';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

// EmailJS Configuration
const EMAILJS_CONFIG = {
  publicKey: 'ymIzj-1uYii39jXFU',
  serviceId: 'service_c0fvu39',
  templates: {
    requestStatus: 'template_4mwqtgq',    // Template 1: Request Approved/Rejected
    returnAlert: 'template_44ltev8'        // Template 2: Return Reminder/Overdue
  }
};

// Initialize EmailJS
emailjs.init(EMAILJS_CONFIG.publicKey);

/**
 * Send Request Status Email (Approved or Rejected)
 */
export const sendRequestStatusEmail = async (data) => {
  try {
    // Validate required fields
    if (!data.user_email) {
      console.error('❌ Missing user_email in data:', data);
      return { success: false, error: 'User email is required' };
    }

    if (!data.user_name || !data.component_name) {
      console.error('❌ Missing required fields:', data);
      return { success: false, error: 'Missing required fields' };
    }

    const isApproved = data.status === 'APPROVED';
    
    // Build status message based on approval/rejection
    let statusMessage = '';
    if (isApproved) {
      statusMessage = `✅ APPROVED\nExpected Return Date: ${data.return_date || 'N/A'}\nPlease return the component(s) on time to avoid any penalties.`;
    } else {
      statusMessage = `❌ REJECTED\nReason: ${data.rejection_reason || 'Not specified'}\nIf you have questions, please contact the admin.`;
    }

    const templateParams = {
      user_name: data.user_name,
      to_email: data.user_email,
      component_name: data.component_name,
      quantity: data.quantity,
      status: data.status,
      status_message: statusMessage,
      admin_name: data.admin_name,
      return_date: data.return_date || 'N/A',
      rejection_reason: data.rejection_reason || 'N/A'
    };

    console.log('📧 Sending approval/rejection email to:', data.user_email);
    console.log('📧 Template params:', templateParams);

    const response = await emailjs.send(
      EMAILJS_CONFIG.serviceId,
      EMAILJS_CONFIG.templates.requestStatus,
      templateParams,
      {
        publicKey: EMAILJS_CONFIG.publicKey
      }
    );

    console.log('✅ Request status email sent successfully:', response);
    return { success: true, response };
  } catch (error) {
    console.error('❌ Failed to send request status email:', error);
    console.error('❌ Error details:', {
      status: error.status,
      text: error.text,
      message: error.message
    });
    return { success: false, error: error.text || error.message };
  }
};

/**
 * Send Return Reminder Email (1 day before due)
 */
export const sendReturnReminderEmail = async (data, requestId) => {
  try {
    const templateParams = {
      user_name: data.user_name,
      to_email: data.user_email,
      alert_type: '⏰ Return Reminder',
      message: 'This is a friendly reminder that the following component is due for return tomorrow. Please ensure timely return to avoid penalties.',
      component_name: data.component_name,
      quantity: data.quantity,
      due_date: data.due_date,
      overdue_info: '' // Empty for reminders
    };

    console.log('📧 Sending return reminder to:', data.user_email);

    const response = await emailjs.send(
      EMAILJS_CONFIG.serviceId,
      EMAILJS_CONFIG.templates.returnAlert,
      templateParams,
      {
        publicKey: EMAILJS_CONFIG.publicKey
      }
    );

    // Mark that reminder was sent in Firestore
    if (requestId) {
      try {
        await updateDoc(doc(db, 'borrow_requests', requestId), {
          reminder_sent_date: new Date().toISOString(),
          reminder_sent: true
        });
        console.log('✅ Marked reminder as sent in Firestore');
      } catch (firestoreError) {
        console.error('⚠️ Failed to update Firestore:', firestoreError);
      }
    }

    console.log('✅ Return reminder email sent successfully:', response);
    return { success: true, response };
  } catch (error) {
    console.error('❌ Failed to send return reminder email:', error);
    return { success: false, error: error.text || error.message };
  }
};

/**
 * Send Overdue Alert Email
 */
export const sendOverdueAlertEmail = async (data, requestId) => {
  try {
    const overdueInfo = `Days Overdue: ${data.days_overdue}\n⚠️ Please return immediately to avoid additional penalties.`;
    
    const templateParams = {
      user_name: data.user_name,
      to_email: data.user_email,
      alert_type: '⚠️ OVERDUE ALERT',
      message: 'The following component is now OVERDUE and must be returned immediately:',
      component_name: data.component_name,
      quantity: data.quantity,
      due_date: data.due_date,
      overdue_info: overdueInfo
    };

    console.log('📧 Sending overdue alert to:', data.user_email);

    const response = await emailjs.send(
      EMAILJS_CONFIG.serviceId,
      EMAILJS_CONFIG.templates.returnAlert,
      templateParams,
      {
        publicKey: EMAILJS_CONFIG.publicKey
      }
    );

    // Mark that overdue alert was sent in Firestore
    if (requestId) {
      try {
        const today = new Date().toDateString();
        await updateDoc(doc(db, 'borrow_requests', requestId), {
          last_overdue_alert_date: new Date().toISOString(),
          overdue_alert_sent: true
        });
        console.log('✅ Marked overdue alert as sent in Firestore');
      } catch (firestoreError) {
        console.error('⚠️ Failed to update Firestore:', firestoreError);
      }
    }

    console.log('✅ Overdue alert email sent successfully:', response);
    return { success: true, response };
  } catch (error) {
    console.error('❌ Failed to send overdue alert email:', error);
    return { success: false, error: error.text || error.message };
  }
};

/**
 * Check for items due tomorrow and send reminders (ONLY ONCE PER REQUEST)
 */
export const checkAndSendReturnReminders = async (approvedRequests) => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  const reminders = [];
  const today = new Date().toDateString();

  console.log('🔍 Checking for return reminders...');
  console.log(`📅 Tomorrow's date: ${tomorrow.toDateString()}`);

  for (const request of approvedRequests) {
    if (!request.expected_return_date) {
      console.log(`⏭️ Skipping request ${request.id} - no return date`);
      continue;
    }

    // Skip if reminder already sent
    if (request.reminder_sent === true) {
      console.log(`⏭️ Skipping request ${request.id} - reminder already sent`);
      continue;
    }

    const dueDate = new Date(request.expected_return_date);
    dueDate.setHours(0, 0, 0, 0);

    // Check if due date is tomorrow
    if (dueDate.getTime() === tomorrow.getTime()) {
      console.log(`📧 Sending reminder for request ${request.id} to ${request.user_email}`);
      
      const result = await sendReturnReminderEmail({
        user_name: request.user_name,
        user_email: request.user_email,
        component_name: request.component_name,
        quantity: request.quantity,
        due_date: new Date(request.expected_return_date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        })
      }, request.id); // Pass requestId to update Firestore

      reminders.push({
        request_id: request.id,
        user_name: request.user_name,
        success: result.success
      });
    } else {
      console.log(`⏭️ Request ${request.id} due on ${dueDate.toDateString()}, not tomorrow`);
    }
  }

  console.log(`✅ Return reminder check complete: ${reminders.length} reminders sent`);
  return reminders;
};

/**
 * Check for overdue items and send alerts (ONLY ONCE PER DAY)
 */
export const checkAndSendOverdueAlerts = async (approvedRequests) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayString = today.toDateString();

  const alerts = [];

  console.log('🔍 Checking for overdue items...');
  console.log(`📅 Today's date: ${todayString}`);

  for (const request of approvedRequests) {
    if (!request.expected_return_date) {
      console.log(`⏭️ Skipping request ${request.id} - no return date`);
      continue;
    }

    // Skip if overdue alert already sent today
    if (request.last_overdue_alert_date) {
      const lastAlertDate = new Date(request.last_overdue_alert_date);
      if (lastAlertDate.toDateString() === todayString) {
        console.log(`⏭️ Skipping request ${request.id} - alert already sent today`);
        continue;
      }
    }

    const dueDate = new Date(request.expected_return_date);
    dueDate.setHours(0, 0, 0, 0);

    // Check if overdue
    if (dueDate < today) {
      const daysOverdue = Math.floor((today - dueDate) / (1000 * 60 * 60 * 24));
      console.log(`📧 Sending overdue alert for request ${request.id} (${daysOverdue} days overdue)`);

      const result = await sendOverdueAlertEmail({
        user_name: request.user_name,
        user_email: request.user_email,
        component_name: request.component_name,
        quantity: request.quantity,
        due_date: new Date(request.expected_return_date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        }),
        days_overdue: daysOverdue
      }, request.id); // Pass requestId to update Firestore

      alerts.push({
        request_id: request.id,
        user_name: request.user_name,
        days_overdue: daysOverdue,
        success: result.success
      });
    } else {
      console.log(`⏭️ Request ${request.id} not overdue yet (due ${dueDate.toDateString()})`);
    }
  }

  console.log(`✅ Overdue check complete: ${alerts.length} alerts sent`);
  return alerts;
};

/**
 * Format date for email display
 */
export const formatEmailDate = (date) => {
  if (!date) return 'N/A';
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

export default {
  sendRequestStatusEmail,
  sendReturnReminderEmail,
  sendOverdueAlertEmail,
  checkAndSendReturnReminders,
  checkAndSendOverdueAlerts,
  formatEmailDate
};