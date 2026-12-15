import { apiRequest } from './apiClient';
import type { LandingPageContentData } from '../types/landingCms';

/**
 * Landing-page CMS ("Landing Studio"). Requests go through the shared API client, which
 * sends the admin session token; failures are reported to the caller and are never
 * replaced by built-in default content (which could then be saved over the live page).
 */
const unwrap = (json: any): LandingPageContentData => (json?.data || json?.content || json) as LandingPageContentData;

export const cmsService = {
  async getLandingContent(): Promise<LandingPageContentData> {
    return unwrap(await apiRequest('/api/admin/landing-content'));
  },

  async saveLandingContent(data: LandingPageContentData): Promise<LandingPageContentData> {
    return unwrap(await apiRequest('/api/admin/landing-content', { method: 'PUT', body: JSON.stringify(data) }));
  },

  async resetLandingContent(): Promise<LandingPageContentData> {
    return unwrap(await apiRequest('/api/admin/landing-content/reset', { method: 'POST' }));
  },
};
