import {
  ClipboardList,
  FlaskConical,
  LayoutDashboard,
  ShieldCheck,
  UsersRound
} from 'lucide-react';

const administratorRoles = ['owner', 'admin'];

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
  locale: 'en-IN',
  currency: 'INR',
  navigation: [
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/patients', label: 'Patients', icon: UsersRound },
    { to: '/orders', label: 'Lab orders', icon: ClipboardList },
    { to: '/tests', label: 'Test catalog', icon: FlaskConical },
    { to: '/team', label: 'Team access', icon: ShieldCheck, roles: administratorRoles }
  ],
  orderStatuses: {
    registered: { label: 'Registered', tone: 'sand' },
    collected: { label: 'Collected', tone: 'blue' },
    processing: { label: 'Processing', tone: 'violet' },
    completed: { label: 'Completed', tone: 'green' },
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
    teamManage: administratorRoles
  }
};

export function formatCurrency(value) {
  return new Intl.NumberFormat(uiConfig.locale, {
    style: 'currency',
    currency: uiConfig.currency,
    maximumFractionDigits: 0
  }).format(Number(value || 0));
}

export function formatDate(value, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(uiConfig.locale, options).format(new Date(value));
}

export function formatDateTime(value) {
  return formatDate(value, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}
