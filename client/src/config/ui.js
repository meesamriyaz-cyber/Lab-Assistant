import {
  ClipboardList,
  ClipboardCheck,
  BadgeCheck,
  FlaskConical,
  LayoutDashboard,
  History,
  ReceiptText,
  ShieldCheck,
  UsersRound
} from 'lucide-react';

const administratorRoles = ['owner', 'admin'];
const resultRoles = ['owner', 'admin', 'lab_technician', 'doctor'];

export const uiConfig = {
  brand: {
    name: 'Kashmir Diagnostic Lab',
    shortName: 'KDL',
    descriptor: 'Diagnostic laboratory',
    tagline: 'Precision, with a human touch.',
    visuals: {
      landscapeImage: '/images/kashmir-dal-lake.jpg',
      landscapeAlt: 'Dal Lake, a carved Kashmiri houseboat, and the Himalayan foothills at dawn',
      landscapeLabel: 'DAL LAKE · SRINAGAR'
    }
  },
  demoLogin: {
    eyebrow: 'LOCAL DEMO DATA',
    description: 'Choose a seeded staff role. Use SEED_DEMO_PASSWORD from the project root .env.',
    accounts: [
      { key: 'owner', label: 'Owner' },
      { key: 'reception', label: 'Reception' },
      { key: 'technician', label: 'Technician' },
      { key: 'reviewer', label: 'Reviewer' }
    ]
  },
  locale: 'en-IN',
  currency: 'INR',
  navigation: [
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/patients', label: 'Patients', icon: UsersRound },
    { to: '/orders', label: 'Lab orders', icon: ClipboardList },
    { to: '/results', label: 'Result workbench', icon: ClipboardCheck, roles: ['owner', 'admin', 'lab_technician', 'doctor'] },
    { to: '/quality', label: 'Quality control', icon: BadgeCheck, roles: ['owner', 'admin', 'lab_technician', 'doctor'] },
    { to: '/billing', label: 'Billing', icon: ReceiptText, roles: ['owner', 'admin', 'receptionist', 'cashier'] },
    { to: '/audit', label: 'Audit history', icon: History, roles: administratorRoles },
    { to: '/tests', label: 'Test catalog', icon: FlaskConical },
    { to: '/team', label: 'Team access', icon: ShieldCheck, roles: administratorRoles }
  ],
  orderStatuses: {
    pending: { label: 'Pending', tone: 'sand' },
    registered: { label: 'Registered', tone: 'sand' },
    collected: { label: 'Collected', tone: 'blue' },
    received: { label: 'Received', tone: 'blue' },
    rejected: { label: 'Rejected', tone: 'red' },
    processing: { label: 'Processing', tone: 'violet' },
    awaiting_review: { label: 'Awaiting review', tone: 'sand' },
    completed: { label: 'Completed', tone: 'green' },
    passed: { label: 'Passed', tone: 'green' },
    failed: { label: 'Failed', tone: 'red' },
    pending_review: { label: 'Pending review', tone: 'sand' },
    pending: { label: 'Pending review', tone: 'sand' },
    approved: { label: 'Approved', tone: 'green' },
    accepted: { label: 'Accepted', tone: 'green' },
    rejected: { label: 'Rejected', tone: 'red' },
    retired: { label: 'Retired', tone: 'neutral' },
    unpaid: { label: 'Unpaid', tone: 'sand' },
    partial: { label: 'Part paid', tone: 'blue' },
    paid: { label: 'Paid', tone: 'green' },
    void: { label: 'Void', tone: 'red' },
    cancelled: { label: 'Cancelled', tone: 'red' }
  },
  roles: {
    owner: 'Owner',
    admin: 'Administrator',
    receptionist: 'Receptionist',
    lab_technician: 'Lab technician',
    doctor: 'Doctor',
    cashier: 'Cashier'
  },
  permissions: {
    patientCreate: ['owner', 'admin', 'receptionist'],
    orderCreate: ['owner', 'admin', 'receptionist', 'doctor'],
    orderStatus: ['owner', 'admin', 'receptionist', 'lab_technician', 'doctor'],
    testManage: ['owner', 'admin'],
    resultEnter: resultRoles,
    resultFinalize: ['owner', 'admin', 'doctor'],
    reportRead: ['owner', 'admin', 'receptionist', 'lab_technician', 'doctor'],
    reportCorrect: ['owner', 'admin', 'doctor'],
    qualityManage: ['owner', 'admin', 'lab_technician'],
    qualityRead: ['owner', 'admin', 'lab_technician', 'doctor'],
    qualityReview: ['owner', 'admin', 'doctor'],
    billingRead: ['owner', 'admin', 'receptionist', 'cashier'],
    billingManage: ['owner', 'admin', 'cashier'],
    billingReverse: ['owner', 'admin'],
    auditRead: administratorRoles,
    teamManage: administratorRoles
  }
};

export function formatCurrency(value) {
  return new Intl.NumberFormat(uiConfig.locale, {
    style: 'currency',
    currency: uiConfig.currency,
    maximumFractionDigits: 2
  }).format(Number(value || 0));
}

export function formatDate(value, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(uiConfig.locale, options).format(new Date(value));
}

export function formatDateTime(value) {
  return formatDate(value, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}
