# Membership and points

The chapter store remains the source of truth. A member has one `members.id`.
Each `memberships` record has its own ID, member ID, stable committee ID,
display name, position, status, joined date and optional ended date. Rejoining
creates a new record. The Database Members dialog allows existing leadership
accounts to add and end memberships.

Sessions and tasks retain their existing `owner` and `targetCommittees` fields.
New or edited records also store `organizerCommitteeId` and
`targetCommitteeIds`. Organizer visibility and the scoring audience are
separate. Public activities are available to all committees; specific activities
use the configured targets, or the owner when no targets are supplied.

Scores remain in `sessionScores`, `taskStatuses` and `eventAttendance`,
keyed by activity ID and member ID. `awardContexts` adds destination metadata
keyed by the JSON tuple of activity kind, activity ID and member ID. It contains
membership IDs and provenance, without a duplicate points amount. A session's
attendance, engagement and bonus share that destination. The chapter total
uses each existing score once. A score may be attributed to multiple explicitly
selected eligible periods, with the same amount in each.

Membership changes preserve the original scores and freeze legacy attribution.
A single membership matching the activity audience and date is marked
`legacy-inferred`. Ambiguous or undated records remain unassigned and still
contribute to chapter totals. The original raw store is backed up before
attribution metadata is first added. Existing explicit contexts are retained,
so retrying does not duplicate awards. Validation and persistence use the
chapter storage service.

Session and task progress is calculated from activity records and membership
periods. Existing academic `progressMeta` is chapter-level. Optional
`membershipProgress` records are keyed by membership ID; the application
does not infer academic results for a committee from chapter totals.
New monthly reports may reference a membership period. Existing member-keyed
reports retain their original association and are displayed without guessing a period.

The legacy `aiche.memberProgress.v1` service has no current page consumers.
It is left untouched because its sample member IDs and records do not establish
a reliable link to the chapter store. Importing it would require an explicit
identity and activity mapping.

Browser storage is local and has no atomic cross-tab transaction. This is a
frontend prototype, without server-enforced authorization. Historical records
with unknown membership dates or ambiguous destinations need review. There is
no historical correction workflow or independent per-destination score amount.
