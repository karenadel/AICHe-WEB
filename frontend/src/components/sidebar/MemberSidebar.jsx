import { Link } from 'react-router-dom';

export default function MemberSidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar__title">Management</div>
      <nav className="sidebar__list">
        <Link to="/admin/member-progress">Member Progress</Link>
        <Link to="/admin/attendance">Attendance</Link>
        <Link to="/admin/points">Points</Link>
      </nav>
    </aside>
  );
}
