import { useEffect, useRef, useState } from 'react';
import Navbar from '../../components/navbar/Navbar';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useModalEscape } from '../../hooks/useModalEscape';
import { AwardDestination, useAwardSelections } from '../../components/AwardDestination';
import { activityVisibleToMember, activityCommitteeMetadata, eligibleMemberships, writeAwardContext, awardKey } from '../../services/activityContext';
import {
  COMMITTEES,
  ENGAGEMENT_STATUS_POINTS,
  MEETING_ATTENDANCE_POINTS,
  STATUS_LABELS,
  TASK_STATUS_POINTS,
  calculateMemberPoints,
  getMemberScoreForSession,
  getMemberTaskStatus,
  getSessionPointsForMember,
  readChapterStore,
  resetChapterStore,
  saveChapterStore,
} from '../../services/chapterStore';
import {
  createBackendSession,
  getBackendSessionDetail,
  listBackendSessions,
  overlayBackendSession,
  saveBackendSessionScoring,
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
  const { currentUser, hasFullAccess, isQC } = useAuth();

  const [store, setStore] = useState(() => readChapterStore());
  const [backendSessions, setBackendSessions] = useState([]);
  const [backendLoading, setBackendLoading] = useState(true);
  const [backendError, setBackendError] = useState('');
  const [actionStatus, setActionStatus] = useState(null);
  const [backendDetail, setBackendDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [scoreForm, setScoreForm] = useState({
    user_id: '',
    attendance_status: 'on-time',
    task_status: 'on-time',
    engagement_status: 'active',
    bonus_points: 0,
  });
  const [scorePending, setScorePending] = useState(false);
  const [scoreStatus, setScoreStatus] = useState(null);
  const awardSelections = useAwardSelections();

  useEffect(() => {
    let cancelled = false;
    setBackendLoading(true);
    setBackendError('');
    listBackendSessions()
      .then((items) => {
        if (!cancelled) setBackendSessions(items);
      })
      .catch((error) => {
        if (cancelled) return;
        setBackendSessions([]);
        setBackendError(
          error?.status === 403
            ? 'Backend sessions are not available for this account.'
            : error?.message || 'Could not load sessions from the backend.',
        );
      })
      .finally(() => {
        if (!cancelled) setBackendLoading(false);
      });
    return () => { cancelled = true; };
  }, []);
  const [activeFilter, setActiveFilter] = useState('all');
  const [addMenuOpen, setAddMenuOpen] = useState(false);

  const isLeadership = hasFullAccess();
  const qcUser = isQC();
  const isMember = currentUser?.role === 'member';
  const isCommitteeAdmin = currentUser?.role === 'committee_admin' && !qcUser;
  const canScore = qcUser || isLeadership;
  const canAddContent = isLeadership || isCommitteeAdmin;
  const userCommittee = currentUser?.committee || 'Marketing';

  const [editorOpen, setEditorOpen] = useState(false);
  const fileInputRef = useRef(null);
  const [editorForm, setEditorForm] = useState({
    id: null,
    type: 'session',
    title: '',
    description: '',
    date: new Date().toISOString().slice(0, 10),
    time: '10:00 AM',
    deadline: '',
    sessionId: '',
    material: '',
    materialFileName: '',
    visibility: 'specific',
    targetCommittees: [userCommittee],
    owner: userCommittee,
    status: 'Upcoming',
  });

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [activeDetailTab, setActiveDetailTab] = useState('details');

  useModalEscape(editorOpen, () => setEditorOpen(false));
  useModalEscape(detailsOpen, () => setDetailsOpen(false));

  const allItems = [...backendSessions, ...(store.sessions || []), ...(store.tasks || [])];

  const isVisibleToUser = (item) => {
    if (isLeadership || qcUser) return true;
    if (item.source === 'backend') {
      if (item.visibility === 'public') return true;
      const targets = item.targetCommittees || [];
      if (isMember) return targets.includes(userCommittee) || item.owner === userCommittee;
      return (
        item.owner === userCommittee ||
        targets.includes(userCommittee) ||
        targets.length === 0
      );
    }
    if (isCommitteeAdmin) {
      return (
        item.owner === userCommittee ||
        (item.visibility === 'specific' &&
          (item.targetCommittees || []).includes(userCommittee))
      );
    }
    // Member: their committee + Public
    return activityVisibleToMember(store, item, currentUser?.id);
  };

  const canEditItem = (item) => {
    if (!item) return false;
    if (isLeadership) return true;
    if (isCommitteeAdmin) return item.owner === userCommittee;
    return false;
  };

  const visibleItems = allItems.filter(isVisibleToUser);
  const filteredItems =
    activeFilter === 'public'
      ? visibleItems.filter((item) => item.visibility === 'public')
      : activeFilter === 'committee'
        ? visibleItems.filter(
            (item) =>
              item.visibility === 'specific' &&
              (isMember ? activityVisibleToMember(store, item, currentUser?.id) :
                item.owner === userCommittee || (item.targetCommittees || []).includes(userCommittee)),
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
    const defaultOwner = isLeadership ? item?.owner || COMMITTEES[0] : userCommittee;
    setEditorForm({
      id: item ? item.id : null,
      type: item ? item.type : type,
      title: item?.title || '',
      description: item?.description || '',
      date: item?.date || new Date().toISOString().slice(0, 10),
      time: item?.time || '10:00 AM',
      deadline: item?.deadline || '',
      sessionId: item?.sessionId || '',
      material: item?.material || '',
      materialFileName: item?.materialFileName || '',
      visibility: item?.visibility || 'specific',
      targetCommittees: item
        ? [...(item.targetCommittees || [])]
        : [defaultOwner],
      owner: defaultOwner,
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

  const handleEditorSubmit = async (event) => {
    event.preventDefault();
    const id = editorForm.id;
    const existing = id ? allItems.find((item) => item.id === id) : null;
    if (existing && !canEditItem(existing)) {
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
    setActionStatus(null);

    // Backend-managed session: editing uses the clearly separated local overlay
    // because the backend contract has no session update endpoint.
    if (existing?.source === 'backend') {
      try {
        const updated = overlayBackendSession(existing, editorForm);
        setBackendSessions((prev) =>
          prev.map((item) => (String(item.id) === String(updated.id) ? updated : item)),
        );
        setActionStatus({
          type: 'info',
          message: `"${updated.title}" changes were saved locally. The backend does not support updating sessions, so the original backend values are unchanged.`,
        });
        setEditorOpen(false);
      } catch (error) {
        setActionStatus({ type: 'error', message: error?.message || 'Could not save the local session edit.' });
      }
      return;
    }

    // New sessions are created on the backend. Unsupported fields (time,
    // materials, target committees) are stored in the local overlay.
    if (!existing && editorForm.type === 'session') {
      try {
        const created = await createBackendSession(
          editorForm,
          isLeadership ? editorForm.owner : userCommittee,
        );
        setBackendSessions((prev) => [created, ...prev]);
        setActionStatus({
          type: 'success',
          message: `Session "${created.title}" created on the backend.`,
        });
        setEditorOpen(false);
      } catch (error) {
        setActionStatus({
          type: 'error',
          message: error?.message || 'Could not create the session on the backend.',
        });
      }
      return;
    }

    const prefix = editorForm.type === 'session' ? 'sess' : 'task';
    let committeeMetadata;
    try { committeeMetadata = activityCommitteeMetadata(existing?.owner || editorForm.owner, targetCommittees); }
    catch (error) { alert(error.message); return; }
    const record = {
      ...existing,
      id: id || `${prefix}_${Date.now()}`,
      type: editorForm.type,
      title: editorForm.title.trim(),
      description: editorForm.description.trim(),
      date: editorForm.date,
      time: editorForm.type === 'session' ? editorForm.time.trim() || '10:00 AM' : undefined,
      deadline: editorForm.type === 'task' ? editorForm.deadline : '',
      sessionId: editorForm.type === 'task' ? editorForm.sessionId : undefined,
      material: editorForm.material.trim(),
      materialFileName: editorForm.materialFileName || '',
      owner: existing?.owner || editorForm.owner,
      visibility: editorForm.visibility,
      targetCommittees,
      ...committeeMetadata,
      status: editorForm.status || (editorForm.type === 'task' ? 'Open' : 'Upcoming'),
    };

    const nextStore = { ...store };
    if (editorForm.type === 'session') {
      const list = [...(store.sessions || [])];
      const idx = list.findIndex((s) => s.id === record.id);
      if (idx >= 0) list[idx] = record;
      else list.unshift(record);
      nextStore.sessions = list;
    } else {
      const list = [...(store.tasks || [])];
      const idx = list.findIndex((t) => t.id === record.id);
      if (idx >= 0) list[idx] = record;
      else list.unshift(record);
      nextStore.tasks = list;
    }

    if (!saveChapterStore(nextStore)) return;
    setStore(nextStore);
    setActionStatus({
      type: 'info',
      message: editorForm.type === 'task'
        ? 'Task saved in the local workspace (the backend has no task endpoints).'
        : 'Local session saved in the local workspace.',
    });
    setEditorOpen(false);
  };

  const openDetails = (id) => {
    setSelectedItemId(id);
    setActiveDetailTab('details');
    setDetailsOpen(true);
  };

  const selectedItem = allItems.find((entry) => entry.id === selectedItemId) || null;
  useEffect(() => {
    let cancelled = false;
    if (!detailsOpen || selectedItem?.source !== 'backend') {
      setBackendDetail(null);
      setDetailError('');
      setDetailLoading(false);
      return undefined;
    }
    setDetailLoading(true);
    setDetailError('');
    getBackendSessionDetail(selectedItem.backendId)
      .then((data) => {
        if (!cancelled) setBackendDetail(data);
      })
      .catch((error) => {
        if (cancelled) return;
        setBackendDetail(null);
        setDetailError(error?.message || 'Could not load backend session details.');
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => { cancelled = true; };
  }, [detailsOpen, selectedItemId]);

  const linkedTasksForSelected =
    selectedItem?.type === 'session'
      ? (store.tasks || []).filter((t) => t.sessionId === selectedItem.id)
      : selectedItem?.type === 'task'
        ? [selectedItem]
        : [];

  const sessionMembers = (store.members || []).filter((member) => {
    if (isMember) {
      return member.id === currentUser?.id;
    }
    return Boolean(selectedItem && (eligibleMemberships(store, selectedItem.type, selectedItem.id, member.id).length ||
      (selectedItem.type === 'session' ? store.sessionScores : store.taskStatuses)?.[`${selectedItem.id}:${member.id}`]));
  });

  const prepareAward = (kind, activityId, memberId) => {
    try {
      return writeAwardContext(store, kind, activityId, memberId, awardSelections.selections[awardKey(kind, activityId, memberId)]);
    } catch (error) { alert(error.message); return null; }
  };

  const updateSessionScore = (sessionId, memberId, patch) => {
    if (!canScore) return;
    const base = prepareAward('session', sessionId, memberId);
    if (!base) return;
    const key = `${sessionId}:${memberId}`;
    const existing = getMemberScoreForSession(store, sessionId, memberId);
    const nextStore = {
      ...base,
      sessionScores: {
        ...(store.sessionScores || {}),
        [key]: {
          ...(store.sessionScores?.[key] || {}),
          ...existing,
          ...patch,
          updatedAt: new Date().toISOString().slice(0, 10),
        },
      },
    };
    if (saveChapterStore(nextStore)) setStore(nextStore);
  };

  const updateTaskStatus = (taskId, memberId, status) => {
    if (!canScore) return;
    const base = prepareAward('task', taskId, memberId);
    if (!base) return;
    const key = `${taskId}:${memberId}`;
    const nextStore = {
      ...base,
      taskStatuses: {
        ...(store.taskStatuses || {}),
        [key]: {
          ...(store.taskStatuses?.[key] || {}),
          status,
          updatedAt: new Date().toISOString().slice(0, 10),
        },
      },
    };
    if (saveChapterStore(nextStore)) setStore(nextStore);
  };

  const handleResetDemo = () => {
    const fresh = resetChapterStore();
    if (fresh) setStore(fresh);
  };

  const sessionTargetForScoring =
    selectedItem?.type === 'session'
      ? selectedItem
      : selectedItem?.sessionId
        ? (store.sessions || []).find((s) => s.id === selectedItem.sessionId) || null
        : null;

  const handleBackendScoreSubmit = async (event) => {
    event.preventDefault();
    if (scorePending || selectedItem?.source !== 'backend') return;
    setScoreStatus(null);
    const userId = Number(scoreForm.user_id);
    const bonus = Number(scoreForm.bonus_points || 0);
    if (!Number.isInteger(userId) || userId <= 0) {
      setScoreStatus({ type: 'error', message: 'User ID must be a positive integer.' });
      return;
    }
    if (!Number.isInteger(bonus)) {
      setScoreStatus({ type: 'error', message: 'Bonus points must be an integer.' });
      return;
    }
    setScorePending(true);
    try {
      await saveBackendSessionScoring(selectedItem.backendId, {
        user_id: userId,
        attendance_status: scoreForm.attendance_status,
        task_status: scoreForm.task_status,
        engagement_status: scoreForm.engagement_status,
        bonus_points: bonus,
      });
      const fresh = await getBackendSessionDetail(selectedItem.backendId);
      setBackendDetail(fresh);
      setScoreForm((prev) => ({ ...prev, user_id: '' }));
      setScoreStatus({ type: 'success', message: `Scoring saved for user #${userId}.` });
    } catch (error) {
      setScoreStatus({
        type: 'error',
        message: error?.message || 'Could not save backend scoring.',
      });
    } finally {
      setScorePending(false);
    }
  };

  return (
    <div className="page-sessions">
      <Navbar />

      <main className="sessions-page">
        <section className="page-heading">
          <div>
            <p className="eyebrow">
              {isMember ? 'MEMBER PORTAL / SESSIONS' : 'ADMIN DASHBOARD / SESSIONS'}
            </p>
            <h1>Sessions Management</h1>
            <p className="page-subtitle">
              Manage sessions and tasks and member participation.
            </p>
          </div>
          <div className="heading-actions">
            {!isMember && (
              <button
                className="button button-quiet"
                type="button"
                onClick={handleResetDemo}
              >
                Reset demo data
              </button>
            )}
            {canAddContent && (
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
            )}
          </div>
        </section>

        {(backendLoading || backendError || actionStatus) && (
          <div className="session-status-stack">
            {backendLoading && (
              <p className="api-status api-status--loading" role="status">
                Loading backend sessions…
              </p>
            )}
            {backendError && (
              <p className="api-status api-status--error" role="alert">
                {backendError} Local session/task data remains available below.
              </p>
            )}
            {actionStatus && (
              <p className={`api-status api-status--${actionStatus.type}`} role="status">
                {actionStatus.message}
              </p>
            )}
          </div>
        )}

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
              <h2>{isLeadership || qcUser ? 'All Sessions & Tasks' : 'Your Sessions'}</h2>
              <p>Browse sessions and tasks available to your scope.</p>
            </div>
          </div>
          <div className="filter-row" role="tablist" aria-label="Filter sessions and tasks">
            {[
              { key: 'all', label: 'All' },
              { key: 'public', label: 'Public' },
              ...(!isLeadership && !qcUser
                ? [{ key: 'committee', label: 'My Committee' }]
                : []),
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
                    <span className="visibility-tag">{item.status}</span>
                    {item.source === 'backend' ? (
                      <span className="api-badge api-badge--backend">Backend</span>
                    ) : (
                      <span className="api-badge api-badge--local">Local workspace</span>
                    )}
                    {item.localOverlay && (
                      <span className="api-badge api-badge--local">Local edit</span>
                    )}
                  </div>
                  <p className="content-description">
                    {item.description || 'No description added yet.'}
                  </p>
                  <div className="content-meta">
                    <span>▦ {prettyDate(item.date)}</span>
                    {item.type === 'session' && item.time && <span>◷ {item.time}</span>}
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
              {editorForm.type === 'session' ? (
                <label>
                  Time{' '}
                  <input
                    type="text"
                    placeholder="e.g. 10:00 AM"
                    value={editorForm.time}
                    onChange={(e) =>
                      setEditorForm((prev) => ({ ...prev, time: e.target.value }))
                    }
                  />
                </label>
              ) : (
                <label className="deadline-field" id="deadline-field">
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
              )}
            </div>

            {editorForm.type === 'task' && (
              <label>
                Link to Session (optional){' '}
                <select
                  value={editorForm.sessionId}
                  onChange={(e) =>
                    setEditorForm((prev) => ({ ...prev, sessionId: e.target.value }))
                  }
                >
                  <option value="">Standalone task (not linked)</option>
                  {(store.sessions || [])
                    .filter((s) => isLeadership || s.owner === userCommittee)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.owner})
                      </option>
                    ))}
                </select>
              </label>
            )}

            <label>
              Status{' '}
              <select
                value={editorForm.status}
                onChange={(e) =>
                  setEditorForm((prev) => ({ ...prev, status: e.target.value }))
                }
              >
                {editorForm.type === 'session' ? (
                  <>
                    <option value="Upcoming">Upcoming</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </>
                ) : (
                  <>
                    <option value="Open">Open</option>
                    <option value="Completed">Completed</option>
                  </>
                )}
              </select>
            </label>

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
              Created by: <strong id="owner-label">{editorForm.owner}</strong>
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
                <h2 id="details-title">
                  {selectedItem.title}
                  {selectedItem.source === 'backend' ? (
                    <span className="api-badge api-badge--backend">Backend</span>
                  ) : (
                    <span className="api-badge api-badge--local">Local workspace</span>
                  )}
                </h2>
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
                  <h3>Committee</h3>
                  <p>{selectedItem.owner}</p>
                </div>
                <div className="detail-field">
                  <h3>
                    {selectedItem.type === 'task' ? 'Task Date' : 'Session Date'}
                  </h3>
                  <p>{prettyDate(selectedItem.date)}</p>
                </div>
                {selectedItem.type === 'session' ? (
                  <div className="detail-field">
                    <h3>Time</h3>
                    <p>{selectedItem.time || '—'}</p>
                  </div>
                ) : (
                  <div className="detail-field">
                    <h3>Deadline</h3>
                    <p>{prettyDate(selectedItem.deadline)}</p>
                  </div>
                )}
                <div className="detail-field">
                  <h3>Status</h3>
                  <p>{selectedItem.status}</p>
                </div>
                <div className="detail-field">
                  <h3>Visibility</h3>
                  <p>
                    {selectedItem.visibility === 'public'
                      ? 'Public — all committees'
                      : selectedItem.targetCommittees.join(', ') || selectedItem.owner}
                  </p>
                </div>
                <div className="detail-field full">
                  <h3>Description</h3>
                  <p>{selectedItem.description || 'No description added.'}</p>
                </div>
                {selectedItem.type === 'session' && (
                  <div className="detail-field full">
                    <h3>Tasks</h3>
                    {linkedTasksForSelected.length > 0 ? (
                      <ul className="linked-tasks-list">
                        {linkedTasksForSelected.map((t) => (
                          <li key={t.id}>
                            <strong>{t.title}</strong> — Deadline: {prettyDate(t.deadline)} ({t.status})
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>No tasks linked to this session.</p>
                    )}
                  </div>
                )}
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
                {canScore
                  ? 'QC / Leadership access: record Attendance, Tasks, Engagement, and Bonus (+). All totals are calculated automatically.'
                  : isMember
                    ? 'Member view: showing your own recorded scores (read-only).'
                    : 'View-only mode: only QC or Leadership can record Attendance, Task scoring, Engagement, and Bonus.'}
              </div>
              {selectedItem?.source === 'backend' ? (
                <div className="backend-scoring-panel">
                  {detailLoading && (
                    <p className="api-status api-status--loading" role="status">
                      Loading backend scoring records…
                    </p>
                  )}
                  {detailError && (
                    <p className="api-status api-status--error" role="alert">
                      {detailError}
                    </p>
                  )}
                  {!detailLoading && !detailError && (
                    <>
                      <p className="api-status api-status--info">
                        Backend scoring rows from GET /api/sessions/{selectedItem.backendId}. Editing
                        them requires numeric member IDs, but the backend does not document a members
                        list endpoint. Local scoring below remains available for local workspace
                        sessions and tasks.
                      </p>
                      <div className="table-scroll">
                        <table className="scoring-table">
                          <thead>
                            <tr>
                              <th>User ID</th>
                              <th>Attendance</th>
                              <th>Task</th>
                              <th>Engagement</th>
                              <th>Bonus</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(backendDetail?.scoring || []).length > 0 ? (
                              backendDetail.scoring.map((row) => (
                                <tr key={row.id}>
                                  <td>{row.user_id}</td>
                                  <td>{row.attendance_status}</td>
                                  <td>{row.task_status}</td>
                                  <td>{row.engagement_status}</td>
                                  <td>{row.bonus_points}</td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td colSpan={5}>No backend scoring records for this session yet.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                      <form className="backend-score-form" onSubmit={handleBackendScoreSubmit} style={{ marginTop: 14 }}>
                        <h3>Save scoring</h3>
                        <p className="note">
                          POST /api/sessions/{selectedItem.backendId}/scoring requires numeric user IDs and
                          status strings. Status values below follow the existing frontend scoring codes.
                        </p>
                        <div className="form-grid">
                          <label>
                            User ID
                            <input
                              type="number"
                              min="1"
                              step="1"
                              required
                              value={scoreForm.user_id}
                              onChange={(e) =>
                                setScoreForm((prev) => ({ ...prev, user_id: e.target.value }))
                              }
                            />
                          </label>
                          <label>
                            Attendance
                            <select
                              value={scoreForm.attendance_status}
                              onChange={(e) =>
                                setScoreForm((prev) => ({ ...prev, attendance_status: e.target.value }))
                              }
                            >
                              <option value="on-time">On time</option>
                              <option value="late-15">Late up to 15 min</option>
                              <option value="late-over-15">Late over 15 min</option>
                              <option value="absent-excused">Absent (excused)</option>
                              <option value="absent-unexcused">Absent (unexcused)</option>
                            </select>
                          </label>
                          <label>
                            Task
                            <select
                              value={scoreForm.task_status}
                              onChange={(e) =>
                                setScoreForm((prev) => ({ ...prev, task_status: e.target.value }))
                              }
                            >
                              <option value="on-time">On time</option>
                              <option value="late">Late</option>
                              <option value="not-submitted">Not submitted</option>
                            </select>
                          </label>
                          <label>
                            Engagement
                            <select
                              value={scoreForm.engagement_status}
                              onChange={(e) =>
                                setScoreForm((prev) => ({ ...prev, engagement_status: e.target.value }))
                              }
                            >
                              <option value="active">Engaged</option>
                              <option value="not-engaged">Not engaged</option>
                            </select>
                          </label>
                          <label>
                            Bonus points
                            <input
                              type="number"
                              step="1"
                              value={scoreForm.bonus_points}
                              onChange={(e) =>
                                setScoreForm((prev) => ({ ...prev, bonus_points: e.target.value }))
                              }
                            />
                          </label>
                        </div>
                        <button type="submit" className="button button-primary" disabled={scorePending}>
                          {scorePending ? 'Saving…' : 'Save scoring'}
                        </button>
                        {scoreStatus && (
                          <p className={`api-status api-status--${scoreStatus.type}`} role="status">
                            {scoreStatus.message}
                          </p>
                        )}
                      </form>
                    </>
                  )}
                </div>
              ) : (
              <>
              <div className="table-scroll">
                <table className="scoring-table">
                  <thead>
                    <tr>
                      <th>Username</th>
                      <th>Attendance</th>
                      <th>Tasks</th>
                      <th>Engagement</th>
                      <th>Bonus</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody id="scoring-body">
                    {sessionMembers.length > 0 ? (
                      sessionMembers.map((member) => {
                        const sessScore = sessionTargetForScoring
                          ? getMemberScoreForSession(
                              store,
                              sessionTargetForScoring.id,
                              member.id,
                            )
                          : { attendance: '', engagement: '', bonus: 0 };

                        const attPts =
                          MEETING_ATTENDANCE_POINTS[sessScore.attendance] || 0;
                        const engPts =
                          ENGAGEMENT_STATUS_POINTS[sessScore.engagement] || 0;
                        const sessionPts = sessionTargetForScoring
                          ? getSessionPointsForMember(
                              store,
                              sessionTargetForScoring,
                              member.id,
                            )
                          : 0;
                        const memberTotal = calculateMemberPoints(store, member.id).total;

                        return (
                          <tr key={member.id}>
                            <td>
                              <strong>{member.name}</strong>
                              <br />
                              <small>
                                @{member.username}
                              </small>
                              {canScore && sessionTargetForScoring && <AwardDestination {...awardSelections} store={store}
                                kind="session" activityId={sessionTargetForScoring.id} memberId={member.id} />}
                            </td>
                            <td>
                              {sessionTargetForScoring ? (
                                <>
                                  {canScore ? (
                                    <select
                                      value={sessScore.attendance}
                                      onChange={(e) =>
                                        updateSessionScore(
                                          sessionTargetForScoring.id,
                                          member.id,
                                          { attendance: e.target.value },
                                        )
                                      }
                                    >
                                      {Object.keys(MEETING_ATTENDANCE_POINTS).map(
                                        (option) => (
                                          <option key={option} value={option}>
                                            {STATUS_LABELS[option]}
                                          </option>
                                        ),
                                      )}
                                    </select>
                                  ) : (
                                    <span>{STATUS_LABELS[sessScore.attendance]}</span>
                                  )}
                                  <br />
                                  <small>
                                    {attPts > 0 ? '+' : ''}
                                    {attPts} pts
                                  </small>
                                </>
                              ) : (
                                <span>—</span>
                              )}
                            </td>
                            <td>
                              {linkedTasksForSelected.length > 0 ? (
                                linkedTasksForSelected.map((task) => {
                                  const ts = getMemberTaskStatus(
                                    store,
                                    task.id,
                                    member.id,
                                  );
                                  const tPts = TASK_STATUS_POINTS[ts.status] || 0;
                                  return (
                                    <div key={task.id} className="task-score-row">
                                      <small>{task.title}: </small>
                                      {canScore && <AwardDestination {...awardSelections} store={store}
                                        kind="task" activityId={task.id} memberId={member.id} />}
                                      {canScore ? (
                                        <select
                                          value={ts.status}
                                          onChange={(e) =>
                                            updateTaskStatus(
                                              task.id,
                                              member.id,
                                              e.target.value,
                                            )
                                          }
                                        >
                                          {Object.keys(TASK_STATUS_POINTS).map(
                                            (option) => (
                                              <option key={option} value={option}>
                                                {STATUS_LABELS[option]}
                                              </option>
                                            ),
                                          )}
                                        </select>
                                      ) : (
                                        <span>{STATUS_LABELS[ts.status]}</span>
                                      )}{' '}
                                      <small>
                                        ({tPts > 0 ? '+' : ''}
                                        {tPts} pts)
                                      </small>
                                    </div>
                                  );
                                })
                              ) : (
                                <span>No linked task</span>
                              )}
                            </td>
                            <td>
                              {sessionTargetForScoring ? (
                                <>
                                  {canScore ? (
                                    <select
                                      value={sessScore.engagement}
                                      onChange={(e) =>
                                        updateSessionScore(
                                          sessionTargetForScoring.id,
                                          member.id,
                                          { engagement: e.target.value },
                                        )
                                      }
                                    >
                                      {Object.keys(ENGAGEMENT_STATUS_POINTS).map(
                                        (option) => (
                                          <option key={option} value={option}>
                                            {STATUS_LABELS[option]}
                                          </option>
                                        ),
                                      )}
                                    </select>
                                  ) : (
                                    <span>{STATUS_LABELS[sessScore.engagement]}</span>
                                  )}
                                  <br />
                                  <small>+{engPts} pts</small>
                                </>
                              ) : (
                                <span>—</span>
                              )}
                            </td>
                            <td>
                              {sessionTargetForScoring ? (
                                <div className="bonus-cell">
                                  <span>+{sessScore.bonus}</span>
                                  {canScore && (
                                    <button
                                      type="button"
                                      className="bonus-plus-btn"
                                      title="Add +1 bonus point"
                                      onClick={() =>
                                        updateSessionScore(
                                          sessionTargetForScoring.id,
                                          member.id,
                                          { bonus: sessScore.bonus + 1 },
                                        )
                                      }
                                    >
                                      +
                                    </button>
                                  )}
                                </div>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="points">
                              <strong>
                                {sessionPts > 0 ? '+' : ''}
                                {sessionPts}
                              </strong>
                              <br />
                              <small>Overall: {memberTotal}</small>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6}>
                          No members belong to the selected committees.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="table-footnote">
                Fixed points — Meeting: on time +2, ≤15m +1, &gt;15m 0, excused 0,
                unexcused −1 · Task: on time +2, late 0, not submitted −1 · Engagement: +1.
              </p>
              </>
              )}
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
                hidden={activeDetailTab === 'scoring' || !canEditItem(selectedItem)}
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
