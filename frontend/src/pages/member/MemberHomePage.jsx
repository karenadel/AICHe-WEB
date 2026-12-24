import { Link } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import Footer from '../../components/footer/Footer';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { getMemberHomeData } from '../../services/memberHomeService';
import '../../styles/pages/member/member-home.css';

function HeroStatIcon({ id }) {
  if (id === 1) {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path
          d="M12.8082 3.08048C12.2737 2.98912 11.7263 2.98912 11.1918 3.08048C10.5863 3.18398 10.0166 3.44256 9.13271 3.84377L2.49412 6.85555C2.00039 7.07953 1.5847 7.26811 1.27466 7.44292C0.973936 7.61248 0.629985 7.84315 0.440082 8.21423C0.186639 8.70948 0.186639 9.29064 0.440082 9.78588C0.629985 10.157 0.973936 10.3876 1.27466 10.5572C1.5847 10.732 2.00038 10.9206 2.49411 11.1446L9.1327 14.1563C10.0166 14.5576 10.5863 14.8161 11.1918 14.9196C11.7263 15.011 12.2737 15.011 12.8082 14.9196C13.4137 14.8161 13.9834 14.5576 14.8673 14.1563L21.25 11.2606V16.0001C21.25 16.4143 21.5858 16.7501 22 16.7501C22.4142 16.7501 22.75 16.4143 22.75 16.0001V10.5432C23.0447 10.375 23.3752 10.1469 23.5599 9.78588C23.8134 9.29064 23.8134 8.70948 23.5599 8.21423C23.37 7.84315 23.0261 7.61248 22.7253 7.44292C22.4153 7.26811 21.9996 7.07955 21.5059 6.85558L14.8673 3.84377C13.9834 3.44256 13.4137 3.18398 12.8082 3.08048Z"
          fill="#8C9B82"
        />
        <path
          d="M8.73961 15.1451L4.25 13.2009V16.2574C4.25 17.2371 4.64087 18.276 5.56759 18.8859C6.77352 19.6796 8.96404 20.75 12 20.75C15.0359 20.75 17.2264 19.6796 18.4324 18.8859C19.3591 18.276 19.75 17.2371 19.75 16.2574V13.2009L15.2604 15.1451C14.458 15.4931 13.7612 15.7953 13.0039 15.9188C12.3397 16.0272 11.6603 16.0272 10.9961 15.9188C10.2388 15.7952 9.542 15.4931 8.73961 15.1451Z"
          fill="#8C9B82"
        />
      </svg>
    );
  }
  if (id === 2) {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M17 14C17.5523 14 18 13.5523 18 13C18 12.4477 17.5523 12 17 12C16.4477 12 16 12.4477 16 13C16 13.5523 16.4477 14 17 14Z" fill="#E8722C" />
        <path d="M17 18C17.5523 18 18 17.5523 18 17C18 16.4477 17.5523 16 17 16C16.4477 16 16 16.4477 16 17C16 17.5523 16.4477 18 17 18Z" fill="#E8722C" />
        <path d="M13 13C13 13.5523 12.5523 14 12 14C11.4477 14 11 13.5523 11 13C11 12.4477 11.4477 12 12 12C12.5523 12 13 12.4477 13 13Z" fill="#E8722C" />
        <path d="M13 17C13 17.5523 12.5523 18 12 18C11.4477 18 11 17.5523 11 17C11 16.4477 11.4477 16 12 16C12.5523 16 13 16.4477 13 17Z" fill="#E8722C" />
        <path d="M7 14C7.55229 14 8 13.5523 8 13C8 12.4477 7.55229 12 7 12C6.44772 12 6 12.4477 6 13C6 13.5523 6.44772 14 7 14Z" fill="#E8722C" />
        <path d="M7 18C7.55229 18 8 17.5523 8 17C8 16.4477 7.55229 16 7 16C6.44772 16 6 16.4477 6 17C6 17.5523 6.44772 18 7 18Z" fill="#E8722C" />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M7 1.75C7.41421 1.75 7.75 2.08579 7.75 2.5V3.26272C8.412 3.24999 9.14133 3.24999 9.94346 3.25H14.0564C14.8586 3.24999 15.588 3.24999 16.25 3.26272V2.5C16.25 2.08579 16.5858 1.75 17 1.75C17.4142 1.75 17.75 2.08579 17.75 2.5V3.32709C18.0099 3.34691 18.2561 3.37182 18.489 3.40313C19.6614 3.56076 20.6104 3.89288 21.3588 4.64124C22.1071 5.38961 22.4392 6.33855 22.5969 7.51098C22.75 8.65018 22.75 10.1058 22.75 11.9435V14.0564C22.75 15.8941 22.75 17.3498 22.5969 18.489C22.4392 19.6614 22.1071 20.6104 21.3588 21.3588C20.6104 22.1071 19.6614 22.4392 18.489 22.5969C17.3498 22.75 15.8942 22.75 14.0565 22.75H9.94359C8.10585 22.75 6.65018 22.75 5.51098 22.5969C4.33856 22.4392 3.38961 22.1071 2.64124 21.3588C1.89288 20.6104 1.56076 19.6614 1.40314 18.489C1.24997 17.3498 1.24998 15.8942 1.25 14.0564V11.9436C1.24998 10.1058 1.24997 8.65019 1.40314 7.51098C1.56076 6.33855 1.89288 5.38961 2.64124 4.64124C3.38961 3.89288 4.33856 3.56076 5.51098 3.40313C5.7439 3.37182 5.99006 3.34691 6.25 3.32709V2.5C6.25 2.08579 6.58579 1.75 7 1.75ZM5.71085 4.88976C4.70476 5.02502 4.12511 5.27869 3.7019 5.7019C3.27869 6.12511 3.02502 6.70476 2.88976 7.71085C2.86685 7.88123 2.8477 8.06061 2.83168 8.25H21.1683C21.1523 8.06061 21.1331 7.88124 21.1102 7.71085C20.975 6.70476 20.7213 6.12511 20.2981 5.7019C19.8749 5.27869 19.2952 5.02502 18.2892 4.88976C17.2615 4.75159 15.9068 4.75 14 4.75H10C8.09318 4.75 6.73851 4.75159 5.71085 4.88976ZM2.75 12C2.75 11.146 2.75032 10.4027 2.76309 9.75H21.2369C21.2497 10.4027 21.25 11.146 21.25 12V14C21.25 15.9068 21.2484 17.2615 21.1102 18.2892C20.975 19.2952 20.7213 19.8749 20.2981 20.2981C19.8749 20.7213 19.2952 20.975 18.2892 21.1102C17.2615 21.2484 15.9068 21.25 14 21.25H10C8.09318 21.25 6.73851 21.2484 5.71085 21.1102C4.70476 20.975 4.12511 20.7213 3.7019 20.2981C3.27869 19.8749 3.02502 19.2952 2.88976 18.2892C2.75159 17.2615 2.75 15.9068 2.75 14V12Z"
          fill="#E8722C"
        />
      </svg>
    );
  }
  if (id === 3) {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M8 2.75C5.51471 2.75 3.5 4.76474 3.5 7.25004C3.5 9.73533 5.51471 11.7501 8 11.7501C10.4853 11.7501 12.5 9.73533 12.5 7.25004C12.5 4.76474 10.4853 2.75 8 2.75Z" fill="#8C9B82" />
        <path d="M17.5003 13.25C16.6156 13.25 15.7858 13.4222 15.0382 13.7262C14.8036 13.8216 14.633 14.0289 14.5845 14.2775C14.5361 14.5261 14.6164 14.7824 14.798 14.9588C15.9913 16.1183 16.8166 17.564 17.1204 19.1418C17.1884 19.4949 17.4974 19.75 17.8569 19.75H23C23.4142 19.75 23.75 19.4142 23.75 19C23.75 16.0566 21.0648 13.25 17.5003 13.25Z" fill="#8C9B82" />
        <path d="M8.00041 13.75C3.61176 13.75 0.25 17.0165 0.25 20.5C0.25 20.9142 0.585786 21.25 1 21.25H15C15.4142 21.25 15.75 20.9142 15.75 20.5C15.75 17.0166 12.3892 13.75 8.00041 13.75Z" fill="#8C9B82" />
        <path d="M17.5 4.75C15.567 4.75 14 6.31701 14 8.25C14 10.183 15.567 11.75 17.5 11.75C19.4329 11.75 20.9999 10.183 20.9999 8.25C20.9999 6.31701 19.4329 4.75 17.5 4.75Z" fill="#8C9B82" />
      </svg>
    );
  }
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path d="M 6.324 3.3227 l -1.2613 -0.42 -0.4213 -1.2627 c -0.136 -0.408 -0.812 -0.408 -0.948 0 l -0.4213 1.2627 -1.2613 0.42 c -0.204 0.068 -0.3427 0.2587 -0.3427 0.4747 s 0.1387 0.4067 0.3427 0.4747 l 1.2613 0.42 0.4213 1.2627 c 0.068 0.204 0.2587 0.3413 0.4733 0.3413 s 0.4067 -0.1387 0.4733 -0.3413 l 0.4213 -1.2627 1.2613 -0.42 c 0.204 -0.068 0.3427 -0.2587 0.3427 -0.4747 s -0.1387 -0.4067 -0.3427 -0.4747 Z" fill="#E8722C" />
      <path d="M 12 18.6186 c 0 -1.1507 0.7333 -2.1667 1.8253 -2.5293 l 0.7333 -0.2453 0.2453 -0.7347 c 0.356 -1.064 1.372 -1.776 2.5293 -1.776 0.4787 0 0.9187 0.1467 1.312 0.364 l 3.7187 -3.624 c 0.2733 -0.2653 0.3707 -0.664 0.2533 -1.0253 -0.1173 -0.3613 -0.4307 -0.6253 -0.8067 -0.68 l -6.16 -0.8947 L 12.896 1.8907 c -0.336 -0.6827 -1.4573 -0.6827 -1.7933 0 l -2.7547 5.5813 -6.16 0.8947 c -0.376 0.0547 -0.6893 0.3187 -0.8067 0.68 -0.1173 0.3613 -0.02 0.76 0.2533 1.0253 l 4.4573 4.344 -1.0533 6.1347 c -0.064 0.376 0.0893 0.7547 0.3973 0.9787 0.3093 0.2227 0.716 0.2533 1.0533 0.076 l 5.5093 -2.8973 0.016 0.008 c 0 -0.0333 -0.016 -0.064 -0.016 -0.0973 Z" fill="#E8722C" />
      <path d="M 20.2106 17.9866 l -1.684 -0.5613 -0.5613 -1.684 c -0.1827 -0.544 -1.0827 -0.544 -1.2653 0 l -0.5613 1.684 -1.684 0.5613 c -0.272 0.0907 -0.456 0.3453 -0.456 0.632 s 0.184 0.5413 0.456 0.632 l 1.684 0.5613 0.5613 1.684 c 0.0907 0.272 0.3467 0.456 0.6333 0.456 s 0.5413 -0.184 0.6333 -0.456 l 0.5613 -1.684 1.684 -0.5613 c 0.272 -0.0907 0.456 -0.3453 0.456 -0.632 s -0.184 -0.5413 -0.456 -0.632 Z" fill="#E8722C" />
      <circle cx="19" cy="4.3333" r="1" fill="#E8722C" />
    </svg>
  );
}

