// ============================================================
// COURSES SERVICE
// Migrated from js/pages/admin/courses-management.js
// and js/pages/admin/course-details.js
//
// Persistence: localStorage key "aiche.courses.v1"
// Backend TODO: Replace with REST API calls (/api/courses).
// ============================================================

export const COURSE_STORAGE_KEY = 'aiche.courses.v1';

export const DEFAULT_COURSE_IMAGE =
  'https://loop-media.co/wp-content/uploads/2025/01/Complete-Guide-to-Web-Development-and-Design.jpg';

export const seedCourses = [
  {
    id: 1,
    name: 'Process Safety Foundations',
    description: 'Build a strong foundation in process safety and risk awareness.',
    instructor: 'AICHE Technical Team',
    level: 'Beginner',
    duration: '6 weeks',
    students: 32,
    image: DEFAULT_COURSE_IMAGE,
  },
  {
    id: 2,
    name: 'Excel for Process Engineers',
    description: 'Use spreadsheets to analyze engineering data and solve practical problems.',
    instructor: 'AICHE Technical Team',
    level: 'Beginner',
    duration: '4 weeks',
    students: 45,
    image: DEFAULT_COURSE_IMAGE,
  },
];

export const mockCoursesById = {
  1: {
    id: 1,
    name: 'Process Safety Foundations',
    description:
      'Make safer decisions earlier. A practical course in hazard recognition, safeguards, and the language of process safety.',
    instructor: 'Eng. Youssef Khalil',
    level: 'Intermediate',
    duration: '6 hours',
    students: 32,
    certificateEnabled: true,
    parts: [
      { type: 'Lecture', title: 'Process safety mindset', status: 'Published' },
      { type: 'Lecture', title: 'Reading the process', status: 'Published' },
      { type: 'Task', title: 'Safeguards that work', status: 'Published' },
      { type: 'Quiz', title: 'Bow-tie thinking', status: 'Published' },
      { type: 'Final Exam', title: 'Final case review', status: 'Draft' },
    ],
  },
  2: {
    id: 2,
    name: 'Excel for Process Engineers',
    description:
      'Build a clean model for mass balances, scenarios, and decisions your team can trust.',
    instructor: 'Eng. Mariam Hassan',
    level: 'Open to all',
    duration: '9 hours',
    students: 45,
    certificateEnabled: false,
    parts: [
      { type: 'Lecture', title: 'Getting started with models', status: 'Published' },
      { type: 'Task', title: 'Build a mass balance sheet', status: 'Draft' },
    ],
  },
};

export function loadCourses() {
  try {
    const saved = localStorage.getItem(COURSE_STORAGE_KEY);
    if (saved !== null) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.warn('Could not load saved courses', error);
  }
  return seedCourses.map((course) => ({ ...course }));
}

export function saveCourses(courses) {
  try {
    localStorage.setItem(COURSE_STORAGE_KEY, JSON.stringify(courses));
  } catch (error) {
    console.warn('Could not save courses', error);
  }
}

export function getCourseDetailsById(courseId) {
  const numericId = Number(courseId);
  let savedCourses = [];
  try {
    savedCourses = JSON.parse(localStorage.getItem(COURSE_STORAGE_KEY) || '[]');
  } catch (error) {
    console.warn('Could not load saved courses', error);
  }

  const savedCourse = savedCourses.find((item) => Number(item.id) === numericId);
  const mockDetails = mockCoursesById[numericId];

  if (savedCourse) {
    return {
      ...(mockDetails || { parts: [], certificateEnabled: false }),
      ...savedCourse,
      parts: mockDetails?.parts || [],
    };
  }

  return mockDetails || null;
}
