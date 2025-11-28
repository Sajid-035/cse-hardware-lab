// src/components/admin/AuditLogs.jsx - Enhanced with PDF Reports

import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, limit, where, Timestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';

function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [limitCount, setLimitCount] = useState(50);
  const [dateRange, setDateRange] = useState('all'); // New: Date range filter
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportType, setReportType] = useState('weekly');

  useEffect(() => {
    fetchLogs();
  }, [limitCount, dateRange]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      
      let q;
      if (dateRange === 'all') {
        q = query(
          collection(db, 'logs'),
          orderBy('timestamp', 'desc'),
          limit(limitCount)
        );
      } else {
        // Calculate date range
        const now = new Date();
        let startDate;
        
        switch(dateRange) {
          case 'today':
            startDate = new Date(now.setHours(0, 0, 0, 0));
            break;
          case 'week':
            startDate = new Date(now.setDate(now.getDate() - 7));
            break;
          case 'month':
            startDate = new Date(now.setMonth(now.getMonth() - 1));
            break;
          default:
            startDate = new Date(0);
        }
        
        q = query(
          collection(db, 'logs'),
          where('timestamp', '>=', startDate.toISOString()),
          orderBy('timestamp', 'desc'),
          limit(limitCount)
        );
      }
      
      const snapshot = await getDocs(q);
      const logsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setLogs(logsData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching logs:', error);
      setLoading(false);
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    if (timestamp && typeof timestamp.toDate === 'function') {
      const date = timestamp.toDate();
      return date.toLocaleString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    }
    try {
      const date = new Date(timestamp);
      if (isNaN(date.getTime())) return 'Invalid Date';
      return date.toLocaleString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch (e) {
      return 'Invalid Date';
    }
  };

  const getActionIcon = (action) => {
    const lowerAction = action.toLowerCase();
    if (lowerAction.includes('login')) return '🔑';
    if (lowerAction.includes('logout')) return '🚪';
    if (lowerAction.includes('add') || lowerAction.includes('create')) return '➕';
    if (lowerAction.includes('edit') || lowerAction.includes('update')) return '✏️';
    if (lowerAction.includes('delete')) return '🗑️';
    if (lowerAction.includes('approve')) return '✅';
    if (lowerAction.includes('reject')) return '❌';
    if (lowerAction.includes('return')) return '📙';
    if (lowerAction.includes('fine')) return '💰';
    if (lowerAction.includes('promotion')) return '⬆️';
    if (lowerAction.includes('borrow')) return '📦';
    return '📝';
  };

  const getActionColor = (action) => {
    const lowerAction = action.toLowerCase();
    if (lowerAction.includes('delete') || lowerAction.includes('reject')) {
      return { bg: '#f8d7da', color: '#721c24' };
    }
    if (lowerAction.includes('approve') || lowerAction.includes('add') || lowerAction.includes('create')) {
      return { bg: '#d4edda', color: '#155724' };
    }
    if (lowerAction.includes('edit') || lowerAction.includes('update')) {
      return { bg: '#fff3cd', color: '#856404' };
    }
    return { bg: '#e7f3ff', color: '#004085' };
  };

  const actionTypes = [
    'all', 'Login', 'Logout', 'Component Added', 'Component Updated', 
    'Component Deleted', 'Borrow Request Created', 'Request Approved', 
    'Request Rejected', 'Item Returned', 'Fine Added', 'Promotion Approved', 
    'Promotion Rejected'
  ];

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         log.action?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === 'all' || log.action === filter;
    return matchesSearch && matchesFilter;
  });

  // Generate PDF Report
  const generatePDFReport = () => {
    const reportTitle = `Audit Log Report - ${reportType === 'weekly' ? 'Weekly' : 'Monthly'}`;
    const reportDate = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    // Calculate statistics
    const stats = {
      total: filteredLogs.length,
      approvals: filteredLogs.filter(l => l.action?.toLowerCase().includes('approve')).length,
      updates: filteredLogs.filter(l => l.action?.toLowerCase().includes('update') || l.action?.toLowerCase().includes('edit')).length,
      deletions: filteredLogs.filter(l => l.action?.toLowerCase().includes('delete') || l.action?.toLowerCase().includes('reject')).length,
      logins: filteredLogs.filter(l => l.action?.toLowerCase().includes('login')).length,
    };

    // Create HTML for PDF
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; color: #333; }
          .header { text-align: center; margin-bottom: 30px; border-bottom: 3px solid #3498db; padding-bottom: 20px; }
          .header h1 { color: #2c3e50; margin: 0; font-size: 28px; }
          .header p { color: #7f8c8d; margin: 5px 0; }
          .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin: 30px 0; }
          .stat-card { background: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center; border-left: 4px solid #3498db; }
          .stat-value { font-size: 32px; font-weight: bold; color: #2c3e50; }
          .stat-label { font-size: 14px; color: #7f8c8d; margin-top: 5px; }
          .log-entry { background: #fff; border: 1px solid #e0e0e0; border-radius: 6px; padding: 15px; margin: 10px 0; page-break-inside: avoid; }
          .log-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
          .log-action { background: #e7f3ff; color: #004085; padding: 4px 12px; border-radius: 4px; font-size: 12px; font-weight: 600; }
          .log-time { color: #7f8c8d; font-size: 12px; }
          .log-description { font-size: 14px; color: #555; }
          .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; color: #7f8c8d; font-size: 12px; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🔧 CSE Hardware Lab</h1>
          <h2>${reportTitle}</h2>
          <p>Generated on: ${reportDate}</p>
          <p>Date Range: ${dateRange === 'all' ? 'All Time' : dateRange.charAt(0).toUpperCase() + dateRange.slice(1)}</p>
        </div>

        <div class="stats">
          <div class="stat-card">
            <div class="stat-value">${stats.total}</div>
            <div class="stat-label">Total Logs</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${stats.approvals}</div>
            <div class="stat-label">Approvals</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${stats.updates}</div>
            <div class="stat-label">Updates</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${stats.deletions}</div>
            <div class="stat-label">Deletions/Rejections</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${stats.logins}</div>
            <div class="stat-label">Login Activities</div>
          </div>
        </div>

        <h3 style="margin-top: 40px; color: #2c3e50;">Activity Log Entries</h3>
        ${filteredLogs.slice(0, 100).map((log, index) => `
          <div class="log-entry">
            <div class="log-header">
              <span class="log-action">${getActionIcon(log.action)} ${log.action}</span>
              <span class="log-time">${formatDate(log.timestamp)}</span>
            </div>
            <div class="log-description">${log.description}</div>
          </div>
        `).join('')}

        ${filteredLogs.length > 100 ? `<p style="text-align: center; color: #7f8c8d; margin-top: 20px;"><em>Showing first 100 of ${filteredLogs.length} entries. Export CSV for complete data.</em></p>` : ''}

        <div class="footer">
          <p>This is an automated report generated by CSE Hardware Lab Management System</p>
          <p>© ${new Date().getFullYear()} CSE Hardware Lab. All rights reserved.</p>
        </div>
      </body>
      </html>
    `;

    // Create and download PDF
    const printWindow = window.open('', '', 'width=800,height=600');
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  };

  // Export CSV
  const exportCSV = () => {
    const csvContent = [
      ['Timestamp', 'Action', 'Description'],
      ...filteredLogs.map(log => [
        formatDate(log.timestamp),
        log.action,
        `"${log.description.replace(/"/g, '""')}"`
      ])
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h3>Loading audit logs...</h3>
      </div>
    );
  }

  return (
    <div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1.5rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <h2 style={{ margin: 0 }}>📋 Audit Logs</h2>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => setShowReportModal(true)}>
            📄 Generate PDF Report
          </button>
          <button className="btn btn-primary" onClick={exportCSV}>
            📥 Export CSV
          </button>
          <button className="btn btn-primary" onClick={fetchLogs}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Info Banner */}
      <div className="card" style={{
        marginBottom: '1.5rem',
        backgroundColor: '#e7f3ff',
        border: '1px solid var(--accent)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '1.5rem' }}>ℹ️</span>
          <div>
            <strong style={{ color: '#000000' }}>System Activity Tracking</strong>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#1a1a1a' }}>
              All important system actions are logged here for security and transparency. 
              Showing last {limitCount} entries.
            </p>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr auto auto auto',
        gap: '1rem',
        marginBottom: '1.5rem'
      }}>
        <input
          type="text"
          className="input-field"
          placeholder="🔍 Search logs..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        
        <select
          className="input-field"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          style={{ minWidth: '200px' }}
        >
          {actionTypes.map(action => (
            <option key={action} value={action}>
              {action === 'all' ? 'All Actions' : action}
            </option>
          ))}
        </select>

        <select
          className="input-field"
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          style={{ minWidth: '150px' }}
        >
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="week">Last 7 Days</option>
          <option value="month">Last 30 Days</option>
        </select>

        <select
          className="input-field"
          value={limitCount}
          onChange={(e) => setLimitCount(parseInt(e.target.value))}
          style={{ minWidth: '150px' }}
        >
          <option value={50}>Last 50</option>
          <option value={100}>Last 100</option>
          <option value={200}>Last 200</option>
          <option value={500}>Last 500</option>
        </select>
      </div>

      {/* Summary Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--primary)' }}>
            {logs.length}
          </div>
          <div className="text-muted">Total Logs</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--success)' }}>
            {logs.filter(l => l.action?.toLowerCase().includes('approve')).length}
          </div>
          <div className="text-muted">Approvals</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--warning)' }}>
            {logs.filter(l => l.action?.toLowerCase().includes('update') || l.action?.toLowerCase().includes('edit')).length}
          </div>
          <div className="text-muted">Updates</div>
        </div>

        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--danger)' }}>
            {logs.filter(l => l.action?.toLowerCase().includes('delete') || l.action?.toLowerCase().includes('reject')).length}
          </div>
          <div className="text-muted">Deletions/Rejections</div>
        </div>
      </div>

      {/* Logs Timeline */}
      {filteredLogs.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3>No Logs Found</h3>
          <p className="text-muted">Try adjusting your search or filter.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {filteredLogs.map((log, index) => {
            const icon = getActionIcon(log.action);
            const colors = getActionColor(log.action);
            
            return (
              <div 
                key={log.id}
                className="card"
                style={{
                  padding: '1rem',
                  borderLeft: `4px solid ${colors.color}`
                }}
              >
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'auto 1fr auto',
                  gap: '1rem',
                  alignItems: 'center'
                }}>
                  <div style={{
                    fontSize: '1.5rem',
                    width: '40px',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.bg,
                    borderRadius: '50%'
                  }}>
                    {icon}
                  </div>

                  <div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      marginBottom: '0.25rem',
                      flexWrap: 'wrap'
                    }}>
                      <span style={{
                        backgroundColor: colors.bg,
                        color: colors.color,
                        padding: '0.25rem 0.75rem',
                        borderRadius: '4px',
                        fontSize: '0.875rem',
                        fontWeight: '600'
                      }}>
                        {log.action}
                      </span>
                      <span style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>
                        {formatDate(log.timestamp)}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.875rem' }}>
                      {log.description}
                    </div>
                  </div>

                  <div style={{
                    fontSize: '0.75rem',
                    color: 'var(--text-light)',
                    fontWeight: '500'
                  }}>
                    #{index + 1}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{ maxWidth: '500px', width: '90%', padding: '2rem' }}>
            <h3 style={{ marginBottom: '1.5rem' }}>Generate PDF Report</h3>
            
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                Report Type
              </label>
              <select
                className="input-field"
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
              >
                <option value="weekly">Weekly Summary</option>
                <option value="monthly">Monthly Summary</option>
              </select>
            </div>

            <div style={{
              padding: '1rem',
              backgroundColor: '#e7f3ff',
              borderRadius: '6px',
              marginBottom: '1.5rem'
            }}>
              <strong>Report will include:</strong>
              <ul style={{ margin: '0.5rem 0', paddingLeft: '1.5rem', fontSize: '0.875rem' }}>
                <li>Activity statistics</li>
                <li>Detailed log entries</li>
                <li>Time period: {dateRange === 'all' ? 'All Time' : dateRange}</li>
                <li>Total entries: {filteredLogs.length}</li>
              </ul>
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                className="btn btn-primary"
                onClick={() => {
                  generatePDFReport();
                  setShowReportModal(false);
                }}
                style={{ flex: 1 }}
              >
                📄 Generate PDF
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => setShowReportModal(false)}
                style={{ flex: 1 }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AuditLogs;