// ============================================================
// STUDENT HOME SERVICE
// Mock data extracted from pages/student/student-home.html
//
// Backend TODO: Replace with authenticated student overview API.
// ============================================================

export const mockStudentOverview = {
  studentName: 'Maria',
  stats: {
    enrolledCourses: 4,
    completedCourses: 2,
    inProgress: 2,
    certificates: 3,
  },
  continueLearning: {
    title: 'Process Safety Foundations',
    progressText: '42% complete',
    image:
      'https://loop-media.co/wp-content/uploads/2025/01/Complete-Guide-to-Web-Development-and-Design.jpg',
  },
  upcomingEvents: [
    {
      id: 1,
      cardClass: 'event-card_1',
      textClass: 'card_1',
      title: 'Company visit - New York',
      date: '22 Sep 2026',
      time: '10:00 AM',
      image:
        'https://static.vecteezy.com/system/resources/thumbnails/072/929/774/small/a-finger-touches-a-digital-screen-displaying-a-web-development-interface-with-icons-representing-coding-cloud-computing-database-and-website-design-symbolizing-innovation-and-technological-advancement-photo.jpg',
      alt: '',
    },
    {
      id: 2,
      cardClass: 'event-card_2',
      textClass: 'card_2',
      title: 'Company visit - New York',
      date: '22 Sep 2026',
      time: '10:00 AM',
      image:
        'https://static.vecteezy.com/system/resources/thumbnails/072/929/774/small/a-finger-touches-a-digital-screen-displaying-a-web-development-interface-with-icons-representing-coding-cloud-computing-database-and-website-design-symbolizing-innovation-and-technological-advancement-photo.jpg',
      alt: '',
    },
    {
      id: 3,
      cardClass: 'event-card_3',
      textClass: 'card_3',
      title: 'Company visit - New York',
      date: '22 Sep 2026',
      time: '10:00 AM',
      image:
        'https://static.vecteezy.com/system/resources/thumbnails/072/929/774/small/a-finger-touches-a-digital-screen-displaying-a-web-development-interface-with-icons-representing-coding-cloud-computing-database-and-website-design-symbolizing-innovation-and-technological-advancement-photo.jpg',
      alt: 'Event Image',
    },
  ],
  workshops: [
    { id: 1, cardClass: 'card1', title: 'Web Development Basics', date: '22 Sep 2026' },
    { id: 2, cardClass: 'card2', title: 'Frontend', date: '22 OCt 2026' },
    { id: 3, cardClass: 'card3', title: 'Backend ', date: '22 Nov 2026' },
  ],
};
