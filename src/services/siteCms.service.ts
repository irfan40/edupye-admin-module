import { apiFetch } from './apiClient';
import { API_BASE_URL } from './apiConfig';
import { authService } from './auth.service';

const API_BASE = API_BASE_URL || 'http://localhost:5000';

export interface SiteContentSection {
  _id?: string;
  sectionKey: string;
  label: string;
  data: Record<string, any>;
  isPublished: boolean;
  updatedBy?: string;
  updatedAt?: string;
}

function getHeaders(isJson = true): Record<string, string> {
  const token = authService.getToken();
  const headers: Record<string, string> = {};
  if (isJson) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export function resolveMediaPreviewUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

export const siteCmsService = {
  async getAllSections(): Promise<SiteContentSection[]> {
    const res = await apiFetch(`/api/admin/cms`, {
      headers: getHeaders(true),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to fetch CMS sections');
    }
    return json.sections || [];
  },

  async updateSection(
    sectionKey: string,
    payload: { data: Record<string, any>; isPublished?: boolean; label?: string }
  ): Promise<SiteContentSection> {
    const res = await apiFetch(`/api/admin/cms/${encodeURIComponent(sectionKey)}`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to save section');
    }
    return json.section;
  },

  async resetSection(sectionKey: string): Promise<SiteContentSection> {
    const res = await apiFetch(`/api/admin/cms/${encodeURIComponent(sectionKey)}/reset`, {
      method: 'POST',
      headers: getHeaders(true),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to reset section');
    }
    return json.section;
  },

  async uploadImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiFetch(`/api/admin/cms/upload-image`, {
      method: 'POST',
      headers: getHeaders(false),
      body: formData,
    });
    const json = await res.json();
    if (!res.ok || !json.success || !json.url) {
      throw new Error(json.message || 'Failed to upload image');
    }
    return json.url;
  },
};
