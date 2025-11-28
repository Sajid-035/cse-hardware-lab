
import React, { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';

function ViewAnalytics() {
  const [components, setComponents] = useState([]);
  const [requests, setRequests] = useState([]);
  const [fines, setFines] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportPeriod, setReportPeriod] = useState('monthly');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      const [componentsSnap, requestsSnap, finesSnap, usersSnap] = await Promise.all([
        getDocs(collection(db, 'components')),
        getDocs(collection(db, 'borrow_requests')),
        getDocs(collection(db, 'fines')),
        getDocs(collection(db, 'users'))
      ]);
      
      setComponents(componentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setRequests(requestsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setFines(finesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setUsers(usersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching analytics data:', error);
      setLoading(false);
    }
  };

  // Calculate statistics
  const totalComponents = components.reduce((sum, c) => sum + parseInt(c.quantity_total || 0), 0);
  const availableComponents = components.reduce((sum, c) => sum + parseInt(c.quantity_available || 0), 0);
  const borrowedComponents = totalComponents - availableComponents;
  
  const pendingRequests = requests.filter(r => r.status === 'Pending').length;
  const approvedRequests = requests.filter(r => r.status === 'Approved').length;
  const returnedRequests = requests.filter(r => r.status === 'Returned').length;
  const rejectedRequests = requests.filter(r => r.status === 'Rejected').length;
  
  const totalFines = fines.reduce((sum, f) => sum + (f.fine_amount || 0), 0);
  const unpaidFines = fines.filter(f => f.status === 'Unpaid').reduce((sum, f) => sum + (f.fine_amount || 0), 0);
  
  const activeUsers = new Set(requests.map(r => r.user_id)).size;
  const studentsCount = users.filter(u => u.role === 'student').length;
  const teachersCount = users.filter(u => u.role === 'teacher').length;

  // Most borrowed components
  const componentBorrowCount = {};
  requests.forEach(r => {
    if (r.status === 'Approved' || r.status === 'Returned') {
      componentBorrowCount[r.component_name] = (componentBorrowCount[r.component_name] || 0) + 1;
    }
  });
  
  const mostBorrowed = Object.entries(componentBorrowCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  // Most active students
  const studentActivityCount = {};
  requests.forEach(r => {
    studentActivityCount[r.user_name] = (studentActivityCount[r.user_name] || 0) + 1;
  });
  
  const mostActiveStudents = Object.entries(studentActivityCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  // Components by category
  const categoryCount = {};
  components.forEach(c => {
    categoryCount[c.category] = (categoryCount[c.category] || 0) + 1;
  });

  // Generate PDF Report
  const generatePDFReport = () => {
    const reportTitle = `Analytics Report - ${reportPeriod === 'weekly' ? 'Weekly' : 'Monthly'} Summary`;
    const reportDate = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const utilizationRate = totalComponents > 0 ? ((borrowedComponents / totalComponents) * 100).toFixed(1) : 0;
    const approvalRate = (requests.length > 0 ? ((approvedRequests / requests.length) * 100).toFixed(1) : 0);
    const collectionRate = totalFines > 0 ? (((totalFines - unpaidFines) / totalFines) * 100).toFixed(1) : 0;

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
          .section { margin: 30px 0; page-break-inside: avoid; }
          .section h2 { color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; margin-bottom: 20px; }
          .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 20px 0; }
          .stat-card { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; border-radius: 8px; text-align: center; color: white; }
          .stat-value { font-size: 32px; font-weight: bold; margin-bottom: 5px; }
          .stat-label { font-size: 14px; opacity: 0.9; }
          .table-container { margin: 20px 0; }
          .table { width: 100%; border-collapse: collapse; }
          .table th { background: #34495e; color: white; padding: 12px; text-align: left; }
          .table td { padding: 10px 12px; border-bottom: 1px solid #e0e0e0; }
          .table tr:nth-child(even) { background: #f8f9fa; }
          .highlight { background: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; border-radius: 4px; margin: 15px 0; }
          .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; color: #7f8c8d; font-size: 12px; }
          .chart-placeholder { background: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center; margin: 15px 0; }
          @media print { body { padding: 20px; } .page-break { page-break-before: always; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🔧 CSE Hardware Lab</h1>
          <h2>${reportTitle}</h2>
          <p>Generated on: ${reportDate}</p>
        </div>

        <div class="section">
          <h2>📊 Executive Summary</h2>
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-value">${utilizationRate}%</div>
              <div class="stat-label">Utilization Rate</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${approvalRate}%</div>
              <div class="stat-label">Approval Rate</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${collectionRate}%</div>
              <div class="stat-label">Fine Collection Rate</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${activeUsers}</div>
              <div class="stat-label">Active Users</div>
            </div>
          </div>
        </div>

        <div class="section">
          <h2>📦 Inventory Overview</h2>
          <div class="table-container">
            <table class="table">
              <tr>
                <th>Metric</th>
                <th>Value</th>
              </tr>
              <tr>
                <td>Total Component Types</td>
                <td><strong>${components.length}</strong></td>
              </tr>
              <tr>
                <td>Total Units</td>
                <td><strong>${totalComponents}</strong></td>
              </tr>
              <tr>
                <td>Available Units</td>
                <td><strong style="color: #27ae60;">${availableComponents}</strong></td>
              </tr>
              <tr>
                <td>Currently Borrowed</td>
                <td><strong style="color: #f39c12;">${borrowedComponents}</strong></td>
              </tr>
            </table>
          </div>
        </div>

        <div class="page-break"></div>

        <div class="section">
          <h2>📋 Request Statistics</h2>
          <div class="table-container">
            <table class="table">
              <tr>
                <th>Status</th>
                <th>Count</th>
                <th>Percentage</th>
              </tr>
              <tr>
                <td>Pending</td>
                <td><strong>${pendingRequests}</strong></td>
                <td>${requests.length > 0 ? ((pendingRequests / requests.length) * 100).toFixed(1) : 0}%</td>
              </tr>
              <tr>
                <td>Approved</td>
                <td><strong style="color: #27ae60;">${approvedRequests}</strong></td>
                <td>${requests.length > 0 ? ((approvedRequests / requests.length) * 100).toFixed(1) : 0}%</td>
              </tr>
              <tr>
                <td>Returned</td>
                <td><strong style="color: #3498db;">${returnedRequests}</strong></td>
                <td>${requests.length > 0 ? ((returnedRequests / requests.length) * 100).toFixed(1) : 0}%</td>
              </tr>
              <tr>
                <td>Rejected</td>
                <td><strong style="color: #e74c3c;">${rejectedRequests}</strong></td>
                <td>${requests.length > 0 ? ((rejectedRequests / requests.length) * 100).toFixed(1) : 0}%</td>
              </tr>
            </table>
          </div>
        </div>

        <div class="section">
          <h2>🔥 Most Borrowed Components</h2>
          <div class="table-container">
            ${mostBorrowed.length > 0 ? `
              <table class="table">
                <tr>
                  <th>#</th>
                  <th>Component</th>
                  <th>Borrow Count</th>
                </tr>
                ${mostBorrowed.map(([name, count], index) => `
                  <tr>
                    <td><strong>${index + 1}</strong></td>
                    <td>${name}</td>
                    <td><strong style="color: #3498db;">${count}</strong></td>
                  </tr>
                `).join('')}
              </table>
            ` : '<p style="text-align: center; color: #7f8c8d;">No borrowing data available</p>'}
          </div>
        </div>

        <div class="page-break"></div>

        <div class="section">
          <h2>👥 Most Active Users</h2>
          <div class="table-container">
            ${mostActiveStudents.length > 0 ? `
              <table class="table">
                <tr>
                  <th>#</th>
                  <th>User</th>
                  <th>Requests</th>
                </tr>
                ${mostActiveStudents.map(([name, count], index) => `
                  <tr>
                    <td><strong>${index + 1}</strong></td>
                    <td>${name}</td>
                    <td><strong style="color: #27ae60;">${count}</strong></td>
                  </tr>
                `).join('')}
              </table>
            ` : '<p style="text-align: center; color: #7f8c8d;">No user activity data available</p>'}
          </div>
        </div>

        <div class="section">
          <h2>💰 Financial Summary</h2>
          <div class="table-container">
            <table class="table">
              <tr>
                <th>Metric</th>
                <th>Amount</th>
              </tr>
              <tr>
                <td>Total Fines Issued</td>
                <td><strong>$${totalFines.toFixed(2)}</strong></td>
              </tr>
              <tr>
                <td>Unpaid Fines</td>
                <td><strong style="color: #e74c3c;">$${unpaidFines.toFixed(2)}</strong></td>
              </tr>
              <tr>
                <td>Collected Fines</td>
                <td><strong style="color: #27ae60;">$${(totalFines - unpaidFines).toFixed(2)}</strong></td>
              </tr>
            </table>
          </div>
        </div>

        <div class="section">
          <h2>📊 User Demographics</h2>
          <div class="table-container">
            <table class="table">
              <tr>
                <th>User Type</th>
                <th>Count</th>
              </tr>
              <tr>
                <td>Students</td>
                <td><strong>${studentsCount}</strong></td>
              </tr>
              <tr>
                <td>Teachers</td>
                <td><strong>${teachersCount}</strong></td>
              </tr>
              <tr>
                <td>Total Users</td>
                <td><strong style="color: #3498db;">${users.length}</strong></td>
              </tr>
            </table>
          </div>
        </div>

        <div class="highlight">
          <strong>📈 Key Insights:</strong>
          <ul style="margin: 10px 0; padding-left: 20px;">
            <li>System utilization is at ${utilizationRate}%</li>
            <li>${approvedRequests} requests have been approved with ${approvalRate}% approval rate</li>
            <li>${activeUsers} unique users are actively using the system</li>
            <li>Fine collection rate is ${collectionRate}%</li>
          </ul>
        </div>

        <div class="footer">
          <p>This is an automated report generated by CSE Hardware Lab Management System</p>
          <p>© ${new Date().getFullYear()} CSE Hardware Lab. All rights reserved.</p>
        </div>
      </body>
      </html>
    `;

    const printWindow = window.open('', '', 'width=800,height=600');
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  };

  // Export to CSV
  const exportToCSV = () => {
    const csvContent = [
      ['Metric', 'Value'],
      ['Total Components', totalComponents],
      ['Available Components', availableComponents],
      ['Borrowed Components', borrowedComponents],
      ['Pending Requests', pendingRequests],
      ['Approved Requests', approvedRequests],
      ['Returned Requests', returnedRequests],
      ['Rejected Requests', rejectedRequests],
      ['Total Fines', `$${totalFines.toFixed(2)}`],
      ['Unpaid Fines', `$${unpaidFines.toFixed(2)}`],
      ['Active Users', activeUsers],
      ['Total Students', studentsCount],
      ['Total Teachers', teachersCount]
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics_summary_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h3>Loading analytics...</h3>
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
        <h2 style={{ margin: 0 }}>📊 System Analytics</h2>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => setShowReportModal(true)}>
            📄 Generate PDF Report
          </button>
          <button className="btn btn-secondary" onClick={exportToCSV}>
            📥 Export CSV
          </button>
          <button className="btn btn-secondary" onClick={fetchData}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Overview Stats */}
      <h3 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>System Overview</h3>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--primary)' }}>
            {components.length}
          </div>
          <div className="text-muted">Component Types</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--success)' }}>
            {availableComponents}
          </div>
          <div className="text-muted">Available Units</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--warning)' }}>
            {borrowedComponents}
          </div>
          <div className="text-muted">Borrowed Units</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--accent)' }}>
            {requests.length}
          </div>
          <div className="text-muted">Total Requests</div>
        </div>

        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: '#6f42c1' }}>
            {users.length}
          </div>
          <div className="text-muted">Total Users</div>
        </div>
      </div>

      {/* Request Stats */}
      <h3 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>Request Statistics</h3>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: '#856404' }}>
            {pendingRequests}
          </div>
          <div className="text-muted">Pending</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--success)' }}>
            {approvedRequests}
          </div>
          <div className="text-muted">Approved</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: '#17a2b8' }}>
            {returnedRequests}
          </div>
          <div className="text-muted">Returned</div>
        </div>

        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--danger)' }}>
            {rejectedRequests}
          </div>
          <div className="text-muted">Rejected</div>
        </div>
      </div>

      {/* Financial Stats */}
      <h3 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>Financial Overview</h3>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--primary)' }}>
            ${totalFines.toFixed(2)}
          </div>
          <div className="text-muted">Total Fines</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--danger)' }}>
            ${unpaidFines.toFixed(2)}
          </div>
          <div className="text-muted">Unpaid Fines</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--success)' }}>
            ${(totalFines - unpaidFines).toFixed(2)}
          </div>
          <div className="text-muted">Paid Fines</div>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '1.5rem',
        marginBottom: '2rem'
      }}>
        {/* Most Borrowed Components */}
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>
            🔥 Most Borrowed Components
          </h3>
          {mostBorrowed.length === 0 ? (
            <p className="text-muted" style={{ textAlign: 'center', padding: '2rem 0' }}>
              No data available
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {mostBorrowed.map(([name, count], index) => (
                <div key={name} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.75rem',
                  backgroundColor: 'var(--background)',
                  borderRadius: 'var(--radius-sm)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--accent)',
                      color: 'var(--white)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.875rem',
                      fontWeight: '600'
                    }}>
                      {index + 1}
                    </span>
                    <span style={{ fontWeight: '500' }}>{name}</span>
                  </div>
                  <span style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--white)',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '4px',
                    fontSize: '0.875rem',
                    fontWeight: '600'
                  }}>
                    {count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Most Active Students */}
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>
            👥 Most Active Students
          </h3>
          {mostActiveStudents.length === 0 ? (
            <p className="text-muted" style={{ textAlign: 'center', padding: '2rem 0' }}>
              No data available
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {mostActiveStudents.map(([name, count], index) => (
                <div key={name} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.75rem',
                  backgroundColor: 'var(--background)',
                  borderRadius: 'var(--radius-sm)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--success)',
                      color: 'var(--white)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.875rem',
                      fontWeight: '600'
                    }}>
                      {index + 1}
                    </span>
                    <span style={{ fontWeight: '500' }}>{name}</span>
                  </div>
                  <span style={{
                    backgroundColor: 'var(--success)',
                    color: 'var(--white)',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '4px',
                    fontSize: '0.875rem',
                    fontWeight: '600'
                  }}>
                    {count} requests
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Components by Category */}
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>
            📦 Components by Category
          </h3>
          {Object.keys(categoryCount).length === 0 ? (
            <p className="text-muted" style={{ textAlign: 'center', padding: '2rem 0' }}>
              No data available
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {Object.entries(categoryCount).map(([category, count]) => (
                <div key={category} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.75rem',
                  backgroundColor: 'var(--background)',
                  borderRadius: 'var(--radius-sm)'
                }}>
                  <span style={{ fontWeight: '500' }}>{category}</span>
                  <span style={{
                    backgroundColor: 'var(--primary)',
                    color: 'var(--white)',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '4px',
                    fontSize: '0.875rem',
                    fontWeight: '600'
                  }}>
                    {count} types
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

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
            <h3 style={{ marginBottom: '1.5rem' }}>Generate Analytics Report</h3>
            
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                Report Period
              </label>
              <select
                className="input-field"
                value={reportPeriod}
                onChange={(e) => setReportPeriod(e.target.value)}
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
                <li>System overview & utilization rates</li>
                <li>Request statistics & trends</li>
                <li>Financial summary</li>
                <li>Most borrowed components</li>
                <li>Most active users</li>
                <li>Component categories breakdown</li>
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

export default ViewAnalytics;