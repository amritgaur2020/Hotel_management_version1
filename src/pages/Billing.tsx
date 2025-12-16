import React, { useEffect, useState } from 'react';
import { authFetch } from '../utils/auth';

const API_BASE_URL = 'http://localhost:3001/api';

interface BillingRecord {
  billing_id: number;
  booking_id: number;
  guest_name: string;
  room_number: string;
  check_in_date: string;
  check_out_date: string;
  total_amount: number;
  advance_payment: number;
  remaining_amount: number;
  payment_method: string;
  payment_status: string;
  created_at: string;
}

interface BillingStats {
  total_bills: number;
  total_revenue: number;
  paid_amount: number;
  pending_amount: number;
}

const Billing: React.FC = () => {
  const [billings, setBillings] = useState<BillingRecord[]>([]);
  const [filteredBillings, setFilteredBillings] = useState<BillingRecord[]>([]);
  const [stats, setStats] = useState<BillingStats>({
    total_bills: 0,
    total_revenue: 0,
    paid_amount: 0,
    pending_amount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('All Status');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetchBillings();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [billings, searchTerm, paymentStatus, startDate, endDate]);

  const fetchBillings = async () => {
    try {
      setLoading(true);
      const response = await authFetch(`${API_BASE_URL}/billing`);
      
      if (response.ok) {
        const data = await response.json();
        setBillings(data);
        calculateStats(data);
      } else {
        setBillings([]);
      }
    } catch (err) {
      console.error('Error fetching billings:', err);
      setBillings([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data: BillingRecord[]) => {
    const total_bills = data.length;
    const total_revenue = data.reduce((sum, bill) => sum + Number(bill.total_amount || 0), 0);
    
    // Paid amount = sum of all bills marked as "Paid"
    const paid_amount = data
      .filter(bill => bill.payment_status === 'Paid')
      .reduce((sum, bill) => sum + Number(bill.total_amount || 0), 0);
    
    // Pending amount = sum of remaining_amount for all "Pending" bills
    const pending_amount = data
      .filter(bill => bill.payment_status === 'Pending')
      .reduce((sum, bill) => {
        const remaining = Number(bill.remaining_amount || 0);
        // If remaining is 0, use total (for old records)
        return sum + (remaining > 0 ? remaining : Number(bill.total_amount || 0));
      }, 0);

    setStats({ total_bills, total_revenue, paid_amount, pending_amount });
  };

  const applyFilters = () => {
    let filtered = [...billings];

    if (searchTerm.trim()) {
      filtered = filtered.filter(
        bill =>
          bill.guest_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          bill.room_number?.toString().includes(searchTerm) ||
          bill.billing_id?.toString().includes(searchTerm)
      );
    }

    if (paymentStatus !== 'All Status') {
      filtered = filtered.filter(bill => bill.payment_status === paymentStatus);
    }

    if (startDate) {
      filtered = filtered.filter(bill => new Date(bill.created_at) >= new Date(startDate));
    }
    if (endDate) {
      filtered = filtered.filter(bill => new Date(bill.created_at) <= new Date(endDate + 'T23:59:59'));
    }

    setFilteredBillings(filtered);
  };

  const downloadInvoice = async (billingId: number) => {
    try {
      const response = await authFetch(`${API_BASE_URL}/billing/invoice`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ billing_id: billingId })
      });

      if (response.ok) {
        const data = await response.json();
        const inv = data.invoice;
        alert(`✅ Invoice Generated!\n\nBill #${billingId}\nGuest: ${inv.guest_name}\nRoom: ${inv.room_number}\n\nTotal Amount: ₹${Number(inv.total_amount).toFixed(2)}\nAdvance Paid: ₹${Number(inv.advance_payment).toFixed(2)}\nBalance Due: ₹${Number(inv.remaining_amount).toFixed(2)}\n\nStatus: ${inv.payment_status}`);
      }
    } catch (err) {
      console.error('Error generating invoice:', err);
      alert('❌ Error generating invoice');
    }
  };

  const collectPayment = async (billingId: number, remainingAmount: number) => {
    const paymentMethod = prompt(`Collect Remaining Payment\n\nAmount Due: ₹${remainingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}\n\nPayment Method (Cash/Card/UPI):`, 'Cash');
    
    if (!paymentMethod) return;
    
    try {
      const response = await authFetch(`${API_BASE_URL}/billing/${billingId}/collect-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payment_method: paymentMethod })
      });

      if (response.ok) {
        const data = await response.json();
        alert(`✅ Payment Collected Successfully!\n\nBill ID: #${billingId}\nAmount Collected: ₹${Number(data.amount_collected).toFixed(2)}\nPayment Method: ${paymentMethod}\n\nStatus: Paid ✅`);
        fetchBillings(); // Refresh the list
      } else {
        const error = await response.json();
        alert(`❌ Error: ${error.message}`);
      }
    } catch (err) {
      console.error('Error collecting payment:', err);
      alert('❌ Network error');
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <div style={{ fontSize: '2em', marginBottom: '1rem' }}>⏳</div>
        <h2 style={{ color: '#2c3e50' }}>Loading billing records...</h2>
      </div>
    );
  }

  return (
    <div style={{ padding: '1.5rem', backgroundColor: '#f5f7fa', minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ margin: 0, fontSize: '2em', color: '#2c3e50' }}>💰 Billing & Invoices</h1>
        <div style={{ fontSize: '0.9em', color: '#7f8c8d' }}>
          Total Records: <strong>{billings.length}</strong>
        </div>
      </div>

      {/* Stats Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', 
        gap: '1.5rem', 
        marginBottom: '2rem' 
      }}>
        <div style={{
          backgroundColor: '#fff',
          padding: '1.5rem',
          borderRadius: '12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          border: '1px solid #e8ecef'
        }}>
          <div style={{ fontSize: '0.85em', color: '#7f8c8d', marginBottom: '0.5rem', fontWeight: '500' }}>
            📋 Total Bills
          </div>
          <div style={{ fontSize: '2.5em', fontWeight: 'bold', color: '#3498db' }}>
            {stats.total_bills}
          </div>
        </div>

        <div style={{
          backgroundColor: '#fff',
          padding: '1.5rem',
          borderRadius: '12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          border: '1px solid #e8ecef'
        }}>
          <div style={{ fontSize: '0.85em', color: '#7f8c8d', marginBottom: '0.5rem', fontWeight: '500' }}>
            💵 Total Revenue
          </div>
          <div style={{ fontSize: '1.8em', fontWeight: 'bold', color: '#2ecc71' }}>
            ₹{stats.total_revenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div style={{
          backgroundColor: '#fff',
          padding: '1.5rem',
          borderRadius: '12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          border: '1px solid #e8ecef'
        }}>
          <div style={{ fontSize: '0.85em', color: '#7f8c8d', marginBottom: '0.5rem', fontWeight: '500' }}>
            ✅ Paid Amount
          </div>
          <div style={{ fontSize: '1.8em', fontWeight: 'bold', color: '#27ae60' }}>
            ₹{stats.paid_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div style={{
          backgroundColor: '#fff',
          padding: '1.5rem',
          borderRadius: '12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          border: '1px solid #e8ecef'
        }}>
          <div style={{ fontSize: '0.85em', color: '#7f8c8d', marginBottom: '0.5rem', fontWeight: '500' }}>
            ⏳ Pending Amount
          </div>
          <div style={{ fontSize: '1.8em', fontWeight: 'bold', color: '#e74c3c' }}>
            ₹{stats.pending_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div style={{
        backgroundColor: '#fff',
        padding: '1.5rem',
        borderRadius: '12px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        marginBottom: '1.5rem'
      }}>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
          gap: '1rem',
          marginBottom: '1.5rem'
        }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9em', fontWeight: '500', color: '#2c3e50' }}>
              🔍 Search:
            </label>
            <input
              type="text"
              placeholder="Guest, Room, or Bill ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.6rem',
                border: '1px solid #ddd',
                borderRadius: '6px',
                fontSize: '0.95em'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9em', fontWeight: '500', color: '#2c3e50' }}>
              💳 Payment Status:
            </label>
            <select 
              value={paymentStatus} 
              onChange={(e) => setPaymentStatus(e.target.value)}
              style={{
                width: '100%',
                padding: '0.6rem',
                border: '1px solid #ddd',
                borderRadius: '6px',
                fontSize: '0.95em'
              }}
            >
              <option value="All Status">All Status</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9em', fontWeight: '500', color: '#2c3e50' }}>
              📅 Start Date:
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              style={{
                width: '100%',
                padding: '0.6rem',
                border: '1px solid #ddd',
                borderRadius: '6px',
                fontSize: '0.95em'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9em', fontWeight: '500', color: '#2c3e50' }}>
              📅 End Date:
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              style={{
                width: '100%',
                padding: '0.6rem',
                border: '1px solid #ddd',
                borderRadius: '6px',
                fontSize: '0.95em'
              }}
            />
          </div>
        </div>

        {/* Billing Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            backgroundColor: '#fff'
          }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                <th style={tableHeaderStyle}>BILL ID</th>
                <th style={tableHeaderStyle}>DATE</th>
                <th style={tableHeaderStyle}>GUEST NAME</th>
                <th style={tableHeaderStyle}>ROOM</th>
                <th style={tableHeaderStyle}>CHECK-IN</th>
                <th style={tableHeaderStyle}>CHECK-OUT</th>
                <th style={tableHeaderStyle}>AMOUNT BREAKDOWN</th>
                <th style={tableHeaderStyle}>PAYMENT METHOD</th>
                <th style={tableHeaderStyle}>STATUS</th>
                <th style={tableHeaderStyle}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredBillings.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ padding: '3rem', textAlign: 'center', color: '#7f8c8d' }}>
                    <div style={{ fontSize: '3em', marginBottom: '0.5rem' }}>📭</div>
                    <div style={{ fontSize: '1.1em' }}>No billing records found</div>
                  </td>
                </tr>
              ) : (
                filteredBillings.map((bill) => {
                  const advancePaid = Number(bill.advance_payment || 0);
                  const remaining = Number(bill.remaining_amount || 0);
                  const total = Number(bill.total_amount || 0);
                  
                  // For old records with 0 advance, calculate from total
                  const displayAdvance = advancePaid;
                  const displayRemaining = remaining > 0 ? remaining : (bill.payment_status === 'Pending' ? total : 0);
                  
                  return (
                    <tr key={bill.billing_id} style={{ borderBottom: '1px solid #e8ecef' }}>
                      <td style={tableCellStyle}>
                        <strong>#{bill.billing_id}</strong>
                      </td>
                      <td style={tableCellStyle}>{new Date(bill.created_at).toLocaleDateString('en-IN')}</td>
                      <td style={tableCellStyle}>
                        <strong>{bill.guest_name}</strong>
                      </td>
                      <td style={tableCellStyle}>
                        <span style={{ 
                          backgroundColor: '#e3f2fd', 
                          padding: '0.25rem 0.5rem', 
                          borderRadius: '4px',
                          fontWeight: '600',
                          color: '#1976d2'
                        }}>
                          Room {bill.room_number}
                        </span>
                      </td>
                      <td style={tableCellStyle}>{new Date(bill.check_in_date).toLocaleDateString('en-IN')}</td>
                      <td style={tableCellStyle}>{new Date(bill.check_out_date).toLocaleDateString('en-IN')}</td>
                      <td style={tableCellStyle}>
                        <div style={{ fontSize: '0.9em' }}>
                          <div style={{ fontWeight: '700', color: '#2c3e50', fontSize: '1.1em', marginBottom: '0.35rem' }}>
                            Total: ₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </div>
                          {displayAdvance > 0 && (
                            <div style={{ color: '#27ae60', marginBottom: '0.25rem' }}>
                              ✓ Advance: ₹{displayAdvance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </div>
                          )}
                          {displayRemaining > 0 && (
                            <div style={{ color: '#e74c3c', fontWeight: '600' }}>
                              ⚠ Balance: ₹{displayRemaining.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </div>
                          )}
                        </div>
                      </td>
                      <td style={{ ...tableCellStyle, textTransform: 'capitalize' }}>
                        <span style={{ fontSize: '0.9em' }}>{bill.payment_method || 'Cash'}</span>
                      </td>
                      <td style={tableCellStyle}>
                        <span style={{
                          padding: '0.4rem 0.85rem',
                          borderRadius: '20px',
                          fontSize: '0.85em',
                          fontWeight: '600',
                          backgroundColor: bill.payment_status === 'Paid' ? '#d4edda' : '#fff3cd',
                          color: bill.payment_status === 'Paid' ? '#155724' : '#856404',
                          display: 'inline-block'
                        }}>
                          {bill.payment_status === 'Paid' ? '✅ Paid' : '⏳ Pending'}
                        </span>
                      </td>
                      <td style={tableCellStyle}>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => downloadInvoice(bill.billing_id)}
                            style={{
                              backgroundColor: '#3498db',
                              color: 'white',
                              padding: '0.5rem 1rem',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontSize: '0.9em',
                              fontWeight: '500',
                              transition: 'all 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#2980b9'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#3498db'}
                          >
                            📄 Invoice
                          </button>
                          
                          {bill.payment_status === 'Pending' && displayRemaining > 0 && (
                            <button
                              onClick={() => collectPayment(bill.billing_id, displayRemaining)}
                              style={{
                                backgroundColor: '#27ae60',
                                color: 'white',
                                padding: '0.5rem 1rem',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '0.9em',
                                fontWeight: '500',
                                transition: 'all 0.2s',
                                whiteSpace: 'nowrap'
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#229954'}
                              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#27ae60'}
                            >
                              💰 Collect ₹{displayRemaining.toLocaleString('en-IN')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const tableHeaderStyle: React.CSSProperties = {
  padding: '1rem',
  textAlign: 'left',
  fontSize: '0.8em',
  fontWeight: '600',
  color: '#495057',
  textTransform: 'uppercase',
  letterSpacing: '0.5px'
};

const tableCellStyle: React.CSSProperties = {
  padding: '1rem',
  fontSize: '0.95em',
  color: '#2c3e50',
  verticalAlign: 'top'
};

export default Billing;
