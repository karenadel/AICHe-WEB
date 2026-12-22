// Mock data extracted from pages/student/student_profile.html

export const studentProfileData = {
  personal: {
    photo:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=240&q=85',
    name: 'Sarah Ahmed',
    username: 'sarah.ahmed',
    email: 'sarah.ahmed@cu.edu.eg',
  },
  enrolledCourses: [
    { id: 1, title: 'Process Design', code: 'CH301', iconWrapClass: 'flask', iconClass: 'fa-solid fa-flask' },
    { id: 2, title: 'Thermodynamics', code: 'CH201', iconWrapClass: 'thermo', iconClass: 'fa-solid fa-temperature-half' },
    { id: 3, title: 'Chemical Kinetics', code: 'CH302', iconWrapClass: 'molecule', iconClass: 'fa-solid fa-share-nodes' },
    { id: 4, title: 'Fluid Mechanics', code: 'CH204', iconWrapClass: 'waves', iconClass: 'fa-solid fa-water' },
  ],
  completedCourses: [
    { id: 1, title: 'Mathematics for Engineers', code: 'MATH101', completedOn: 'Completed on Apr 2024' },
    { id: 2, title: 'General Chemistry', code: 'CHEM101', completedOn: 'Completed on Feb 2024' },
    { id: 3, title: 'Programming Fundamentals', code: 'CS101', completedOn: 'Completed on Jan 2024' },
    { id: 4, title: 'English for Academic Purposes', code: 'ENG101', completedOn: 'Completed on Dec 2023' },
  ],
  events: [
    { id: 1, month: 'APR', day: '15', title: 'AIChE Career Fair', type: 'Career Event', status: 'Attended' },
    { id: 2, month: 'MAR', day: '22', title: 'Process Simulation Workshop', type: 'Workshop', status: 'Attended' },
    { id: 3, month: 'FEB', day: '10', title: 'Industrial Visit - Petrobell', type: 'Site Visit', status: 'Attended' },
    { id: 4, month: 'JAN', day: '18', title: 'Soft Skills Development', type: 'Workshop', status: 'Attended' },
  ],
  certificates: [
    {
      id: 1,
      title: 'Process Design Certificate',
      issuer: 'AIChE Cairo University Chapter',
      date: 'Apr 2024',
      ariaLabel: 'Download Process Design Certificate',
    },
    {
      id: 2,
      title: 'Thermodynamics Certificate',
      issuer: 'AIChE Cairo University Chapter',
      date: 'Feb 2024',
      ariaLabel: 'Download Thermodynamics Certificate',
    },
    {
      id: 3,
      title: 'Workshop Attendance Certificate',
      issuer: 'AIChE Cairo University Chapter',
      date: 'Jan 2024',
      ariaLabel: 'Download Workshop Attendance Certificate',
    },
    {
      id: 4,
      title: 'Event Participation Certificate',
      issuer: 'AIChE Cairo University Chapter',
      date: 'Dec 2023',
      ariaLabel: 'Download Event Participation Certificate',
    },
  ],
};
