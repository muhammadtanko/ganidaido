import type { PublicMessage } from '../../types';

/** Fictional messages from the public site. The contacts are placeholders. */
export const mockPublicMessages: PublicMessage[] = [
  {
    id: 'MSG-DEMO1', name: 'Demo Resident A', phone: '08000000001', email: '', lga: 'Chikun',
    projectId: 'GDI-EDU-001', projectName: 'Renovation of Doka Primary School',
    message: 'The new roof is on but two classrooms still have no windows.',
    status: 'Handled', handledBy: 'Bello Musa', handledAt: '2024-10-22T15:00:00Z', createdAt: '2024-10-22T09:00:00Z',
  },
  {
    id: 'MSG-DEMO2', name: 'Demo Resident B', phone: '', email: 'resident2@example.test', lga: 'Kachia',
    projectId: 'GDI-EDU-002', projectName: 'Construction of Girls Secondary School – Kachia',
    message: 'Work has been quiet at the site for two weeks. Can someone check?',
    status: 'New', createdAt: '2024-10-29T09:00:00Z',
  },
  {
    id: 'MSG-DEMO3', name: 'Demo Resident C', phone: '08000000003', email: '', lga: 'Igabi',
    projectId: 'GDI-HLT-001', projectName: 'Upgrade of Igabi Primary Health Centre',
    message: 'Staff at the health centre were helpful, but the waiting area has no seats.',
    status: 'Handled', handledBy: 'Fatima Yusuf', handledAt: '2024-11-04T15:00:00Z', createdAt: '2024-11-04T09:00:00Z',
  },
  {
    id: 'MSG-DEMO4', name: 'Demo Resident D', phone: '', email: 'resident4@example.test', lga: 'Ikara',
    projectId: 'GDI-ENV-001', projectName: 'Rehabilitation of Ikara Town Drainage System',
    message: 'Water still collects near the market whenever it rains.',
    status: 'New', createdAt: '2024-11-09T09:00:00Z',
  },
  {
    id: 'MSG-DEMO5', name: 'Demo Resident E', phone: '08000000005', email: '', lga: 'Soba',
    otherProject: 'Maigana township road',
    message: 'The road to the market has large potholes and vehicles avoid it.',
    status: 'New', createdAt: '2024-11-13T09:00:00Z',
  },
  {
    id: 'MSG-DEMO6', name: 'Demo Resident F', phone: '', email: 'resident6@example.test', lga: 'Kaduna South',
    otherProject: 'Street lights on the main road',
    message: 'Most of the street lights have stopped working and the area is dark at night.',
    status: 'New', createdAt: '2024-11-19T09:00:00Z',
  },
];
