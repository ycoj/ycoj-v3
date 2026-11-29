import { clientRequest } from '@/api/client';
import type {
  AwardMutationResponse,
  AwardSchoolOption,
} from '@/shared/types/award';

export type AwardSchoolSearchResponse = {
  schools: AwardSchoolOption[];
};

export const bindAward = (oierId: number) =>
  clientRequest.Post<AwardMutationResponse>('/home/award', { oierId });

export const supplementAwardRealname = (realName: string, school: string) =>
  clientRequest.Post<AwardMutationResponse>('/home/award', {
    operation: 'realname',
    realName,
    school,
  });

export const searchAwardSchools = (query: string) =>
  clientRequest.Get<AwardSchoolSearchResponse>('/home/award/schools', {
    params: { q: query },
  });

export const unbindAward = (uid: number) =>
  clientRequest.Post<AwardMutationResponse>('/manage/award', {
    operation: 'unbind',
    uid,
  });

const Award = {
  bindAward,
  searchAwardSchools,
  supplementAwardRealname,
  unbindAward,
};
export default Award;
