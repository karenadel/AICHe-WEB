# Chapter storage recovery

Chapter data remains in browser storage under `aiche.chapterStore.v1`.
Saves merge changes to different top-level fields and reject conflicting edits
to the same field. Browser storage has no atomic compare-and-swap across tabs.
Keep an independent export before recovery.

Unreadable chapter values remain in place. A recovery copy is written under
`aiche.chapterStore.recovery.v1`, with a numeric suffix when needed. If that
write fails, the operation reports `BACKUP_FAILED` and does not claim a copy
exists. The original storage error is available as the error's `cause`.

## Service-level restoration

There is no recovery UI. Use `restoreChapterBackup(storage, backupKey)` from
`src/services/chapterStorage.js` against an isolated copy first. The backup
must include all historical collections and pass reference validation. When
explicit membership history exists in the current store, a backup without it
is rejected.

For destructive differences or an unreadable current store, the function throws
`CONFIRM_RESTORE`. A future UI should display `error.details.differences` and
`error.details.currentInvalid`, explain the replacement, and ask the user to
confirm. Only after confirmation call the function again with
`{ confirmDestructive: true, confirmation: error.details.confirmation }`.
The confirmation is bound to the reviewed current and backup values. If either
changes, review again. The current raw value is backed up under
`aiche.chapterStore.beforeRestore.v1` before replacement. A backup or write
failure aborts restoration.

## Reset

Demo reset refuses explicit or legacy-derived memberships and existing chapter
activity, scores, reports or progress. It also refuses changed member records.
Where reset is allowed, the browser confirmation describes the seed replacement
and the original is backed up under `aiche.chapterStore.beforeReset.v1`.
Cancellation and failed writes leave the current value unchanged. Browser-local
copies are subject to quota, clearing and concurrent-tab limitations.
