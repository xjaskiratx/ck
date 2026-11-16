import Inquiry from '../models/Inquiry.js';

export const createInquiry = async (req, res) => {
  try {
    const { buyer, items } = req.body;
    if (!buyer || !buyer.name || !buyer.email) {
      return res.status(400).json({ message: 'Buyer name and corporate email are required.' });
    }

    if (Inquiry.db?.readyState === 1) {
      const newInquiry = await Inquiry.create({ buyer, items });
      return res.status(201).json({ message: 'Inquiry submitted successfully', inquiry: newInquiry });
    }

    // Fallback log
    console.log('[MERN Server] Wholesale Inquiry Received:', { buyer, itemCount: items?.length });
    res.status(201).json({ message: 'Inquiry received (Mock Mode)', inquiryId: 'INQ-' + Date.now() });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
