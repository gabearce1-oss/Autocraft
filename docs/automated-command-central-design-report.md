# Automated Command Central Expanded Design Report

## Executive summary

The strongest design for Automated Command Central is not one giant replacement app. It should be a **control plane** above existing systems that turns scattered inputs into one canonical stream of tasks, deadlines, documents, contact actions, approvals, and audit records.

Recommended architecture inputs:

- Gmail watches + mailbox history for intake.
- Drive changes for knowledge updates.
- Calendar free/busy + focus-time events for bandwidth management.
- HubSpot CRM objects/webhooks for relationship-state sync.
- GitHub webhooks for engineering signals.
- Optional Figma comment/file webhooks for design-review work.

This preserves speed while enforcing governance. Claude should classify, propose, draft, reserve time, and enrich records—but should not perform high-risk actions (external send, sensitive record edits, destructive actions) without explicit approval.

Assumptions are explicit in this report: HubSpot subscription details are unconfirmed; GitHub implementation scope is `gabearce1-oss/claude` and `gabearce1-oss/Case-Vault`; TruthEngine360 and FairCase Vault are private systems pending final authenticated connector contracts.

---

## Connector inventory and current-state findings

Enabled connector inventory used for implementation scope in this run:

| Enabled connector | Operational role |
|---|---|
| gmail | Primary intake and trigger layer |
| google_calendar | Time authority for capacity checks and scheduling |
| google_drive | Knowledge base, template library, generated artifact store |
| github | Engineering workflow source for selected repos |
| Figma | Optional design-review task source |

Key findings:

1. Workload is multi-program and mixed-horizon (reactive + strategic + evidence + engineering).
2. Current pain is governance/lifecycle fragmentation more than tool absence.
3. Naming, staging, and retrieval discipline must be fixed before scaling automation.

---

## Architecture and control model

### Reference architecture

```text
[Gmail / Drive / Calendar / GitHub / HubSpot / Figma / Private Connectors]
                               |
                               v
                      [Event Intake Bus]
                               |
                               v
                 [Normalizer + Entity Resolver]
                               |
                               v
             [Claude Decision Engine + Policy Layer]
                       /                     \
                      v                       v
               [Approval Queue]       [Auto-approved Path]
                       \                     /
                        v                   v
                        [Execution Services]
            /             |             |             \
           v              v             v              v
      [Task Store]   [Calendar API] [Drive/Docs]  [HubSpot/Private]
                               |
                               v
              [Morning Brief + Weekly Operations Report]
```

### Core components

- Normalizer for canonical event envelopes.
- Decision engine for classification + rationale + confidence.
- Approval service for policy-gated mutations.
- Scheduler for free/busy-aware task placement.
- Document factory for template-driven artifact generation.
- CRM sync adapter for contact/task/note updates.
- Immutable audit ledger with rollback pointers.

### Security model

- Connector-segmented credentials/tokens.
- Per-mailbox watch expiration and replay cursors.
- Idempotency keys on mutating services.
- Before/after snapshots for all writes.
- Least-privilege scopes by connector and action type.

---

## HubSpot and MeisterTask role split

HubSpot and a MeisterTask-style board solve different problems:

- HubSpot: relationship system of record.
- Board: execution-state projection and daily operating workflow.

Recommended split:

- Command Central = operational orchestration master.
- HubSpot = relationship truth.
- MeisterTask-style board = execution interface (not dual-master).

---

## Integration blueprint

### Mailbox-specific design

| Mailbox | Auth pattern | Intake pattern | Default write authority | Policy notes |
|---|---|---|---|---|
| `gabearce1@gmail.com` | Per-user OAuth | `users.watch` + `history.list` + metadata-first reads | labels + drafts; send off by default | Most flexible intake channel |
| `gtarce@usc.edu` | Per-user OAuth | same | drafts only when approved | Highest-sensitivity default policy |
| `garce@albavoice.org` | Per-user OAuth / domain model | same | labels/drafts + approved CRM/doc writes | Controlled automation where domain policy allows |
| `garce@qtruthengine360.org` | Per-user OAuth / domain model | same | labels/drafts + domain-specific routing | High-value domain intake |

