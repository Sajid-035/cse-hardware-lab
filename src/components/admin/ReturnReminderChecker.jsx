
import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { checkAndSendReturnReminders, checkAndSendOverdueAlerts } from '../../services/emailService';

function ReturnReminderChecker() {
  const [lastChecked, setLastChecked] = useState(() => {
    const saved = localStorage.getItem('emailChecker_lastChecked');
    return saved ? new Date(saved) : null;
  });
  const [checking, setChecking] = useState(false);
  const [stats, setStats] = useState(() => {
    const saved = localStorage.getItem('emailChecker_stats');
    return saved ? JSON.parse(saved) : {
      remindersSent: 0,
      overdueAlertsSent: 0,
      errors: 0
    };
  });

  // Check every hour (3600000 ms)
  useEffect(() => {
    const checkInterval = 3600000; // 1 hour

    // Run check immediately on mount
    runEmailCheck();

    // Then check every hour
    const interval = setInterval(() => {
      runEmailCheck();
    }, checkInterval);

    return () => clearInterval(interval);
  }, []);

  const runEmailCheck = async () => {
    setChecking(true);
    console.log('🔔 Running scheduled email check...');

    try {
      // Fetch all approved requests
      const q = query(
        collection(db, 'borrow_requests'),
        where('status', '==', 'Approved')
      );
      const snapshot = await getDocs(q);
      const approvedRequests = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      console.log(`Found ${approvedRequests.length} approved requests to check`);

      // Send return reminders (1 day before due)
      const reminders = await checkAndSendReturnReminders(approvedRequests);
      console.log('Reminders result:', reminders);
      
      const remindersSent = reminders.filter(r => r.success).length;
      const remindersFailed = reminders.filter(r => !r.success).length;

      // Send overdue alerts
      const alerts = await checkAndSendOverdueAlerts(approvedRequests);
      console.log('Alerts result:', alerts);
      
      const alertsSent = alerts.filter(a => a.success).length;
      const alertsFailed = alerts.filter(a => !a.success).length;

      const totalErrors = remindersFailed + alertsFailed;

      // Update stats (accumulate, don't replace)
      const newStats = {
        remindersSent: stats.remindersSent + remindersSent,
        overdueAlertsSent: stats.overdueAlertsSent + alertsSent,
        errors: stats.errors + totalErrors
      };
      
      setStats(newStats);
      localStorage.setItem('emailChecker_stats', JSON.stringify(newStats));

      const now = new Date();
      setLastChecked(now);
      localStorage.setItem('emailChecker_lastChecked', now.toISOString());
      console.log(`✅ Check complete: ${remindersSent} reminders, ${alertsSent} overdue alerts sent, ${totalErrors} errors`);
      
      // Show notification if emails were sent
      if (remindersSent > 0 || alertsSent > 0) {
        console.log(`📧 Email Summary:
          - Return Reminders: ${remindersSent}
          - Overdue Alerts: ${alertsSent}
          - Failed: ${totalErrors}`);
      }
    } catch (error) {
      console.error('❌ Error during email check:', error);
      const newStats = {
        ...stats,
        errors: stats.errors + 1
      };
      setStats(newStats);
      localStorage.setItem('emailChecker_stats', JSON.stringify(newStats));
    } finally {
      setChecking(false);
    }
  };

  const formatTime = (date) => {
    if (!date) return 'Never';
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const resetStats = () => {
    if (window.confirm('Are you sure you want to reset all email statistics?')) {
      const resetData = {
        remindersSent: 0,
        overdueAlertsSent: 0,
        errors: 0
      };
      setStats(resetData);
      localStorage.setItem('emailChecker_stats', JSON.stringify(resetData));
      console.log('📊 Stats reset successfully');
    }
  };

  return (
    <div style={{
      backgroundColor: '#FFFFFF',
      borderRadius: '8px',
      padding: '1.5rem',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      marginBottom: '2rem'
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h3 style={{ margin: 0, color: '#2C3E50', fontSize: '1.125rem' }}>
            📧 Automatic Email Notifications
          </h3>
          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#7F8C8D' }}>
            {checking ? 'Checking for reminders and overdue items...' : `Last checked: ${formatTime(lastChecked)}`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            onClick={runEmailCheck}
            disabled={checking}
            style={{
              backgroundColor: checking ? '#95A5A6' : '#3498DB',
              color: '#FFFFFF',
              border: 'none',
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              cursor: checking ? 'not-allowed' : 'pointer',
              fontWeight: '500',
              fontSize: '0.875rem'
            }}
          >
            {checking ? '⏳ Checking...' : '🔄 Check Now'}
          </button>
          <button
            onClick={resetStats}
            disabled={checking}
            style={{
              backgroundColor: '#E74C3C',
              color: '#FFFFFF',
              border: 'none',
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              cursor: checking ? 'not-allowed' : 'pointer',
              fontWeight: '500',
              fontSize: '0.875rem'
            }}
          >
            🗑️ Reset Stats
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: '1rem',
        marginTop: '1rem'
      }}>
        <div style={{
          padding: '1rem',
          backgroundColor: '#E8F4F8',
          borderRadius: '6px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#3498DB' }}>
            {stats.remindersSent}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#7F8C8D', marginTop: '0.25rem' }}>
            Return Reminders Sent
          </div>
        </div>

        <div style={{
          padding: '1rem',
          backgroundColor: '#FADBD8',
          borderRadius: '6px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#E74C3C' }}>
            {stats.overdueAlertsSent}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#7F8C8D', marginTop: '0.25rem' }}>
            Overdue Alerts Sent
          </div>
        </div>

        <div style={{
          padding: '1rem',
          backgroundColor: '#FEF5E7',
          borderRadius: '6px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#F39C12' }}>
            {stats.errors}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#7F8C8D', marginTop: '0.25rem' }}>
            Failed Emails
          </div>
        </div>
      </div>

      {/* Info Box */}
      <div style={{
        marginTop: '1rem',
        padding: '0.75rem',
        backgroundColor: '#F8F9FA',
        borderRadius: '6px',
        fontSize: '0.75rem',
        color: '#7F8C8D'
      }}>
        <strong>How it works:</strong> The system automatically checks every hour for:
        <ul style={{ margin: '0.5rem 0 0 0', paddingLeft: '1.5rem' }}>
          <li>Components due tomorrow (sends return reminder)</li>
          <li>Overdue components (sends overdue alert)</li>
        </ul>
        <div style={{ marginTop: '0.5rem', fontSize: '0.7rem', fontStyle: 'italic' }}>
          Note: Each reminder/alert is sent only once to prevent spam
        </div>
      </div>
    </div>
  );
}

export default ReturnReminderChecker;