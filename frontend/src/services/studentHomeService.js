// Mock data keyed by student user ID

const baseQuickLinks = [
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

const baseEvents = [
  {
    id: 1,
    title: 'AIChE Networking Event',
    location: 'Engineering Building - Hall B',
    time: '10:00 AM - 2:00 PM',
    month: 'OCT',
    day: '22',
    image:
      'https://images.unsplash.com/photo-1516937941344-00b4e0337589?auto=format&fit=crop&w=180&q=80',
    alt: 'Industrial plant',
  },
  {
    id: 2,
    title: 'Site Visit - Petrobell',
    location: 'Petrobell - Alexandria',
    time: '8:00 AM - 4:00 PM',
    month: 'NOV',
    day: '18',
    image:
      'https://images.unsplash.com/photo-1513828583688-c52646db42da?auto=format&fit=crop&w=180&q=80',
    alt: 'Industrial site',
  },
  {
    id: 3,
    title: 'Student Chapter Meetup',
    location: 'Cairo University',
    time: '12:00 PM - 3:00 PM',
    month: 'DEC',
    day: '03',
    image:
      'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=180&q=80',
    alt: 'University event',
  },
];

const baseWorkshops = [
  {
    id: 1,
    title: 'Thermodynamics Workshop',
    location: 'Engineering Building - Hall A',
    time: '10:00 AM - 1:00 PM',
    month: 'NOV',
    day: '05',
    image:
      'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=180&q=80',
    alt: 'Laboratory glassware',
  },
  {
    id: 2,
    title: 'Process Simulation Workshop',
    location: 'Engineering Building - Hall B',
    time: '10:00 AM - 2:00 PM',
    month: 'NOV',
    day: '12',
    image:
      'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=180&q=80',
    alt: 'Computer workshop',
  },
  {
    id: 3,
    title: 'Communication Skills',
    location: 'Student Activities Center',
    time: '11:00 AM - 1:00 PM',
    month: 'NOV',
    day: '25',
    image:
      'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=180&q=80',
    alt: 'Team workshop',
  },
];

const studentHomeById = {
  stu1: {
    studentName: 'Sarah Ahmed!',
    quickLinks: baseQuickLinks,
    enrolledCourses: [
      {
        id: 1,
        title: 'Process Design',
        code: 'CH301',
        percent: 70,
        statusText: 'In Progress',
        statusClass: 'in-progress',
        iconClass: 'fa-solid fa-flask',
        iconWrapClass: 'orange-icon',
        progressClass: 'orange-progress',
      },
      {
        id: 2,
        title: 'Thermodynamics',
        code: 'CH201',
        percent: 100,
        statusText: 'Completed',
        statusClass: 'completed',
        iconClass: 'fa-solid fa-temperature-half',
        iconWrapClass: 'teal-icon',
        progressClass: 'teal-progress',
      },
      {
        id: 3,
        title: 'Chemical Kinetics',
        code: 'CH302',
        percent: 60,
        statusText: 'In Progress',
        statusClass: 'in-progress',
        iconClass: 'fa-solid fa-share-nodes',
        iconWrapClass: 'purple-icon',
        progressClass: 'teal-progress',
      },
      {
        id: 4,
        title: 'Fluid Mechanics',
        code: 'CH204',
        percent: 0,
        statusText: 'Not Started',
        statusClass: 'not-started',
        iconClass: 'fa-solid fa-water',
        iconWrapClass: 'blue-icon',
        progressClass: '',
      },
    ],
    upcomingEvents: baseEvents,
    upcomingWorkshops: baseWorkshops,
    certificates: [
      { id: 1, title: 'Process Design Certificate', issuer: 'AIChE Cairo University Chapter', date: 'Apr 2024' },
      { id: 2, title: 'Thermodynamics Certificate', issuer: 'AIChE Cairo University Chapter', date: 'Feb 2024' },
      { id: 3, title: 'Workshop Attendance Certificate', issuer: 'AIChE Cairo University Chapter', date: 'Jan 2024' },
    ],
  },
  stu2: {
    studentName: 'Youssef Tarek!',
    quickLinks: baseQuickLinks,
    enrolledCourses: [
      {
        id: 1,
        title: 'Heat Transfer',
        code: 'CH305',
        percent: 85,
        statusText: 'In Progress',
        statusClass: 'in-progress',
        iconClass: 'fa-solid fa-temperature-half',
        iconWrapClass: 'teal-icon',
        progressClass: 'teal-progress',
      },
      {
        id: 2,
        title: 'Fluid Mechanics',
        code: 'CH204',
        percent: 100,
        statusText: 'Completed',
        statusClass: 'completed',
        iconClass: 'fa-solid fa-water',
        iconWrapClass: 'blue-icon',
        progressClass: 'teal-progress',
      },
      {
        id: 3,
        title: 'Process Safety Foundations',
        code: 'CH401',
        percent: 40,
        statusText: 'In Progress',
        statusClass: 'in-progress',
        iconClass: 'fa-solid fa-flask',
        iconWrapClass: 'orange-icon',
        progressClass: 'orange-progress',
      },
    ],
    upcomingEvents: baseEvents,
    upcomingWorkshops: baseWorkshops,
    certificates: [
      { id: 1, title: 'Fluid Mechanics Certificate', issuer: 'AIChE Cairo University Chapter', date: 'May 2024' },
      { id: 2, title: 'Process Simulation Certificate', issuer: 'AIChE Cairo University Chapter', date: 'Mar 2024' },
    ],
  },
};

export function getStudentHomeData(user) {
  const base = studentHomeById[user?.id] || studentHomeById.stu1;
  return {
    ...base,
    studentName: user?.name ? `${user.name}!` : base.studentName,
  };
}
