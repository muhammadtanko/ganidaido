import type { User } from '../../types';

/** Demo staff accounts. In mock mode every account's password is "demo". */
export const mockUsers: User[] = [
  { id: 'usr-001', name: 'Amina Ibrahim', role: 'Administrator', email: 'admin@ecaph.org', active: true },
  { id: 'usr-002', name: 'Bello Musa', role: 'Data Entry', email: 'data@ecaph.org', active: true },
  { id: 'usr-003', name: 'Fatima Yusuf', role: 'Verifier', email: 'verifier@ecaph.org', active: true },
  { id: 'usr-004', name: 'Garba Aliyu', role: 'Approver', email: 'approver@ecaph.org', active: true },
  { id: 'usr-005', name: 'Hauwa Sani', role: 'Community Focal', email: 'focal@ecaph.org', active: true },
  { id: 'usr-006', name: 'Idris Kabir', role: 'Advocacy Lead', email: 'advocacy@ecaph.org', active: true },
];

export const MOCK_PASSWORD = 'demo';
