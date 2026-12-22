// Mock data extracted from pages/Guest/guest_home.html

export const guestAboutPillars = [
  { id: 1, title: 'Vision', description: 'Inspire future chemical engineering leaders.' },
  { id: 2, title: 'Mission', description: 'Turn knowledge into practical skills.' },
  { id: 3, title: 'Activities', description: 'Learn, collaborate and take part.' },
];

export const guestQuickLinks = [
  {
    id: 1,
    href: '#courses',
    colorClass: 'orange',
    iconClass: 'fa-solid fa-graduation-cap',
    title: 'View Courses',
    line1: 'Explore your enrolled',
    line2: ' courses and content',
  },
  {
    id: 2,
    href: '#workshops',
    colorClass: 'yellow',
    iconClass: 'fa-solid fa-people-group',
    title: 'Upcoming Workshops',
    line1: 'Join hands-on sessions',
    line2: ' and gain new skills',
  },
  {
    id: 3,
    href: '#events',
    colorClass: 'teal',
    iconClass: 'fa-regular fa-calendar-days',
    title: 'Upcoming Events',
    line1: 'Discover events and',
    line2: ' network with peers',
  },
  {
    id: 4,
    href: '#site-visits',
    colorClass: 'purple',
    iconClass: 'fa-solid fa-location-dot',
    title: 'Site Visits',
    line1: 'Visit top companies',
    line2: ' and industrial sites',
  },
];

export const guestFeaturedItems = [
  {
    id: 1,
    image:
      'https://loop-media.co/wp-content/uploads/2025/01/Complete-Guide-to-Web-Development-and-Design.jpg',
    alt: 'Learning and technical development',
    tag: 'COURSE',
    tagClass: 'tag--teal',
    title: 'Process Safety Foundations',
    description:
      'Build a strong foundation in process safety concepts and essential industry practices.',
    meta: ['◷ Beginner – Advanced', '◷ 4 weeks'],
  },
  {
    id: 2,
    image:
      'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80',
    alt: 'Students collaborating in a workshop',
    tag: 'WORKSHOP',
    tagClass: 'tag--orange',
    title: 'Practical Skills Workshop',
    description:
      'Take part in a collaborative session focused on practical skills and real-world challenges.',
    meta: ['♧ Limited spots', '◷ 1 day'],
  },
];

export const guestUpcomingEvents = [
  {
    id: 1,
    month: 'OCT',
    day: '22',
    title: 'Tech Talk: The Future of Chemical Engineering',
    location: '⌖ Main Auditorium',
    time: '◷ 10:00 AM – 12:00 PM',
  },
  {
    id: 2,
    month: 'NOV',
    day: '03',
    title: 'Networking Event',
    location: '⌖ Student Center',
    time: '◷ 04:00 PM – 07:00 PM',
  },
  {
    id: 3,
    month: 'NOV',
    day: '14',
    title: 'Career Fair',
    location: '⌖ Campus Grounds',
    time: '◷ 09:00 AM – 04:00 PM',
  },
];

export const guestWhyItems = [
  {
    id: 1,
    modifier: 'why-item--blue',
    icon: '♧',
    title: 'Learn',
    description: 'Explore knowledge beyond the classroom.',
  },
  {
    id: 2,
    modifier: 'why-item--orange',
    icon: '⚙',
    title: 'Practice',
    description: 'Apply what you learn through activities.',
  },
  {
    id: 3,
    modifier: 'why-item--teal',
    icon: '◎',
    title: 'Connect',
    description: 'Build meaningful student connections.',
  },
  {
    id: 4,
    modifier: 'why-item--purple',
    icon: '✿',
    title: 'Grow',
    description: 'Develop skills for your future.',
  },
];
