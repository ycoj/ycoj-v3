import { alova } from '@/api/server';
import type { AwardManageData, AwardPageData } from '@/shared/types/award';

export type AwardPageQuery = {
  page?: number;
  name?: string;
  school?: string;
};

export const getAwardPage = (query: AwardPageQuery = {}) =>
  alova.Get<AwardPageData>('/home/award', {
    params: query,
  });

export const getAwardManagement = (page = 1, uname = '') =>
  alova.Get<AwardManageData>('/manage/award', {
    params: { page, ...(uname ? { uname } : {}) },
  });

const Award = { getAwardPage, getAwardManagement };
export default Award;