### Platform integration specifications

| System | Read strategy | Write strategy | Recommended use |
|---|---|---|---|
| Gmail | watch + history replay + metadata-first fetch | labels, drafts, approved sends | intake, triage, provenance |
| Google Calendar | freeBusy + selected event reads | focus blocks/reminders/deadline slots | bandwidth shaping |
| Google Drive | corpus/shared-drive index + changes | copy templates, move/stage, metadata updates | knowledge and artifacts |
| Google Docs | template + revision reads | `batchUpdate` structured drafting | memo/brief/reply generation |
| Google Sheets | dashboard/scorecard reads | batch value/structure updates | KPI/SLA reporting |
| HubSpot CRM | contacts/associations/tasks/notes reads | contact upsert + task/note append | relationship system of record |
| GitHub | webhooks + conditional reads | issue/PR comment + workflow triggers | engineering execution for selected repos |
| Figma | file/node/comment reads + webhooks | comment-driven notifications | optional design-review intake |
| TruthEngine360 | private connector | controlled query/append tools | evidence/research subsystem |
| FairCase Vault | private connector | controlled query/append tools | case/evidence subsystem |

### Sample API call sequence

```http
# 1) Renew Gmail watch
POST https://gmail.googleapis.com/gmail/v1/users/{mailbox}/watch

# 2) Replay mailbox history
GET https://gmail.googleapis.com/gmail/v1/users/{mailbox}/history?startHistoryId={cursor}

# 3) Fetch metadata first
GET https://gmail.googleapis.com/gmail/v1/users/{mailbox}/messages/{message_id}?format=metadata

# 4) Internal classification
POST /internal/classify-email

# 5) Create/update canonical task
POST /internal/tasks

# 6) Check free/busy
POST https://www.googleapis.com/calendar/v3/freeBusy

# 7) Create focus block if approved
POST https://www.googleapis.com/calendar/v3/calendars/primary/events

# 8) Upsert HubSpot contact
POST https://api.hubapi.com/crm/objects/{version}/contacts/batch/upsert

# 9) Create HubSpot task
POST https://api.hubapi.com/crm/objects/{version}/tasks

# 10) Append HubSpot note
POST https://api.hubapi.com/crm/objects/{version}/notes

# 11) Mark email triaged
POST https://gmail.googleapis.com/gmail/v1/users/{mailbox}/messages/{message_id}/modify
```

---

## Workflow intelligence and execution design

### Claude’s role as principal workflow engine

Claude should be tool-governed and policy-constrained. It must output decision rationale and confidence, and route risky writes through approval gates.

Minimum tool surface:

```json
[
  {"name":"fetch_mail_delta","writes":false},
  {"name":"get_message_context","writes":false},
  {"name":"create_or_update_task","writes":true},
  {"name":"propose_calendar_slots","writes":false},
  {"name":"generate_document_from_template","writes":true},
  {"name":"request_human_approval","writes":true}
]
```

### Email-to-task routing logic

Two-pass classification:

1. Pass 1 metadata-only (headers, labels, snippet, known context).
2. Pass 2 full content only when sensitivity/action/deadline signals trigger escalation.

Classification dimensions:

- organization
- work_type
- urgency
- sender_importance
- required_action
- sensitivity
- confidence
- action_rationale

### Sensitive-data handling and approval gates

Approval required by default for:

- External sends.
- Legal/medical/academic/evidentiary edits.
- Source deletion/archival.
- Calendar changes with attendees.
- Conflicting identity/contact merges.
- Any low-confidence mutating action.

---

## Task model and Kanban board

### Board columns

