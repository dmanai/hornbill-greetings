export type ThemeId =
  | 'christmas'
  | 'newyear'
  | 'birthday'
  | 'anniversary'
  | 'rip'
  | 'festival'
  | 'custom';

export type StudioMode = 'quick' | 'card916';

export interface CustomThemeStyle {
  accentColor: string;
  bgTint: string;
  badgeText: string;
}

export interface GreetingDocument {
  id: string;
  mode: StudioMode;
  themeId: ThemeId;
  recipientName: string;
  title: string;
  message: string;
  senderName: string;
  imageDataUrl?: string;
  customTheme?: CustomThemeStyle;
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
  customTheme?: CustomThemeStyle;
}
