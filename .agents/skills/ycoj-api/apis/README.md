# YCOJ API documents

This is the routing index for the backend contracts present in the repository. It covers literal HTTP route registrations (`Route('name', '/path', Handler)` calls in the packages, including destructured `Route` from `ctx.inject` but not capture routes), connection registrations, and the indirectly registered `/api/:op` HTTP/connection transport. Routes from optional packages or conditional configuration are documented but exist at runtime only when their package or feature is enabled.

The default base URL is `https://ycoj.cc/`. Every documented route is relative to that base. Prefix a path with `/d/{domainId}` when selecting a domain by URL rather than host; for example, `/p` in domain `school` becomes `https://ycoj.cc/d/school/p`.

| URL or operation | Documents | Includes |
| --- | --- | --- |
| `/p`, `/p/*`, `/problem/*`; problem `/api` ops | [Problem](problem/README.md) | Search with reviewer-only pending solution counts, detail, create/edit, submit/hack (including OpenVJudge for AtCoder, Codeforces, and YBT), user feedback and admin feedback moderation, async HTML-to-Markdown jobs and polling, files, solutions/review/author blocks, statistics, compatibility/import routes, problem queries/mutation |
| `/contest`, `/contest/*` | [Contest](contest/README.md) | Lists, details, creation/editing, problem list, management with full problem documents and contest-wide rejudge, asynchronous C++ plagiarism jobs and source snapshots, bulk submit, files, users, print, balloons, scoreboard, onsite-toolkit routes, as well as AI joint analysis of multiple finished contests with job polling, statement access for inferring missing tags/difficulty, and per-student reports |
| `/homework`, `/homework/*` | [Homework](homework/README.md) | Creation/editing, attendance, files, code, scoreboard |
| `/training`, `/training/*` | [Training](training/README.md) | Lists, plans, editing, files and downloads |
| `/preliminary`, `/preliminary/*` | [Preliminary Round Training](preliminary/README.md) | Structured objective and programming papers, objective-problem conversion into drafts, referenced problem dictionaries, draft/publish management, attempts, scores, and incorrect-answer explanations |
| `/record`, `/record/*`, `/record-conn`, `/record-detail-conn` | [Record](record/README.md) | Submission search/detail, rejudge/cancel, live record streams |
| `/status`, `/status/*` | [Status](status/README.md) | Judge/system status and updates |
| `/checkin` | [Check-in](checkin/README.md) | Daily check-in mutation |
| `/rewards` | [Learning rewards](rewards/README.md) | Global coin wallet, daily/weekly tasks, five permanent avatar frames, four interface themes in the `accent` slot, equipment, and private ledger |
| `/home/realname`, `/home/realname/result`, `/manage/realname` | [Real-name](realname/README.md) | User submission/result plus super-admin review; users who have not submitted, or whose review is still unfinished/rejected after a seven-day grace period, are blocked from other feature HTTP routes except public versioned UI assets (`/lazy/*`, `/resource/*`, `/plugins/*`). WebSocket handshake does not throw `RealnameRequiredError`; `/websocket` rejects subscriptions outside the grace period. |
| `/home/award`, `/home/award/schools`, `/manage/award` | [Award](award/README.md) | Real-name-approved users search CCF/NOI contestants by name with school autocomplete and bind a record; super administrators can save their own award real-name information; system administrators unbind; `importOier` script loads an OIerDb `data/` directory |
| `/login`, `/logout`, `/register*`, `/lostpass*`, `/user/*`, `/oauth/*`, `/contestmode` | [Identity](identity/README.md) | Authentication, account recovery, profiles with full permitted Rating history, public-user Rating summaries for username colors, OAuth, sudo/TFA/WebAuthn |
| `/domain/*`, `/ranking`, `/manage/*` | [Domain and management](domain/README.md) | Domain users/roles/groups/coin adjustments/joining, paginated RP or contest Rating rankings, plus system administration including problem-feedback moderation |
| `/`, `/home/*`, `/discuss*`, `/blog/*`, `/paste*` | [Community and home](community/README.md) | Home/account pages, settings/messages (leaderboard opt-out requires domain edit permission), discussions, blogs and pastebin |
| `/file*`, `/storage`, `/storage/avatar/*`, `/judge/*`, `/metrics`, `/center/report`, `/onlyoffice-jwt`, `/heap-snapshot`; runtime connections | [Runtime](runtime/README.md) | Private user files and public uploaded avatars with CDN-cacheable object URLs, storage APIs, judge integration, monitoring/add-ons, WebSocket/SSE contracts |
| `/ui/*`, `/media`, `/markdown`, `/wiki/*`, `/language/*`, `/account/*`, `/lazy/*`, `/resource/*`, `/plugins/*`, `/legacy`, `/set_theme/*` | [UI and utility](ui/README.md) | Navigation (including first real-name submission time)/media rendering, UI assets, compatibility/session utilities |
| `/api/:op`, `/api/:op/conn` | [Operation transport](api/README.md) | Query/Mutation request protocol, projection, connections, registered non-problem operations, and the lightweight problem/contest/homework/training/user hover preview |

Within a group, use its `README.md` only as an index and open the linked endpoint document. A registered path can expose GET, POST, multiple POST `operation` values, or a connection; follow the contract for the exact variant being called.

Shared HTTP behavior: [content negotiation, cache variation, and nested errors](http-behavior.md). Handler responses vary on `Accept` in addition to the existing `Origin` and `Referer` cache keys. Problem creation has a dedicated per-user rate limit; see [creation and editing](problem/problem-create-edit.md).

Domain branding: [`GET /branding` and `GET|POST /manage/branding`](ui/branding.md), including exact-origin CORS grants, defaults and deployment requirements.

Contest Rating fields, scoreboard results, profile summaries/history and automatic replay: [Contest Rating](contest/rating.md).

Default contest/homework scoreboard dictionaries include published domain Rating summaries for username coloring, gated by `PERM_VIEW_CONTEST_SCOREBOARD`; global administrator styling uses existing `priv` fields. See [the scoreboard summary contract](contest/rating.md#scoreboard-result).

Image export: `GET /contest/:tid/scoreboard/export-data?details=true` and `/homework/:tid/scoreboard/export-data?details=true` provide page-format scoreboard rows with score/first-solve metadata, authorized real names and per-participant submission journals. Detail image ZIPs include the complete standings and individual participant images. See [the export contract](contest/endpoints.md#image-export-data).
