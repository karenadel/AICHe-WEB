// ============================================================
// WORKSHOPS SERVICE
// Migrated from js/pages/admin/workshops-management.js
// and js/pages/admin/workshop-management-details.js
//
// Persistence: localStorage key "aiche.workshops.v1"
// Backend TODO: Replace with REST API calls (/api/workshops).
// ============================================================

export const WORKSHOP_STORAGE_KEY = 'aiche.workshops.v1';

export const DEFAULT_WORKSHOP_IMAGE =
  'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1000&q=80';

export const seedWorkshops = [
  {
    id: 1,
    name: 'Leadership',
    description: 'Build the skills to guide a team through ambiguity and change.',
    instructor: 'Eng. Sara Adel',
    sessions: 2,
    certificateEnabled: true,
    image: DEFAULT_WORKSHOP_IMAGE,
  },
  {
    id: 2,
    name: 'Communication',
    description: 'Turn a technical answer into a story a mixed room can follow.',
    instructor: 'Eng. Omar Nabil',
    sessions: 1,
    certificateEnabled: true,
    image: DEFAULT_WORKSHOP_IMAGE,
  },
  {
    id: 3,
    name: 'Technical Presentation Studio',
    description: 'Peer studio for refining technical talks.',
    instructor: 'Eng. Nour El-Sayed',
    sessions: 2,
    certificateEnabled: true,
    image: DEFAULT_WORKSHOP_IMAGE,
  },
];

export const mockWorkshopsById = {
  1: {
    id: 1,
    name: 'Leadership',
    description: 'Build the skills to guide a team through ambiguity and change.',
    instructor: 'Eng. Sara Adel',
    sessions: [
      {
        id: 101,
        title: 'Foundations of Leadership',
        description: 'Core leadership styles and when to use them.',
        date: '2026-09-22',
        time: '18:00',
        mode: 'In-person',
        location: 'AICHE Cairo HQ',
        materials: '',
      },
      {
        id: 102,
        title: 'Leading Under Pressure',
        description: 'Decision-making in high-stakes moments.',
        date: '2026-09-29',
        time: '18:00',
        mode: 'Online',
        location: 'Zoom',
        materials: '',
      },
    ],
    certificateEnabled: true,
  },
  2: {
    id: 2,
    name: 'Communication',
    description: 'Turn a technical answer into a story a mixed room can follow.',
    instructor: 'Eng. Omar Nabil',
    sessions: [
      {
        id: 201,
        title: 'Technical Presentation Studio',
        description: 'Structuring a talk for a non-technical audience.',
        date: '2026-10-05',
        time: '17:00',
        mode: 'In-person',
        location: 'AICHE Cairo HQ',
        materials: '',
      },
    ],
    certificateEnabled: true,
  },
  3: {
    id: 3,
    name: 'Technical Presentation Studio',
    description: 'Peer studio for refining technical talks.',
    instructor: 'Eng. Nour El-Sayed',
    sessions: [
      {
        id: 301,
        title: 'Session 1: Draft & Feedback',
        description: 'Bring a draft, get peer feedback.',
        date: '2026-10-12',
        time: '17:00',
        mode: 'In-person',
        location: 'AICHE Cairo HQ',
        materials: '',
      },
      {
        id: 302,
        title: 'Session 2: Final Run-through',
        description: 'Full run-through before showcase.',
        date: '2026-10-19',
        time: '17:00',
        mode: 'Online',
        location: 'Zoom',
        materials: '',
      },
    ],
    certificateEnabled: true,
  },
};

export function loadWorkshops() {
  try {
    const saved = localStorage.getItem(WORKSHOP_STORAGE_KEY);
    if (saved !== null) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.warn('Could not load saved workshops', error);
  }
  return seedWorkshops.map((workshop) => ({ ...workshop }));
}

export function saveWorkshops(workshops) {
  try {
    localStorage.setItem(WORKSHOP_STORAGE_KEY, JSON.stringify(workshops));
  } catch (error) {
    console.warn('Could not save workshops', error);
  }
}

export function getWorkshopDetailsById(workshopId) {
  const numericId = Number(workshopId);
  let savedWorkshops = [];
  try {
    savedWorkshops = JSON.parse(localStorage.getItem(WORKSHOP_STORAGE_KEY) || '[]');
  } catch (error) {
    console.warn('Could not load saved workshops', error);
  }

  const savedWorkshop = savedWorkshops.find((item) => Number(item.id) === numericId);
  const existingWorkshop = mockWorkshopsById[numericId];

  if (!savedWorkshop) {
    return existingWorkshop ? { ...existingWorkshop, sessions: [...existingWorkshop.sessions] } : null;
  }

  return {
    ...(existingWorkshop || { sessions: [], certificateEnabled: true }),
    ...savedWorkshop,
    sessions: Array.isArray(savedWorkshop.sessionsList)
      ? savedWorkshop.sessionsList
      : Array.isArray(existingWorkshop?.sessions)
        ? [...existingWorkshop.sessions]
        : [],
  };
}