export default function MemberHomePage() {
  useDocumentTitle('AIChE | Member Home');
  const { currentUser } = useAuth();
  const {
    memberName,
    heroStats,
    learningOverview,
    continueLearningCards,
    upcomingEvents,
    sessions,
    committees,
    totalPoints,
    membershipPoints,
  } = getMemberHomeData(currentUser);

  return (
    <div className="page-member-home">
      <Navbar role="member" variant="new" />

      <main id="home">
        <section className="hero">
          <div className="hero-copy">
            <h1>
              Welcome back,
              <br />
              <em>{memberName}</em>
            </h1>
            <p>
              Keep learning, keep growing.
              <br />
              Together we build a stronger AIChE community.
            </p>
            <div className="stats">
              {heroStats.map((stat) => (
                <article key={stat.id}>
                  <span className={`round ${stat.roundClass}`}>
                    <HeroStatIcon id={stat.id} />
                  </span>
                  <strong>{stat.value}</strong>
                  <small>{stat.label}</small>
                </article>
              ))}
            </div>
          </div>
          <div className="hero-photo-welcome"></div>
          <div className="ribbon"></div>
        </section>

        <section className="panel" id="learning">
          <div className="heading">
            <span className="heading-icon sage">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M8.75 3.5V2C8.75 1.59 8.41 1.25 8 1.25C7.59 1.25 7.25 1.59 7.25 2V3.56C7.5 3.53 7.73 3.5 8 3.5H8.75Z" fill="#8C9B82" />
                <path d="M16.75 3.56V2C16.75 1.59 16.41 1.25 16 1.25C15.59 1.25 15.25 1.59 15.25 2V3.5H16C16.27 3.5 16.5 3.53 16.75 3.56Z" fill="#8C9B82" />
                <path d="M16.75 3.56V5C16.75 5.41 16.41 5.75 16 5.75C15.59 5.75 15.25 5.41 15.25 5V3.5H8.75V5C8.75 5.41 8.41 5.75 8 5.75C7.59 5.75 7.25 5.41 7.25 5V3.56C4.3 3.83 3 5.73 3 8.5V17C3 20 4.5 22 8 22H16C19.5 22 21 20 21 17V8.5C21 5.73 19.7 3.83 16.75 3.56ZM12 16.75H8C7.59 16.75 7.25 16.41 7.25 16C7.25 15.59 7.59 15.25 8 15.25H12C12.41 15.25 12.75 15.59 12.75 16C12.75 16.41 12.41 16.75 12 16.75ZM16 11.75H8C7.59 11.75 7.25 11.41 7.25 11C7.25 10.59 7.59 10.25 8 10.25H16C16.41 10.25 16.75 10.59 16.75 11C16.75 11.41 16.41 11.75 16 11.75Z" fill="#8C9B82" />
              </svg>
            </span>
            <div>
              <h2>My Learning Overview</h2>
              <p>Track your progress and continue your learning journey.</p>
            </div>
            <a className="view" href="#learning">
              View All
            </a>
          </div>
          <div className="overview">
            <div className="metric">
              <span className="round sage">
                <HeroStatIcon id={1} />
              </span>
              <div>
                <small>Enrolled Courses</small>
                <b>{learningOverview.enrolledCourses}</b>
              </div>
            </div>
            <div className="metric">
              <span className="round peach">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M16.0303 10.0303C16.3232 9.73744 16.3232 9.26256 16.0303 8.96967C15.7374 8.67678 15.2626 8.67678 14.9697 8.96967L10.5 13.4393L9.03033 11.9697C8.73744 11.6768 8.26256 11.6768 7.96967 11.9697C7.67678 12.2626 7.67678 12.7374 7.96967 13.0303L9.96967 15.0303C10.2626 15.3232 10.7374 15.3232 11.0303 15.0303L16.0303 10.0303Z" fill="#E8722C" />
                  <path fillRule="evenodd" clipRule="evenodd" d="M12 1.25C6.06294 1.25 1.25 6.06294 1.25 12C1.25 17.9371 6.06294 22.75 12 22.75C17.9371 22.75 22.75 17.9371 22.75 12C22.75 6.06294 17.9371 1.25 12 1.25ZM2.75 12C2.75 6.89137 6.89137 2.75 12 2.75C17.1086 2.75 21.25 6.89137 21.25 12C21.25 17.1086 17.1086 21.25 12 21.25C6.89137 21.25 2.75 17.1086 2.75 12Z" fill="#E8722C" />
                </svg>
              </span>
              <div>
                <small>Completed Courses</small>
                <b>{learningOverview.completedCourses}</b>
              </div>
            </div>
            <div className="metric">
              <span className="round peach">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path fillRule="evenodd" clipRule="evenodd" d="M7.94513 1.25H16.0549C17.4225 1.24998 18.5248 1.24996 19.3918 1.36652C20.2919 1.48754 21.0497 1.74643 21.6517 2.34835C22.2536 2.95027 22.5125 3.70814 22.6335 4.60825C22.75 5.47522 22.75 6.57754 22.75 7.94513V12.0549C22.75 13.4225 22.75 14.5248 22.6335 15.3918C22.5125 16.2919 22.2536 17.0497 21.6517 17.6516C21.1537 18.1496 20.5469 18.4146 19.8361 18.5593C19.4739 18.6331 19.0724 18.6779 18.6302 18.7053C18.6324 18.7104 18.6347 18.7155 18.6369 18.7207C18.9098 19.361 18.6769 20.1059 18.057 20.4572C17.8707 20.5629 17.6702 20.6009 17.5301 20.6227C17.3836 20.6454 17.2006 20.6633 16.9974 20.6832L16.9776 20.6851C16.8468 20.6979 16.7726 20.7053 16.7175 20.7132C16.6924 20.7168 16.6791 20.7194 16.6739 20.7206C16.6583 20.7267 16.6477 20.7343 16.6409 20.7408C16.6358 20.7457 16.6321 20.7506 16.6294 20.7557C16.6282 20.7613 16.6265 20.7704 16.6244 20.7839C16.6166 20.8342 16.6091 20.903 16.5957 21.0292L16.5935 21.0498C16.5729 21.2432 16.554 21.421 16.5298 21.5641C16.5066 21.702 16.4648 21.9054 16.3486 22.0938C15.9743 22.7006 15.2273 22.8883 14.6126 22.6475C14.4208 22.5723 14.2668 22.4498 14.1557 22.3543C14.0419 22.2565 13.9078 22.1279 13.7577 21.984L12 20.2989L10.2424 21.984C10.0922 22.1279 9.95813 22.2565 9.84431 22.3543C9.73321 22.4498 9.57925 22.5723 9.38737 22.6475C8.77269 22.8883 8.02567 22.7006 7.6514 22.0938C7.53523 21.9054 7.49345 21.702 7.47018 21.5641C7.44605 21.421 7.42711 21.2431 7.40651 21.0497L7.40432 21.0292C7.39088 20.903 7.38336 20.8342 7.37555 20.7839C7.37346 20.7704 7.37178 20.7613 7.37065 20.7557C7.36789 20.7506 7.36415 20.7457 7.35908 20.7408C7.35227 20.7343 7.34174 20.7267 7.32614 20.7206C7.32086 20.7194 7.30762 20.7168 7.28255 20.7132C7.22741 20.7053 7.15319 20.6979 7.02244 20.6851L7.00262 20.6832C6.79938 20.6633 6.61637 20.6454 6.46992 20.6227C6.32977 20.6009 6.12935 20.5629 5.94298 20.4572C5.32307 20.1059 5.09019 19.361 5.36311 18.7207C5.36532 18.7155 5.36757 18.7104 5.36985 18.7052C4.97118 18.6805 4.60714 18.6418 4.27635 18.5811C3.51836 18.4418 2.87328 18.1766 2.34835 17.6517C1.74643 17.0497 1.48754 16.2919 1.36652 15.3918C1.24996 14.5248 1.24998 13.4225 1.25 12.0549V7.94513C1.24998 6.57754 1.24996 5.47522 1.36652 4.60825C1.48754 3.70814 1.74643 2.95027 2.34835 2.34835C2.95027 1.74643 3.70814 1.48754 4.60825 1.36652C5.47522 1.24996 6.57754 1.24998 7.94513 1.25ZM6.7329 17.2462L7.5487 16.4641L8.25788 15.7549C8.38413 13.7981 10.0113 12.25 12 12.25C13.9887 12.25 15.6159 13.7981 15.7421 15.7549L16.4513 16.4641L17.3122 17.2894L17.3117 17.2458C18.2984 17.2353 19.0017 17.1984 19.5368 17.0895C20.0513 16.9847 20.359 16.8229 20.591 16.591C20.8678 16.3142 21.0482 15.9257 21.1469 15.1919C21.2484 14.4365 21.25 13.4354 21.25 12V8C21.25 6.56458 21.2484 5.56347 21.1469 4.80812C21.0482 4.07435 20.8678 3.68577 20.591 3.40901C20.3142 3.13225 19.9257 2.9518 19.1919 2.85315C18.4365 2.75159 17.4354 2.75 16 2.75H8C6.56458 2.75 5.56347 2.75159 4.80812 2.85315C4.07435 2.9518 3.68577 3.13225 3.40901 3.40901C3.13225 3.68577 2.9518 4.07435 2.85315 4.80812C2.75159 5.56347 2.75 6.56459 2.75 8V12C2.75 13.4354 2.75159 14.4365 2.85315 15.1919C2.9518 15.9257 3.13225 16.3142 3.40901 16.591C3.65246 16.8344 3.98054 17.0016 4.54735 17.1057C5.08573 17.2046 5.78062 17.2368 6.7329 17.2462ZM15.4159 17.5495C15.0094 18.4444 14.2614 19.1513 13.3384 19.5041L14.7819 20.888C14.9099 21.0107 15.0009 21.0977 15.0719 21.1622C15.081 21.0864 15.0912 20.9919 15.1041 20.8702C15.1059 20.8537 15.1076 20.8368 15.1094 20.8197C15.1285 20.636 15.1511 20.4185 15.2269 20.2221C15.3949 19.7871 15.7449 19.4585 16.1765 19.3054C16.3708 19.2364 16.5859 19.2158 16.7795 19.1973C16.7969 19.1956 16.8143 19.1939 16.8314 19.1922C16.9388 19.1817 17.0267 19.1731 17.1 19.1652C17.043 19.1094 16.973 19.0423 16.8857 18.9586L15.4159 17.5495ZM12.0301 18.2498L12 18.2209L11.9699 18.2498C10.7411 18.2337 9.75 17.2326 9.75 16C9.75 14.7574 10.7574 13.75 12 13.75C13.2426 13.75 14.25 14.7574 14.25 16C14.25 17.2326 13.2589 18.2337 12.0301 18.2498ZM10.6616 19.5041L9.21809 20.888C9.09009 21.0107 8.99913 21.0977 8.92814 21.1622C8.91902 21.0864 8.90885 20.9919 8.89588 20.8702C8.89412 20.8537 8.89237 20.8368 8.89059 20.8197C8.87152 20.636 8.84895 20.4185 8.7731 20.2221C8.60513 19.7871 8.25507 19.4585 7.82352 19.3054C7.62918 19.2364 7.41411 19.2158 7.22052 19.1973C7.20304 19.1956 7.18573 19.1939 7.16863 19.1922C7.0612 19.1817 6.97333 19.1731 6.90005 19.1652C6.95701 19.1094 7.02695 19.0423 7.11427 18.9586L8.58407 17.5495C8.99065 18.4444 9.73856 19.1513 10.6616 19.5041ZM8.25 6C8.25 5.58579 8.58579 5.25 9 5.25H15C15.4142 5.25 15.75 5.58579 15.75 6C15.75 6.41421 15.4142 6.75 15 6.75H9C8.58579 6.75 8.25 6.41421 8.25 6ZM6.25 9.5C6.25 9.08579 6.58579 8.75 7 8.75H17C17.4142 8.75 17.75 9.08579 17.75 9.5C17.75 9.91422 17.4142 10.25 17 10.25H7C6.58579 10.25 6.25 9.91422 6.25 9.5Z" fill="#E8722C" />
                </svg>
              </span>
              <div>
                <small>Certificates Earned</small>
                <b>{learningOverview.certificatesEarned}</b>
              </div>
            </div>
            <div className="progress">
              <div>
                <small>Overall Progress</small>
                <b>{learningOverview.overallProgress}%</b>
              </div>
              <span>
                <i style={{ width: `${learningOverview.overallProgress}%` }}></i>
              </span>
            </div>
          </div>
        </section>

        <section className="panel" id="activity">
          <div className="heading">
            <span className="heading-icon sage">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path fillRule="evenodd" clipRule="evenodd" d="M7.23832 3.04445C5.65196 2.1818 3.75 3.31957 3.75 5.03299L3.75 18.9672C3.75 20.6806 5.65196 21.8184 7.23832 20.9557L20.0503 13.9886C21.6499 13.1188 21.6499 10.8814 20.0503 10.0116L7.23832 3.04445ZM2.25 5.03299C2.25 2.12798 5.41674 0.346438 7.95491 1.72669L20.7669 8.6938C23.411 10.1317 23.411 13.8685 20.7669 15.3064L7.95491 22.2735C5.41674 23.6537 2.25 21.8722 2.25 18.9672L2.25 5.03299Z" fill="#8C9B82" />
              </svg>
            </span>
            <div>
              <h2>Continue Learning</h2>
              <p>Pick up where you left off and keep making progress.</p>
            </div>
            <a className="view" href="#learning">
              View All
            </a>
          </div>
          <div className="cards three">
            {continueLearningCards.map((item) => (
              <article
                key={item.id}
                className="card"
                id={item.type === 'Workshop' ? 'workshops' : undefined}
              >
                <div className="photo">
                  <img src={item.image} alt={item.alt} />
                  <span className={`tag ${item.tagClass}`}>{item.type}</span>
                </div>
                <div className="card-content">
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  {typeof item.progress === 'number' ? (
                    <>
                      <div className="bar">
                        <i style={{ width: `${item.progress}%` }}></i>
                      </div>
                      <small>{item.progress}% complete</small>
                    </>
                  ) : (
                    <>
                      <small className="meta">▦ {item.dateText}</small>
                      <small className="meta">♧ {item.locationText}</small>
                    </>
                  )}
                  <a className={`button ${item.buttonClass}`} href={item.href}>
                    {item.buttonText}
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        <div className="columns">
          <section className="panel" id="events">
            <div className="heading">
              <span className="heading-icon sage">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M8 2V5" stroke="#8C9B82" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M16 2V5" stroke="#8C9B82" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M3.5 9.08997H20.5" stroke="#8C9B82" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M19.21 15.77L15.6701 19.31C15.5301 19.45 15.4 19.71 15.37 19.9L15.18 21.25C15.11 21.74 15.45 22.0801 15.94 22.0101L17.29 21.82C17.48 21.79 17.75 21.66 17.88 21.52L21.4201 17.9801C22.0301 17.3701 22.3201 16.6601 21.4201 15.7601C20.5301 14.8701 19.82 15.16 19.21 15.77Z" stroke="#8C9B82" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M18.7001 16.28C19.0001 17.36 19.8401 18.2 20.9201 18.5" stroke="#8C9B82" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M12 22H8C4.5 22 3 20 3 17V8.5C3 5.5 4.5 3.5 8 3.5H16C19.5 3.5 21 5.5 21 8.5V12" stroke="#8C9B82" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M11.9955 13.7H12.0045" stroke="#8C9B82" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8.29431 13.7H8.30329" stroke="#8C9B82" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8.29431 16.7H8.30329" stroke="#8C9B82" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <h2>Upcoming Events &amp; Site Visits</h2>
                <p>Don&apos;t miss out on upcoming events and site visits.</p>
              </div>
              <a className="view" href="#events">
                View All
              </a>
            </div>
            <div className="cards event-cards">
              {upcomingEvents.map((ev) => (
                <article key={ev.id} className="card">
                  <div className="photo">
                    <img src={ev.image} alt={ev.alt} />
                    <span className={`tag ${ev.tagClass}`}>{ev.type}</span>
                  </div>
                  <div className="card-content">
                    <h3>{ev.title}</h3>
                    <small>▦ {ev.date}</small>
                    <small className="meta">♧ {ev.location}</small>
                    <a className="button outline compact" href="#events">
                      View Details
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="panel sessions" id="sessions">
            <div className="heading">
              <span className="heading-icon sage">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M8 2V5" stroke="#8C9B82" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M16 2V5" stroke="#8C9B82" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M3.5 9.08997H20.5" stroke="#8C9B82" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M21 8.5V17C21 20 19.5 22 16 22H8C4.5 22 3 20 3 17V8.5C3 5.5 4.5 3.5 8 3.5H16C19.5 3.5 21 5.5 21 8.5Z" stroke="#8C9B82" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M15.6947 13.7H15.7037" stroke="#8C9B82" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M15.6947 16.7H15.7037" stroke="#8C9B82" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M11.9955 13.7H12.0045" stroke="#8C9B82" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M11.9955 16.7H12.0045" stroke="#8C9B82" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8.29431 13.7H8.30329" stroke="#8C9B82" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8.29431 16.7H8.30329" stroke="#8C9B82" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <h2>Sessions</h2>
                <p>Your committee and public sessions.</p>
              </div>
              <Link className="view" to="/sessions">
                View All
              </Link>
            </div>
            <div className="session-list">
              {sessions.map((s) => (
                <article key={s.id}>
                  <span className="session-icon">♧</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.committee}</p>
                    <small>▦ {s.date}</small>
                  </div>
                  <span className={`status ${s.statusClass}`}>{s.status}</span>
                  <b>›</b>
                </article>
              ))}
            </div>
          </section>
        </div>

        <div className="columns bottom">
          <section className="panel" id="committees">
            <div className="heading">
              <span className="heading-icon sage">
                <HeroStatIcon id={3} />
              </span>
              <div>
                <h2>Committee Overview</h2>
                <p>Explore your committee&apos;s activities and stay involved.</p>
              </div>
              <a className="view" href="#committees">
                View All
              </a>
            </div>
            <div className="committee-cards">
              {committees.map((c) => (
                <article key={c.id}>
                  <div>
                    <h3>{c.name}</h3>
                    <div className="committee-stats">
                      <span>
                        Sessions<b>{c.sessions}</b>
                      </span>
                      <span>
                        Tasks<b>{c.tasks}</b>
                      </span>
                      <span>
                        Members<b>{c.members}</b>
                      </span>
                    </div>
                  </div>
                  <a href="#committees">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" stroke="#8C9B82" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M8.5 12H14.5" stroke="#8C9B82" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M12.5 15L15.5 12L12.5 9" stroke="#8C9B82" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </a>
                </article>
              ))}
            </div>
          </section>

          <section className="panel points">
            <div className="heading">
              <span className="heading-icon peach">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M15.39 5.21L16.7999 8.02999C16.9899 8.41999 17.4999 8.78999 17.9299 8.86999L20.48 9.28999C22.11 9.55999 22.49 10.74 21.32 11.92L19.3299 13.91C18.9999 14.24 18.81 14.89 18.92 15.36L19.4899 17.82C19.9399 19.76 18.9 20.52 17.19 19.5L14.7999 18.08C14.3699 17.82 13.65 17.82 13.22 18.08L10.8299 19.5C9.11994 20.51 8.07995 19.76 8.52995 17.82L9.09996 15.36C9.20996 14.9 9.01995 14.25 8.68995 13.91L6.69996 11.92C5.52996 10.75 5.90996 9.56999 7.53996 9.28999L10.0899 8.86999C10.5199 8.79999 11.03 8.41999 11.22 8.02999L12.63 5.21C13.38 3.68 14.62 3.68 15.39 5.21Z" stroke="#E8722C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8 5H2" stroke="#E8722C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M5 19H2" stroke="#E8722C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M3 12H2" stroke="#E8722C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <h2>My Points</h2>
                <p>Track your points and see your history.</p>
              </div>
            </div>
            <div className="point-total">
              <span>
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M17.29 4.13999L17.22 7.92997C17.21 8.44997 17.54 9.13999 17.96 9.44999L20.44 11.33C22.03 12.53 21.77 14 19.87 14.6L16.64 15.61C16.1 15.78 15.53 16.37 15.39 16.92L14.62 19.86C14.01 22.18 12.49 22.41 11.23 20.37L9.46999 17.52C9.14999 17 8.39 16.61 7.79 16.64L4.45003 16.81C2.06003 16.93 1.38002 15.55 2.94002 13.73L4.92 11.43C5.29 11 5.46 10.2 5.29 9.65998L4.28005 6.42997C3.69005 4.52997 4.75004 3.47999 6.64004 4.09999L9.59005 5.06999C10.09 5.22999 10.84 5.11998 11.26 4.80998L14.34 2.58998C16 1.38998 17.33 2.08999 17.29 4.13999Z" stroke="#E8722C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M21.91 22L18.88 18.97" stroke="#E8722C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <b>{totalPoints}</b>
                <small>Chapter-wide points</small>
              </div>
            </div>
            {membershipPoints.map(({ membership: m, total }) => <p key={m.id}>
              {m.committee} · {m.status} · {m.joinedAt || 'Unknown start'} — {total} points
            </p>)}
            <a className="button outline history" href="#activity">
              View History
            </a>
          </section>
        </div>
      </main>

      <Footer variant="site" homeTo="/member" />
    </div>
  );
}
