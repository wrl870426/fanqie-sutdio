export interface Account {
  id: string;
  name: string;
  cookie: string;
  status: 'active' | 'expired' | 'pending';
  bookCount: number;
  yesterdayReads: number;
  yesterdayIncome: number;
  totalIncome: number;
  lastSync: string;
}

export interface Book {
  id: string;
  accountId: string;
  title: string;
  genre: string;
  status: 'serializing' | 'completed' | 'draft';
  wordCount: number;
  chaptersCount: number;
  reads: number;
}

export interface ChapterDraft {
  id: string;
  accountId: string;
  bookId: string; // "standalone" if not assigned to an active book yet
  bookTitle?: string;
  title: string;
  content: string;
  wordCount: number;
  createdAt: string;
  status: 'draft' | 'queued' | 'published' | 'failed';
  scheduledTime: string | null;
}

export interface PublishLog {
  id: string;
  accountId: string;
  accountName: string;
  bookTitle: string;
  chapterTitle: string;
  status: 'success' | 'failed' | 'processing';
  timestamp: string;
  message: string;
}

export interface GeneratorPreset {
  id: string;
  name: string;
  description: string;
  promptTemplate: string;
  systemInstruction: string;
}

export interface DailyStats {
  date: string;
  reads: number;
  income: number;
  publishedCount: number;
}
