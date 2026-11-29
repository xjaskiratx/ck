export const INQUIRY_STATUS = {
  pending: 'Pending review',
  reviewed: 'Reviewed',
  quoted: 'Quote ready',
  samples_dispatched: 'Samples dispatched',
};

export const inquiryDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' });
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
export const formatQuoteTotal = (paise) => currency.format(paise / 100);
