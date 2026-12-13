export type ThemeId = 'christmas' | 'newyear' | 'birthday' | 'anniversary' | 'rip';

export type StudioMode = 'quick' | 'card916';

export interface GreetingDocument {
  id: string;
  mode: StudioMode;
  themeId: ThemeId;
  recipientName: string;
  title: string;
  message: string;
  senderName: string;
  imageDataUrl?: string;
  createdAtMs: number;
  expiresAtMs: number;
}

export interface CreateGreetingInput {
  mode: StudioMode;
  themeId: ThemeId;
  recipientName: string;
  title: string;
  message: string;
  senderName: string;
  imageDataUrl?: string;
}
