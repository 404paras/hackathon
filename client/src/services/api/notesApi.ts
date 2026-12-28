import type { DashboardData, LearningPath, SupportedLang } from '../../types';
import { apiRequest } from './httpClient';

export type NotesContentType = 'mixed' | 'handwritten' | 'printed';

export interface ParseNotesResponse {
  path: LearningPath;
  dashboard: DashboardData;
  pageCount: number;
  charCount: number;
}

export const notesApi = {
  parseNotes(params: {
    file: File;
    language: SupportedLang;
    contentType: NotesContentType;
  }): Promise<ParseNotesResponse> {
    const form = new FormData();
    form.append('file', params.file, params.file.name);
    form.append('language', params.language);
    form.append('contentType', params.contentType);
    return apiRequest<ParseNotesResponse>('/api/notes/parse', {
      method: 'POST',
      body: form,
    });
  },
};