- Inbox / Unsorted
- Needs Review
- Ready to Execute
- Waiting on Someone
- Scheduled
- In Progress
- Draft Created
- Final Review
- Completed
- Archived

### Priority rules

| Priority | Trigger | Scheduler behavior |
|---|---|---|
| Critical | hard date in 72h; high-sensitivity obligations | same-day review and preemption |
| High | strategic/external dependency work | 1–2 business days |
| Medium | planning/research/drafting | batched focus windows |
| Low | passive/reference work | defer/archive |

### Recommended task schema fields

`task_id`, `organization`, `source_system`, `source_account`, `source_thread_id`, `source_message_ids`, `sender_contact_ref`, `linked_hubspot_ids`, `board_column`, `priority`, `due_at`, `deadline_confidence`, `estimated_effort_minutes`, `calendar_block_needed`, `calendar_event_id`, `deliverable_type`, `deliverable_template_key`, `linked_document_ids`, `sensitivity_level`, `approval_state`, `automation_state`, `dependency_ids`, `duplicate_of_task_id`, `relationship_value`, `action_rationale`, `audit_trail_ref`, `rollback_ref`.

---

## Calendar and bandwidth management rules

Default policy:

- Maintain 15–20% unscheduled slack/day.
- Auto-schedule deep work only for tasks > 30 min above Low priority.
- Cap machine-booked deep work at two blocks/day unless Critical preemption is required.
- Add 15-minute context-switch buffers across organizations.
- Never auto-move attendee meetings.
- Backward-plan deadlines into drafting, review, and dispatch blocks.

---

## Document automation templates and storage conventions

Document factory pattern:

- Copy approved templates.
- Perform atomic placeholder replacement.
- Attach generated IDs back to task + CRM context.
- Enforce deterministic naming and stage transitions.

Template classes:

| Template class | Typical trigger | Output location |
|---|---|---|
| Reply draft | actionable response needed | `20_Drafts/Replies/` |
| Meeting agenda | meeting requested/scheduled | `20_Drafts/Meetings/` |
| Follow-up letter | relationship follow-up | `20_Drafts/Followups/` |
| Project brief | initiative kickoff | `20_Drafts/Projects/` |
| Intake summary | complex/sensitive intake | `00_Intake/Summaries/` |
| Legal/evidence memo | case/evidence packet | `20_Drafts/Case_Memos/` |
| Grant/outreach draft | external communications | `20_Drafts/Outreach/` |
| CRM note export | contact timeline update | `50_CRM_Exports/` |

Naming convention:

`YYYY-MM-DD_{org}_{matter}_{doctype}_{slug}_v01`

Stage folders:

```text
/{Organization}/{Matter}/
  00_Intake/
  10_Source/
  20_Drafts/
  30_Review/
  40_Final/
  50_CRM_Exports/
  90_Archive/
```

---

## Knowledge base and private connector strategy

### Google Drive redesign

```text
ACC-Operations/
  00_Command_Central/
    Templates/
    Daily_Briefs/
    Weekly_Reports/
    Taxonomy/
    SOPs/
  10_Personal_Admin/
  20_Academic/
  30_Cross_Org_Programs/

AlbaVoice/
  Operations/
  Outreach/
  Grants/
  Archive/

TruthEngine360/
  Operations/
  Research/
  Product/
  Media/
  Archive/

Case-Vault/
  Intake/
  Source_Evidence/
  Draft_Memos/
  Final_Filings/
  Archive/
```

Recommended label taxonomy:

| Label | Example values | Purpose |
|---|---|---|
| org | Personal, Academic, AlbaVoice, TruthEngine360, CaseVault | routing/storage |
| matter | Grant2026, OutreachSprint, FilingPacket | workstream retrieval |
| doc_type | Memo, DraftReply, Agenda, Evidence, CRMExport | template/search |
| sensitivity | Public, Internal, Confidential, Legal, Medical, Academic | approval/redaction |
| stage | Intake, Draft, Review, Final, Archived | lifecycle management |
| retention_class | Working, Permanent, TimeBound | retention control |
| task_id | `tsk_...` | task linkage |
| contact_id | `ctc_...` | CRM linkage |
| deadline_date | ISO date | time-aware retrieval |

