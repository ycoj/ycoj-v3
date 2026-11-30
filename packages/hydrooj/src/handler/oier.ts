import type { Filter } from 'mongodb';
import { Context } from '../context';
import { AwardAlreadyBoundError, AwardRealnameRequiredError, ValidationError } from '../error';
import {
    isRealnameVerified, isSuperAdmin, normalizeRealnameField, parseRealnameFields,
} from '../lib/realname';
import { PRIV } from '../model/builtin';
import type { OierDoc, OierRecordDoc } from '../model/oier';
import * as oier from '../model/oier';
import user from '../model/user';
import {
    Handler, param, Types,
} from '../service/server';

class HomeAwardHandler extends Handler {
    async get() {
        const realName = this.user.realName || '';
        const school = this.user.realnameSchool || this.user.school || '';
        const canSupplementRealname = isSuperAdmin(this.user);
        const verified = isRealnameVerified(this.user) && (!!realName || canSupplementRealname);
        const base = {
            page_name: 'home_award',
            verified,
            canSupplementRealname,
            needsRealname: false,
            bound: null,
            records: [] as OierRecordDoc[],
            oiers: [] as OierDoc[],
            previews: {} as Record<number, OierRecordDoc[]>,
            page: 1,
            numPages: 1,
            count: 0,
            realName,
            school,
            filterName: '',
            filterSchool: '',
            showingOthers: false,
        };
        this.response.template = 'home_award.html';
        if (!verified) {
            this.response.body = { ...base, verified: false, canSupplementRealname: false };
            return;
        }
        const bound = this.user.oierId ? await oier.get(this.user.oierId) : null;
        if (bound) {
            const records = await oier.getRecords(bound._id);
            this.response.body = {
                ...base,
                bound,
                records,
                count: records.length,
                filterName: realName,
                filterSchool: school,
            };
            return;
        }
        if (!realName) {
            this.response.body = { ...base, needsRealname: true };
            return;
        }
        const query = this.request.query as Record<string, unknown>;
        const rawName = typeof query.name === 'string'
            ? normalizeRealnameField(query.name).slice(0, 64)
            : '';
        const hasSchoolFilter = Object.hasOwn(query, 'school');
        const rawSchool = typeof query.school === 'string' ? query.school.trim().slice(0, 128) : '';
        const legacyOthers = query.others === '1' || query.others === 'true';
        const page = Math.max(1, Number.parseInt(String(query.page ?? '1'), 10) || 1);
        const pageSize = this.ctx.setting.get('pagination.award') || 20;
        const filterName = rawName || realName;
        const filterSchool = hasSchoolFilter
            ? rawSchool
            : (legacyOthers || rawName ? '' : school);
        const result = await oier.findCandidates({
            name: filterName,
            school: filterSchool,
            page,
            pageSize,
        });
        const previews = await oier.getRecordsByOierIds(result.docs.map((d) => d._id));
        this.response.body = {
            ...base,
            oiers: result.docs,
            previews,
            page,
            numPages: result.numPages,
            count: result.count,
            filterName,
            filterSchool,
            showingOthers: !filterSchool && !!school,
        };
    }

    async post({ oierId }: Handler['args']) {
        // The framework runs post before the named operation.
        if (this.request.body?.operation) return;
        const [convert, validate] = Types.Int;
        if (oierId == null || !validate(oierId)) throw new ValidationError('oierId');
        await this.limitRate('award_bind', 60, 5, '{{user}}');
        if (!isRealnameVerified(this.user) || !this.user.realName) throw new AwardRealnameRequiredError();
        await oier.bind(
            this.user._id,
            convert(oierId),
            this.user.realName,
            this.user.realnameSchool || this.user.school || '',
        );
        this.response.redirect = this.url('home_award');
    }

    @param('realName', Types.Title)
    @param('school', Types.ShortString)
    async postRealname({ }, realName: string, school: string) {
        this.checkPriv(PRIV.PRIV_ALL);
        await this.limitRate('award_realname', 60, 5, '{{user}}');
        if (this.user.oierId) throw new AwardAlreadyBoundError();
        const fields = parseRealnameFields(realName, school);
        await user.setById(this.user._id, {
            realName: fields.realName,
            realnameSchool: fields.school,
        });
        this.response.redirect = this.url('home_award');
    }
}

class HomeAwardSchoolsHandler extends Handler {
    @param('q', Types.String, true)
    async get({ }, q = '') {
        this.response.body = {
            schools: await oier.searchSchools(q.slice(0, 64)),
        };
    }
}

class SystemAwardHandler extends Handler {
    async prepare() {
        this.checkPriv(PRIV.PRIV_EDIT_SYSTEM);
    }

    @param('page', Types.PositiveInt, true)
    @param('uname', Types.String, true)
    async get({ }, page = 1, uname = '') {
        const query: { uid?: Filter<OierDoc>['uid'] } = {};
        uname = uname.trim();
        if (uname) query.uid = { $in: await user.getUidsByUnameSubstring(uname) };
        const [odocs, numPages, count] = await oier.paginateBound(
            query,
            page,
            this.ctx.setting.get('pagination.award') || 20,
        );
        const udict = await user.getList(this.args.domainId, odocs.map((doc) => doc.uid).filter(Boolean) as number[]);
        this.response.template = 'manage_award.html';
        this.response.body = {
            page_name: 'manage_award',
            odocs,
            udict,
            page,
            numPages,
            count,
            filterUname: uname,
        };
    }

    @param('uid', Types.Int)
    async postUnbind({ }, uid: number) {
        await oier.unbindByUid(uid);
        this.back();
    }
}

export async function apply(ctx: Context) {
    ctx.Route('home_award', '/home/award', HomeAwardHandler, PRIV.PRIV_USER_PROFILE);
    ctx.Route('home_award_schools', '/home/award/schools', HomeAwardSchoolsHandler, PRIV.PRIV_USER_PROFILE);
    ctx.Route('manage_award', '/manage/award', SystemAwardHandler);
    ctx.injectUI('ControlPanel', 'manage_award', {}, PRIV.PRIV_EDIT_SYSTEM);
    ctx.injectUI(
        'UserDropdown',
        'home_award',
        () => ({
            icon: 'award',
            displayName: 'Award Certification',
        }),
        PRIV.PRIV_USER_PROFILE,
    );
}
