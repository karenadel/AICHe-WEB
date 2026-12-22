// Mock data extracted from pages/member/member_home.html

export const memberHomeData = {
  memberName: 'Ereny!',
  heroStats: [
    { id: 1, value: '3', label: 'Enrolled Courses', roundClass: 'sage' },
    { id: 2, value: '2', label: 'Upcoming Events', roundClass: 'peach' },
    { id: 3, value: '1', label: 'Committee(s)', roundClass: 'sage' },
    { id: 4, value: '250', label: 'Points', roundClass: 'peach' },
  ],
  learningOverview: {
    enrolledCourses: 3,
    completedCourses: 1,
    certificatesEarned: 0,
    overallProgress: 33,
  },
  continueLearningCards: [
    {
      id: 1,
      type: 'Course',
      tagClass: 'green',
      image:
        'https://images.unsplash.com/photo-1516937941344-00b4e0337589?auto=format&fit=crop&w=900&q=85',
      alt: 'Industrial process plant',
      title: 'Process Safety Foundations',
      description:
        'Learn the key principles of process safety and risk management in chemical industries.',
      progress: 42,
      buttonText: 'Continue Learning',
      buttonClass: 'primary',
      href: '#learning',
    },
    {
      id: 2,
      type: 'Course',
      tagClass: 'green',
      image:
        'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=85',
      alt: 'Laptop and notebook',
      title: 'Data Analysis with Python',
      description:
        'Build practical skills in data analysis using Python for real-world engineering problems.',
      progress: 28,
      buttonText: 'Continue Learning',
      buttonClass: 'outline',
      href: '#learning',
    },
    {
      id: 3,
      type: 'Workshop',
      tagClass: 'orange',
      image:
        'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=85',
      alt: 'Students at a workshop',
      title: 'Career Fair',
      description: 'Meet top companies and explore internship and job opportunities.',
      dateText: 'May 14, 2026 · 09:00 AM',
      locationText: 'Campus Grounds',
      buttonText: 'View Details',
      buttonClass: 'outline',
      href: '#events',
    },
  ],
  upcomingEvents: [
    {
      id: 1,
      type: 'Site Visit',
      tagClass: 'green',
      image:
        'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=700&q=85',
      alt: 'University campus',
      title: 'Al-Azhar University Visit',
      date: 'Apr 20, 2026 · 09:00 AM',
      location: 'Cairo, Egypt',
    },
    {
      id: 2,
      type: 'Event',
      tagClass: 'orange',
      image:
        'https://images.unsplash.com/photo-1564981797816-1043664bf78d?auto=format&fit=crop&w=700&q=85',
      alt: 'University building',
      title: 'AIChE Annual Forum',
      date: 'May 5, 2026 · 10:00 AM',
      location: 'AIChE HQ',
    },
    {
      id: 3,
      type: 'Site Visit',
      tagClass: 'green',
      image:
        'https://images.unsplash.com/photo-1516937941344-00b4e0337589?auto=format&fit=crop&w=700&q=85',
      alt: 'Petrochemical plant',
      title: 'Petrochemicals Plant Tour',
      date: 'May 18, 2026 · 08:30 AM',
      location: 'Alexandria',
    },
  ],
  sessions: [
    {
      id: 1,
      title: 'Session 1: Process Safety Basics',
      committee: 'Chemical Engineering Committee',
      date: 'Apr 22, 2026 · 10:00 AM',
      status: 'Completed',
      statusClass: 'done',
    },
    {
      id: 2,
      title: 'Session 2: Data Analysis Workshop',
      committee: 'Chemical Engineering Committee',
      date: 'May 6, 2026 · 02:00 PM',
      status: 'In Progress',
      statusClass: 'progress-status',
    },
    {
      id: 3,
      title: 'Session 3: Project Management',
      committee: 'Public Session',
      date: 'May 20, 2026 · 04:00 PM',
      status: 'Upcoming',
      statusClass: 'done',
    },
  ],
  committees: [
    { id: 1, name: 'Chemical Engineering Committee', sessions: '3/12', tasks: '5/10', members: '24' },
    { id: 2, name: 'Marketing Committee', sessions: '2/8', tasks: '3/6', members: '18' },
    { id: 3, name: 'Events Committee', sessions: '1/6', tasks: '2/4', members: '12' },
  ],
  totalPoints: 250,
};
