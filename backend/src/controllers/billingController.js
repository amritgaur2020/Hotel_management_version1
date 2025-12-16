const pool = require('../config/database');

// Get all billing records with proper calculations
exports.getAllBillings = async (req, res) => {
  try {
    const query = `
      SELECT 
        b.billing_id,
        b.booking_id,
        b.total_amount,
        COALESCE(b.advance_payment, 0) as advance_payment,
        COALESCE(b.remaining_amount, 0) as remaining_amount,
        b.payment_method,
        b.payment_status,
        b.created_at,
        CONCAT(g.first_name, ' ', g.last_name) as guest_name,
        r.room_number,
        bk.check_in_date,
        bk.actual_check_out_date as check_out_date,
        bk.advance_payment as booking_advance
      FROM billings b
      JOIN bookings bk ON b.booking_id = bk.booking_id
      JOIN guests g ON bk.guest_id = g.guest_id
      JOIN rooms r ON bk.room_id = r.room_id
      ORDER BY b.created_at DESC
    `;
    
    const [rows] = await pool.query(query);
    
    // Calculate proper advance and remaining amounts for old records
    const processedRows = rows.map(row => {
      let advance = parseFloat(row.advance_payment || 0);
      let remaining = parseFloat(row.remaining_amount || 0);
      
      // If advance_payment is 0 but booking has advance, use booking's advance
      if (advance === 0 && row.booking_advance > 0) {
        advance = parseFloat(row.booking_advance);
        remaining = parseFloat(row.total_amount) - advance;
      }
      
      // If remaining is still 0 and status is Pending, calculate it
      if (remaining === 0 && row.payment_status === 'Pending') {
        remaining = parseFloat(row.total_amount) - advance;
      }
      
      return {
        ...row,
        advance_payment: advance,
        remaining_amount: remaining > 0 ? remaining : 0
      };
    });
    
    res.json(processedRows);
  } catch (error) {
    console.error('Error fetching billings:', error);
    res.status(500).json({ message: 'Error fetching billing records' });
  }
};

