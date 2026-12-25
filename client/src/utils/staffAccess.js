export const reportsRoute = /^\/staff\/reports(?:\/(traffic-attribution|session-analytics|buyer-demographics|buyer-leads))?\/?$/;
export const staffQueue = '/staff/inquiries';
export const catalogueManagement = '/manage/catalogue';

export function staffDestination(role, search) {
  const next = new URLSearchParams(search).get('next');
  if (role === 'admin') return next === catalogueManagement ? catalogueManagement : staffQueue;
  return next === staffQueue || reportsRoute.test(next) ? next : '/staff/reports';
}