### TruthEngine360 and FairCase Vault connector strategy

Use private connector contracts with minimal auditable surface:

```json
[
  {"name":"search_records","writes":false},
  {"name":"get_record","writes":false},
  {"name":"list_related_records","writes":false},
  {"name":"append_note","writes":true},
  {"name":"create_evidence_memo","writes":true}
]
```

---

## Governance, rollout, and scorecard

### OAuth scopes, least privilege, and audit controls

| Capability | Preferred access |
|---|---|
| Gmail intake | `gmail.metadata` or `gmail.readonly` |
| Gmail labels | `gmail.modify` only if workflow label sync is required |
| Gmail drafting | `gmail.compose` (or constrained modify) |
| Calendar availability | freeBusy/read scopes |
| Calendar scheduling | `calendar.events` for approved writes only |
| Drive discovery | metadata/per-file where possible |
| Docs generation | `drive.file` + docs edit scopes |
| Sheets scorecards | spreadsheet write scope with protections |
| HubSpot sync | contacts/notes/tasks/associations only |
| GitHub | app/token scoped to two target repos |
| Figma | minimal read/webhook scope |

Audit entry minimum:

`action_id`, `actor`, `resource_type`, `resource_id`, `before_snapshot`, `after_snapshot`, `reason`, `approval_id`, `rollback_pointer`, `idempotency_key`.

### Phased implementation roadmap

| Phase | Milestones | Effort |
|---|---|---|
| Foundation | taxonomy, schema, approval model, naming, audit ledger, secrets | Low |
| Inbox intake | mailbox onboarding, watch renewal, replay, metadata triage, dedupe | Medium |
| Task/scheduling core | canonical store, board views, free/busy scheduling, daily brief | Medium |
| Docs and CRM automation | template pipeline, linked docs, HubSpot sync | Medium |
| Knowledge-base redesign | shared drive cleanup, taxonomy, archive policy, change indexer | High |
| Engineering integration | GitHub app/webhooks for two repos, issue/PR mapping | Medium |
| Private connectors | TruthEngine360 and FairCase Vault contract connectors | High |
| Hardening and launch | retry/idempotency, rollback, approvals UX, KPI dashboards | Medium |

### Metrics and scorecard

| KPI | Definition | Target after stabilization |
|---|---|---|
| Intake latency | event to normalized task | < 5 min |
| Triage precision | correct first-pass actionable routing | 90%+ |
| Deadline miss rate | missed hard deadlines / total hard deadlines | < 1% |
| Approval precision | approval-routed items that truly needed approval | 95%+ |
| Duplicate task rate | tasks merged as duplicates | < 3% |
| Calendar overload rate | days under 15% slack post-scheduling | < 10% |
| Draft turnaround | intake to first draft (templated) | < 30 min |
| Follow-up completion | on-time contact follow-up | 85%+ |
| CRM enrichment rate | actionable items updating CRM context | 80%+ |
| Automation success rate | successful writes / attempted writes (excluding approval waits) | 98%+ |
| Recovery mean time | average automation failure recovery | < 1 business day |
| Weekly brief completeness | surfaced deadlines/meetings/overdues/follow-ups | 99%+ |

---

## Final design position

Automated Command Central should orchestrate, not overwrite.

- Preserve specialized evidence/research systems.
- Use Gmail for intake, Calendar for time discipline, Drive for governed memory, HubSpot for relationship truth, GitHub for implementation discipline, and Figma where design review matters.
- Require explicit tools, approvals, and auditability for high-risk actions.
- Keep one canonical task model and strict lifecycle governance.

This is how the platform becomes an executive operating system rather than another disconnected dashboard.