// Get billing by ID
exports.getBillingById = async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT 
        b.*,
        CONCAT(g.first_name, ' ', g.last_name) as guest_name,
        g.email as guest_email,
        g.phone as guest_phone,
        r.room_number,
        r.room_type,
        bk.check_in_date,
        bk.actual_check_out_date,
        bk.number_of_guests,
        bk.advance_payment as booking_advance
      FROM billings b
      JOIN bookings bk ON b.booking_id = bk.booking_id
      JOIN guests g ON bk.guest_id = g.guest_id
      JOIN rooms r ON bk.room_id = r.room_id
      WHERE b.billing_id = ?
    `;
    const [rows] = await pool.query(query, [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Billing record not found' });
    }
    
    res.json(rows[0]);
  } catch (error) {
    console.error('Error fetching billing:', error);
    res.status(500).json({ message: 'Error fetching billing record' });
  }
};

// Collect remaining payment
exports.collectPayment = async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();
    
    const { billing_id } = req.params;
    const { payment_method } = req.body;

    // Get billing details
    const [billing] = await connection.query(
      `SELECT b.*, bk.advance_payment as booking_advance 
       FROM billings b 
       JOIN bookings bk ON b.booking_id = bk.booking_id
       WHERE b.billing_id = ?`,
      [billing_id]
    );

    if (billing.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Billing record not found' });
    }

    const bill = billing[0];
    
    // Calculate correct remaining amount
    let advance = parseFloat(bill.advance_payment || 0);
    if (advance === 0 && bill.booking_advance > 0) {
      advance = parseFloat(bill.booking_advance);
    }
    
    const remainingAmount = parseFloat(bill.total_amount) - advance;

    // Update billing to Paid
    await connection.query(
      `UPDATE billings 
       SET payment_status = 'Paid',
           advance_payment = ?,
           remaining_amount = 0,
           payment_method = COALESCE(?, payment_method),
           updated_at = NOW()
       WHERE billing_id = ?`,
      [advance, payment_method, billing_id]
    );

    await connection.commit();

    res.json({
      message: 'Payment collected successfully',
      billing_id: billing_id,
      amount_collected: remainingAmount > 0 ? remainingAmount : parseFloat(bill.total_amount),
      payment_status: 'Paid'
    });

  } catch (error) {
    await connection.rollback();
    console.error('Error collecting payment:', error);
    res.status(500).json({ message: 'Error collecting payment', error: error.message });
  } finally {
    connection.release();
  }
};

// Update payment status
exports.updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { payment_status } = req.body;

    if (!['Paid', 'Pending', 'Partial'].includes(payment_status)) {
      return res.status(400).json({ message: 'Invalid payment status' });
    }

    await pool.query(
      'UPDATE billings SET payment_status = ?, updated_at = NOW() WHERE billing_id = ?',
      [payment_status, id]
    );

    res.json({ message: 'Payment status updated successfully' });
  } catch (error) {
    console.error('Error updating payment status:', error);
    res.status(500).json({ message: 'Error updating payment status' });
  }
};

// Generate invoice (with proper calculations)
exports.generateInvoice = async (req, res) => {
  try {
    const { billing_id } = req.body;
    
    const query = `
      SELECT 
        b.*,
        CONCAT(g.first_name, ' ', g.last_name) as guest_name,
        g.email, g.phone, g.address,
        r.room_number, r.room_type, r.price_per_night,
        bk.check_in_date, bk.actual_check_out_date, bk.number_of_guests,
        bk.advance_payment as booking_advance
      FROM billings b
      JOIN bookings bk ON b.booking_id = bk.booking_id
      JOIN guests g ON bk.guest_id = g.guest_id
      JOIN rooms r ON bk.room_id = r.room_id
      WHERE b.billing_id = ?
    `;
    
    const [rows] = await pool.query(query, [billing_id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Billing record not found' });
    }

    const invoice = rows[0];
    
    // Calculate proper amounts
    let advance = parseFloat(invoice.advance_payment || 0);
    if (advance === 0 && invoice.booking_advance > 0) {
      advance = parseFloat(invoice.booking_advance);
    }
    
    const remaining = parseFloat(invoice.total_amount) - advance;

    res.json({
      message: 'Invoice generated successfully',
      invoice: {
        ...invoice,
        advance_payment: advance,
        remaining_amount: remaining > 0 ? remaining : 0
      }
    });
  } catch (error) {
    console.error('Error generating invoice:', error);
    res.status(500).json({ message: 'Error generating invoice' });
  }
};

// Fix old billing records (migration utility)
exports.fixOldBillings = async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();
    
    // Get all billings with 0 advance_payment
    const [billings] = await connection.query(`
      SELECT b.billing_id, b.total_amount, b.payment_status, bk.advance_payment
      FROM billings b
      JOIN bookings bk ON b.booking_id = bk.booking_id
      WHERE b.advance_payment = 0 AND bk.advance_payment > 0
    `);
    
    let updatedCount = 0;
    
    for (const bill of billings) {
      const advance = parseFloat(bill.advance_payment || 0);
      const total = parseFloat(bill.total_amount);
      const remaining = total - advance;
      
      await connection.query(
        `UPDATE billings 
         SET advance_payment = ?,
             remaining_amount = ?,
             payment_status = ?
         WHERE billing_id = ?`,
        [
          advance,
          remaining > 0 ? remaining : 0,
          remaining > 0 ? 'Pending' : 'Paid',
          bill.billing_id
        ]
      );
      
      updatedCount++;
    }
    
    await connection.commit();
    
    res.json({ 
      message: 'Old billing records fixed successfully',
      updated_count: updatedCount
    });
    
  } catch (error) {
    await connection.rollback();
    console.error('Error fixing old billings:', error);
    res.status(500).json({ message: 'Error fixing old billings' });
  } finally {
    connection.release();
  }
};
