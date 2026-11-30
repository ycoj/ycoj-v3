# Award user endpoint contracts

Auth requires `PRIV_USER_PROFILE`. Binding requires `realnameStatus === 'approved'` and a stored `realName`. Super administrators are exempt from approval and can save award real-name information through the award page without review; judge service accounts are exempt from approval but still need an existing `realName`. Otherwise GET explains that certification is unavailable.

Default header: `Accept: application/json`

## `GET /home/award`

Description: search contestants in the award database and show their records, or show the contestant already bound to the caller. Request `type Query={name?:string;school?:string;page?:number}`, example `GET /home/award?name=张三&school=第一中学&page=1`. Response `type Response={page_name:"home_award";verified:boolean;canSupplementRealname:boolean;needsRealname:boolean;bound:(OierDoc&{uid:number})|null;records:OierRecordDoc[];oiers:OierDoc[];previews:Record<number,OierRecordDoc[]>;page:number;numPages:number;count:number;filterName:string;filterSchool:string;realName:string;school:string;showingOthers:boolean}`, or HTML. If the caller is not real-name approved and is not an exempt super administrator, the page reports that award certification is unavailable. If the account already has `oierId`, the page lists that contestant’s records and does not offer another bind.

Otherwise `name` is matched exactly against contestant names. When `name` is omitted or empty it defaults to the caller’s stored `realName`. `school` filters contestants by canonical school (exact name, registered alias, or a substring that uniquely identifies one official school in the imported list). On the initial page without a `name` query, an omitted `school` defaults to the caller’s verified school (`realnameSchool`, then account `school`). Once a `name` search is submitted, an omitted or empty `school` searches every school; an explicit empty `school=` always clears the filter. Generic shared suffixes such as `第一中学` do not match when more than one school contains them. The legacy `others=1` query is still accepted and clears the default school filter. `filterName` and `filterSchool` echo the effective filters; `showingOthers` is retained for the legacy template. Page size is `pagination.award` (default 20).

A super administrator without a stored `realName` receives `verified:true`, `canSupplementRealname:true`, and `needsRealname:true` with no search results until they save the information through the `realname` POST operation below. A super administrator with a stored real name receives the normal search response and may update that information while no contestant is bound.

## `GET /home/award/schools`

Description: autocomplete official school names from the imported award database. Request `type Query={q?:string}`, example `GET /home/award/schools?q=师大附中`. Response `type Response={schools:Array<{name:string;province:string;city:string}>}`, example `{"schools":[{"name":"湖南师范大学附属中学","province":"湖南","city":"长沙"}]}`. Matching is a case-insensitive literal substring against the official name or a registered alias; regex metacharacters are treated literally. Results are sorted by official name and limited to 20. Empty `q` returns an empty list. Requires profile privilege; the same real-name access gate as the award page applies.

## POST bind

Description: bind one contestant to the account. Request `type Input={oierId:number}`, example `{"oierId":12}`. Response `type Redirect={url:string}`, example `{"url":"/home/award"}`. The server re-checks that the caller is still real-name approved with a stored `realName`, that the caller has no `oierId`, that the contestant is not bound to another account, and that the contestant’s `schools`/`latestSchool` resolve to the same canonical school as the caller’s verified school (exact name, alias, or unique containment; ambiguous suffixes such as `第一中学` are rejected). Name or school mismatch both return `AwardNameMismatchError`. Success sets `user.oierId`, `user.oierBoundAt`, and `user.ccfLevel` only after a final verification immediately before the user write. Bind and unbind for the same uid are serialized. Errors: `AwardRealnameRequiredError` (403), `AwardAlreadyBoundError` (403), `AwardOierTakenError` (403), `AwardNameMismatchError` (403), `AwardOierNotFoundError` (404). Rate limit: 5 binds per 60 seconds per user.

## POST `realname`

Description: let a super administrator supplement or correct the real-name information used for award certification without creating a review application. Request `type Realname={operation:"realname";school:string;realName:string}`, example `{"operation":"realname","school":"第一中学","realName":"张三"}`. Only the bind request requires a contestant ID. Response `type Redirect={url:string}`, example `{"url":"/home/award"}`. Requires `PRIV_ALL`; other users receive `PrivilegeError` (403). The caller must not already have `oierId`, otherwise `AwardAlreadyBoundError` (403) is returned. The school is normalized and must be 2–128 characters; the name is normalized and must be 2–64 characters. Saves `user.realName` and `user.realnameSchool` without changing `realnameStatus`. Rate limit: 5 saves per 60 seconds per user.

## `GET /user/:uid` (awards tab)

Description: the profile page includes certified award rows when the viewed user has `oierId`, or an empty-state call-to-action when the viewer is that user. Request `type UserPath={uid:number}`, example `GET /user/12`. Response `HTML` with `awardRecords` sorted by year descending. Each row includes `contestName`, `award`, `score`, `rank`, `school`, `province`, and `grade`. Usernames rendered on this page (and elsewhere through `user.render_inline`) include a CCF hook image when `ccfLevel` is 3–5 (green), 6–8 (blue), or 9–10 (gold).
