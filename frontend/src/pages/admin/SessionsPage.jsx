import { useRef, useState } from 'react';
import Navbar from '../../components/navbar/Navbar';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useModalEscape } from '../../hooks/useModalEscape';
import {
  ATTENDANCE_POINTS,
  COMMITTEES,
  ENGAGEMENT_POINTS,
  STATUS_LABELS,
  TASK_POINTS,
  pointsForMember,
  seedSessionItems,
  seedSessionMembers,
} from '../../services/sessionsService';
import '../../styles/pages/admin/sessions-management.css';

function prettyDate(value) {
  return value
    ? new Date(`${value}T12:00:00`).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';
}

export default function SessionsPage() {
  useDocumentTitle('Sessions Management — AIChE Cairo');
  const { sessionsUser } = useAuth();

  const [items, setItems] = useState(seedSessionItems);
  const [members, setMembers] = useState(seedSessionMembers);
  const [activeFilter, setActiveFilter] = useState('all');
  const [addMenuOpen, setAddMenuOpen] = useState(false);

  // Editor Modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const fileInputRef = useRef(null);
  const [editorForm, setEditorForm] = useState({
    id: null,
    type: 'session',
    title: '',
    description: '',
    date: new Date().toISOString().slice(0, 10),
    deadline: '',
    material: '',
    materialFileName: '',
    visibility: 'specific',
    targetCommittees: [sessionsUser.committee],
    owner: sessionsUser.committee,
    status: 'Upcoming',
  });

  // Details Modal state
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [activeDetailTab, setActiveDetailTab] = useState('details');

  useModalEscape(editorOpen, () => setEditorOpen(false));
  useModalEscape(detailsOpen, () => setDetailsOpen(false));

  const isQC = sessionsUser.role === 'QC Admin';

  const isVisibleToCurrentCommittee = (item) =>
    isQC ||
    item.visibility === 'public' ||
    item.owner === sessionsUser.committee ||
    (item.targetCommittees || []).includes(sessionsUser.committee);

  const canEdit = (item) => Boolean(item && (isQC || item.owner === sessionsUser.committee));

  const visibleItems = items.filter(isVisibleToCurrentCommittee);
  const filteredItems =
    activeFilter === 'public'
      ? visibleItems.filter((item) => item.visibility === 'public')
      : activeFilter === 'committee'
        ? visibleItems.filter(
            (item) =>
              item.visibility === 'specific' &&
              (item.owner === sessionsUser.committee ||
                (item.targetCommittees || []).includes(sessionsUser.committee)),
          )
        : visibleItems;

  const sessionCount = filteredItems.filter((item) => item.type === 'session').length;
  const taskCount = filteredItems.filter((item) => item.type === 'task').length;
  const caption =
    activeFilter === 'all'
      ? 'In All Sessions'
      : activeFilter === 'public'
        ? 'Public content only'
        : 'My committee content';

  const openEditor = (type, item = null) => {
    setAddMenuOpen(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setEditorForm({
      id: item ? item.id : null,
      type: item ? item.type : type,
      title: item?.title || '',
      description: item?.description || '',
      date: item?.date || new Date().toISOString().slice(0, 10),
      deadline: item?.deadline || '',
      material: item?.material || '',
      materialFileName: '',
      visibility: item?.visibility || 'specific',
      targetCommittees: item
        ? [...(item.targetCommittees || [])]
        : [sessionsUser.committee],
      owner: item?.owner || sessionsUser.committee,
      status: item?.status || (type === 'task' ? 'Open' : 'Upcoming'),
    });
    setEditorOpen(true);
  };

  const handleToggleCommittee = (committee) => {
    setEditorForm((prev) => {
      const exists = prev.targetCommittees.includes(committee);
      return {
        ...prev,
        targetCommittees: exists
          ? prev.targetCommittees.filter((c) => c !== committee)
          : [...prev.targetCommittees, committee],
      };
    });
  };

  const handleEditorSubmit = (event) => {
    event.preventDefault();
    const id = editorForm.id;
    const existing = id ? items.find((item) => item.id === id) : null;
    if (existing && !canEdit(existing)) {
      alert('You do not have permission to edit this content.');
      return;
    }
    const targetCommittees =
      editorForm.visibility === 'public' ? [] : editorForm.targetCommittees;
    if (editorForm.visibility === 'specific' && targetCommittees.length === 0) {
      alert('Choose at least one committee, or select Public.');
      return;
    }
    if (editorForm.type === 'task' && !editorForm.deadline) {
      alert('Please choose a deadline for this task.');
      return;
    }

    const record = {
      id: id || Math.max(0, ...items.map((item) => item.id)) + 1,
      type: editorForm.type,
      title: editorForm.title.trim(),
      description: editorForm.description.trim(),
      date: editorForm.date,
      deadline: editorForm.type === 'task' ? editorForm.deadline : '',
      material: editorForm.material.trim(),
      materialFileName: editorForm.materialFileName || '',
      owner: existing?.owner || sessionsUser.committee,
      visibility: editorForm.visibility,
      targetCommittees,
      status:
        existing?.status || (editorForm.type === 'task' ? 'Open' : 'Upcoming'),
    };

    if (existing) {
      setItems((prev) => prev.map((item) => (item.id === id ? record : item)));
    } else {
      setItems((prev) => [record, ...prev]);
    }
    setEditorOpen(false);
  };

  const openDetails = (id) => {
    setSelectedItemId(Number(id));
    setActiveDetailTab('details');
    setDetailsOpen(true);
  };

  const selectedItem = items.find((entry) => entry.id === selectedItemId) || null;
  const scoringTarget = selectedItem
    ? selectedItem.visibility === 'public'
      ? COMMITTEES
      : selectedItem.targetCommittees
    : [];
  const sessionMembers = members.filter((member) =>
    scoringTarget.includes(member.committee),
  );

  const handleMemberScoreChange = (username, field, value) => {
    if (!isQC) return;
    setMembers((prev) =>
      prev.map((member) =>
        member.username === username
          ? {
              ...member,
              [field]: field === 'bonus' ? Math.max(0, Number(value) || 0) : value,
            }
          : member,
      ),
    );
  };

  return (
    <div className="page-sessions">
      <Navbar />

      <main className="sessions-page">
        <section className="page-heading">
          <div>
            <p className="eyebrow">ADMIN DASHBOARD / SESSIONS</p>
            <h1>Sessions Management</h1>
            <p className="page-subtitle">
              Manage sessions and tasks and member participation.
            </p>
          </div>
          <div className="add-menu-wrap">
            <button
              className="button button-primary"
              id="add-new-button"
              type="button"
              onClick={() => setAddMenuOpen((prev) => !prev)}
            >
              <span aria-hidden="true">＋</span> Add New
            </button>
            <div className="add-menu" id="add-menu" hidden={!addMenuOpen}>
              <button type="button" onClick={() => openEditor('session')}>
                ＋ Add Session
              </button>
              <button type="button" onClick={() => openEditor('task')}>
                ＋ Add Task
              </button>
            </div>
          </div>
        </section>

        <section className="stats-grid" aria-label="Content totals">
          <article className="stat-card stat-session">
            <span className="stat-icon" aria-hidden="true">
              ▣
            </span>
            <div>
              <p>Total Sessions</p>
              <strong id="total-sessions">{sessionCount}</strong>
              <small id="sessions-caption">{caption}</small>
            </div>
          </article>
          <article className="stat-card stat-task">
            <span className="stat-icon" aria-hidden="true">
              ✓
            </span>
            <div>
              <p>Total Tasks</p>
              <strong id="total-tasks">{taskCount}</strong>
              <small id="tasks-caption">{caption}</small>
            </div>
          </article>
        </section>

        <section className="list-section">
          <div className="section-heading">
            <div>
              <h2>Your Sessions</h2>
              <p>Browse sessions and tasks available to your committee.</p>
            </div>
          </div>
          <div className="filter-row" role="tablist" aria-label="Filter sessions and tasks">
            {[
              { key: 'all', label: 'All' },
              { key: 'public', label: 'Public' },
              { key: 'committee', label: 'My Committee' },
            ].map((tab) => {
              const isActive = activeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  className={`filter-button${isActive ? ' is-active' : ''}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(tab.key)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="content-list" id="content-list" aria-live="polite">
            {filteredItems.map((item) => (
              <article className="content-card" key={item.id}>
                <div className={`content-icon ${item.type}`} aria-hidden="true">
                  {item.type === 'session' ? '▣' : '✓'}
                </div>
                <div className="content-main">
                  <div className="content-title-row">
                    <span className={`type-tag ${item.type}`}>
                      {item.type === 'session' ? 'Session' : 'Task'}
                    </span>
                    <h3>{item.title}</h3>
                  </div>
                  <p className="content-description">
                    {item.description || 'No description added yet.'}
                  </p>
                  <div className="content-meta">
                    <span>▦ {prettyDate(item.date)}</span>
                    {item.type === 'task' && (
                      <span>◷ Deadline: {prettyDate(item.deadline)}</span>
                    )}
                    <span>
                      ◉{' '}
                      {item.visibility === 'public'
                        ? 'Public'
                        : item.targetCommittees.join(', ') || item.owner}
                    </span>
                  </div>
                  <div className="card-footer">
                    <span className="owner-label">
                      Owned by {item.owner}{' '}
                      <span className="visibility-tag">
                        {item.visibility === 'public' ? 'Public' : 'Specific committees'}
                      </span>
                    </span>
                    <button
                      className="view-button"
                      type="button"
                      onClick={() => openDetails(item.id)}
                    >
                      View Details →
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="empty-state" id="empty-state" hidden={filteredItems.length > 0}>
            <span>▤</span>
            <h3>No content found</h3>
            <p>Try another filter or add a new session or task.</p>
          </div>
        </section>
      </main>

      {/* Add/Edit modal */}
      <div
        className="modal-backdrop"
        id="editor-modal"
        hidden={!editorOpen}
        onClick={(e) => {
          if (e.target === e.currentTarget) setEditorOpen(false);
        }}
      >
        <section className="modal" role="dialog" aria-modal="true" aria-labelledby="editor-title">
          <div className="modal-header">
            <div>
              <p className="eyebrow" id="editor-kind">
                {editorForm.id ? 'EDIT CONTENT' : 'NEW CONTENT'}
              </p>
              <h2 id="editor-title">
                {editorForm.id
                  ? `Edit ${editorForm.type === 'session' ? 'Session' : 'Task'}`
                  : `Add ${editorForm.type === 'session' ? 'Session' : 'Task'}`}
              </h2>
            </div>
            <button
              className="icon-button"
              type="button"
              aria-label="Close"
              onClick={() => setEditorOpen(false)}
            >
              ×
            </button>
          </div>
          <form id="content-form" onSubmit={handleEditorSubmit}>
            <label>
              Title{' '}
              <input
                id="content-title"
                required
                maxLength={100}
                placeholder="Enter a clear title"
                value={editorForm.title}
                onChange={(e) =>
                  setEditorForm((prev) => ({ ...prev, title: e.target.value }))
                }
              />
            </label>
            <label>
              Description{' '}
              <textarea
                id="content-description"
                rows="3"
                placeholder="Add a short description"
                value={editorForm.description}
                onChange={(e) =>
                  setEditorForm((prev) => ({ ...prev, description: e.target.value }))
                }
              />
            </label>
            <div className="form-grid">
              <label>
                Date{' '}
                <input
                  id="content-date"
                  type="date"
                  required
                  value={editorForm.date}
                  onChange={(e) =>
                    setEditorForm((prev) => ({ ...prev, date: e.target.value }))
                  }
                />
              </label>
              <label
                className="deadline-field"
                id="deadline-field"
                hidden={editorForm.type !== 'task'}
              >
                Task deadline{' '}
                <input
                  id="content-deadline"
                  type="date"
                  value={editorForm.deadline}
                  onChange={(e) =>
                    setEditorForm((prev) => ({ ...prev, deadline: e.target.value }))
                  }
                />
              </label>
            </div>

            <div className="materials-field">
              <label htmlFor="content-material">Materials link (optional)</label>
              <input
                id="content-material"
                type="url"
                placeholder="https://example.com/material"
                value={editorForm.material}
                onChange={(e) =>
                  setEditorForm((prev) => ({ ...prev, material: e.target.value }))
                }
              />

              <div className="upload-divider">
                <span>OR</span>
              </div>

              <label htmlFor="content-file" className="upload-label">
                <span aria-hidden="true">↑</span>
                Choose a file from your device
              </label>

              <input
                ref={fileInputRef}
                id="content-file"
                type="file"
                accept=".pdf,.ppt,.pptx,.doc,.docx,.mp4,.webm,.mov"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setEditorForm((prev) => ({
                    ...prev,
                    materialFileName: file ? file.name : '',
                  }));
                }}
              />

              <p id="selected-file-name" className="file-hint">
                {editorForm.materialFileName
                  ? `Selected: ${editorForm.materialFileName}`
                  : 'PDF, PowerPoint, Word, or video files'}
              </p>
            </div>

            <fieldset className="visibility-fieldset">
              <legend>Who can see this?</legend>
              <label className="radio-line">
                <input
                  type="radio"
                  name="visibility"
                  value="public"
                  checked={editorForm.visibility === 'public'}
                  onChange={() =>
                    setEditorForm((prev) => ({ ...prev, visibility: 'public' }))
                  }
                />{' '}
                Public — all committees
              </label>
              <label className="radio-line">
                <input
                  type="radio"
                  name="visibility"
                  value="specific"
                  checked={editorForm.visibility === 'specific'}
                  onChange={() =>
                    setEditorForm((prev) => ({ ...prev, visibility: 'specific' }))
                  }
                />{' '}
                Specific committees
              </label>
              <div
                className="committee-options"
                id="committee-options"
                hidden={editorForm.visibility === 'public'}
              >
                {COMMITTEES.map((committee) => (
                  <label key={committee}>
                    <input
                      type="checkbox"
                      value={committee}
                      checked={editorForm.targetCommittees.includes(committee)}
                      onChange={() => handleToggleCommittee(committee)}
                    />{' '}
                    {committee}
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="owner-note">
              Created by: <strong id="owner-label">{editorForm.owner}</strong> (owner
              committee is assigned from the signed-in account).
            </p>
            <div className="form-actions">
              <button
                className="button button-quiet"
                type="button"
                onClick={() => setEditorOpen(false)}
              >
                Cancel
              </button>
              <button className="button button-primary" type="submit">
                Save
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Details modal */}
      <div
        className="modal-backdrop"
        id="details-modal"
        hidden={!detailsOpen || !selectedItem}
        onClick={(e) => {
          if (e.target === e.currentTarget) setDetailsOpen(false);
        }}
      >
        {selectedItem && (
          <section
            className="modal modal-wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="details-title"
          >
            <div className="modal-header">
              <div>
                <p className="eyebrow" id="details-type-label">
                  {selectedItem.type.toUpperCase()} DETAILS
                </p>
                <h2 id="details-title">{selectedItem.title}</h2>
              </div>
              <button
                className="icon-button"
                type="button"
                aria-label="Close"
                onClick={() => setDetailsOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="detail-tabs">
              <button
                className={`detail-tab${activeDetailTab === 'details' ? ' is-active' : ''}`}
                type="button"
                onClick={() => setActiveDetailTab('details')}
              >
                Session Details
              </button>
              <button
                className={`detail-tab${activeDetailTab === 'scoring' ? ' is-active' : ''}`}
                type="button"
                onClick={() => setActiveDetailTab('scoring')}
              >
                Members &amp; Scoring
              </button>
            </div>

            <div id="details-panel" hidden={activeDetailTab !== 'details'}>
              <div className="detail-grid">
                <div className="detail-field">
                  <h3>Title</h3>
                  <p>{selectedItem.title}</p>
                </div>
                <div className="detail-field">
                  <h3>Owner Committee</h3>
                  <p>{selectedItem.owner}</p>
                </div>
                <div className="detail-field full">
                  <h3>Description</h3>
                  <p>{selectedItem.description || 'No description added.'}</p>
                </div>
                <div className="detail-field">
                  <h3>
                    {selectedItem.type === 'task' ? 'Task Date' : 'Session Date'}
                  </h3>
                  <p>{prettyDate(selectedItem.date)}</p>
                </div>
                {selectedItem.type === 'task' && (
                  <div className="detail-field">
                    <h3>Deadline</h3>
                    <p>{prettyDate(selectedItem.deadline)}</p>
                  </div>
                )}
                <div className="detail-field">
                  <h3>Visibility</h3>
                  <p>
                    {selectedItem.visibility === 'public'
                      ? 'Public — all committees'
                      : selectedItem.targetCommittees.join(', ') || selectedItem.owner}
                  </p>
                </div>
                <div className="detail-field full">
                  <h3>Materials</h3>
                  <div>
                    {selectedItem.material && (
                      <p>
                        <a
                          href={selectedItem.material}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Open material link ↗
                        </a>
                      </p>
                    )}
                    {selectedItem.materialFileName && (
                      <p>Selected file: {selectedItem.materialFileName}</p>
                    )}
                    {!selectedItem.material && !selectedItem.materialFileName && (
                      <p>No materials attached.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div id="scoring-panel" hidden={activeDetailTab !== 'scoring'}>
              <div className="scoring-notice" id="scoring-permission-note">
                {isQC
                  ? 'QC access: you can update scoring statuses and bonus points. The system calculates session points automatically.'
                  : 'View-only mode: only QC can record Attendance, Task scoring, Engagement, and Bonus. Total Points are calculated automatically.'}
              </div>
              <div className="table-scroll">
                <table className="scoring-table">
                  <thead>
                    <tr>
                      <th>Username</th>
                      <th>Committee</th>
                      <th>Attendance</th>
                      <th>Tasks</th>
                      <th>Engagement</th>
                      <th>Bonus</th>
                      <th>Session Points</th>
                      <th>Total Points</th>
                    </tr>
                  </thead>
                  <tbody id="scoring-body">
                    {sessionMembers.length > 0 ? (
                      sessionMembers.map((member) => {
                        const attPts = ATTENDANCE_POINTS[member.attendance] || 0;
                        const taskPts = TASK_POINTS[member.tasks] || 0;
                        const engPts = ENGAGEMENT_POINTS[member.engagement] || 0;
                        const sessPts = pointsForMember(member);
                        return (
                          <tr key={member.username}>
                            <td>
                              <strong>{member.name}</strong>
                              <br />
                              <small>@{member.username}</small>
                            </td>
                            <td>{member.committee}</td>
                            <td>
                              {isQC ? (
                                <select
                                  value={member.attendance}
                                  onChange={(e) =>
                                    handleMemberScoreChange(
                                      member.username,
                                      'attendance',
                                      e.target.value,
                                    )
                                  }
                                >
                                  {Object.keys(ATTENDANCE_POINTS).map((option) => (
                                    <option key={option} value={option}>
                                      {STATUS_LABELS[option] || option}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span>
                                  {STATUS_LABELS[member.attendance] || member.attendance}
                                </span>
                              )}
                              <br />
                              <small>
                                {attPts > 0 ? '+' : ''}
                                {attPts} pts
                              </small>
                            </td>
                            <td>
                              {isQC ? (
                                <select
                                  value={member.tasks}
                                  onChange={(e) =>
                                    handleMemberScoreChange(
                                      member.username,
                                      'tasks',
                                      e.target.value,
                                    )
                                  }
                                >
                                  {Object.keys(TASK_POINTS).map((option) => (
                                    <option key={option} value={option}>
                                      {STATUS_LABELS[option] || option}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span>
                                  {STATUS_LABELS[member.tasks] || member.tasks}
                                </span>
                              )}
                              <br />
                              <small>
                                {taskPts > 0 ? '+' : ''}
                                {taskPts} pts
                              </small>
                            </td>
                            <td>
                              {isQC ? (
                                <select
                                  value={member.engagement}
                                  onChange={(e) =>
                                    handleMemberScoreChange(
                                      member.username,
                                      'engagement',
                                      e.target.value,
                                    )
                                  }
                                >
                                  {Object.keys(ENGAGEMENT_POINTS).map((option) => (
                                    <option key={option} value={option}>
                                      {STATUS_LABELS[option] || option}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span>
                                  {STATUS_LABELS[member.engagement] || member.engagement}
                                </span>
                              )}
                              <br />
                              <small>+{engPts} pts</small>
                            </td>
                            <td>
                              {isQC ? (
                                <input
                                  aria-label={`Bonus points for ${member.name}`}
                                  type="number"
                                  min="0"
                                  step="1"
                                  value={member.bonus}
                                  onChange={(e) =>
                                    handleMemberScoreChange(
                                      member.username,
                                      'bonus',
                                      e.target.value,
                                    )
                                  }
                                />
                              ) : (
                                `+${member.bonus}`
                              )}
                            </td>
                            <td className="points">
                              {sessPts > 0 ? '+' : ''}
                              {sessPts}
                            </td>
                            <td>{member.totalPoints}</td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={8}>
                          No members belong to the selected committees.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="table-footnote">
                Points are calculated from recorded statuses. Only QC can edit scoring
                in this prototype.
              </p>
            </div>

            <div className="form-actions details-actions">
              <button
                className="button button-quiet"
                type="button"
                onClick={() => setDetailsOpen(false)}
              >
                Close
              </button>
              <button
                className="button button-primary"
                type="button"
                id="edit-content-button"
                hidden={activeDetailTab === 'scoring' || !canEdit(selectedItem)}
                onClick={() => {
                  setDetailsOpen(false);
                  openEditor(selectedItem.type, selectedItem);
                }}
              >
                Edit Details
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
