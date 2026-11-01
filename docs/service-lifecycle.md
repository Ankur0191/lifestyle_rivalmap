# Service lifecycle and acceptance policy

Every platform capability and intelligence pillar has exactly one lifecycle status:

- `pending`: implementation has not started.
- `construction`: development, integration or acceptance testing is in progress.
- `live`: the service has met its production acceptance criteria.

Operational health is separate from lifecycle status. A Live service can be degraded or temporarily unavailable without losing its lifecycle maturity.

## Current Aspire baseline

### Platform capabilities

| Service | Status |
|---|---|
| Existing competitive monitoring foundation | Under construction |
| 12-pillar identity and navigation | Under construction |
| Global entity and relationship model | Pending |
| Evidence and event infrastructure | Pending |
| Opportunity lifecycle engine | Pending |
| Cross-pillar intelligence orchestration | Pending |

### Intelligence pillars

All twelve Aspire pillar entries begin as Pending. Existing code, mock dashboard entries or repository creation alone do not qualify a pillar as Live.

## Minimum acceptance before Live

A service must have:

1. A documented purpose and owner.
2. Its repository and version recorded where applicable.
3. A tested contract and schema.
4. A working data path.
5. Persisted output that can be inspected.
6. Evidence provenance for intelligence findings.
7. Retry, idempotency and recovery tests where jobs are involved.
8. Integration tests.
9. Production deployment verification.
10. An explicit acceptance decision.

Status changes should be made through a reviewed service manifest or controlled release process. The UI must not infer Live merely from a successful GitHub Actions workflow run.
