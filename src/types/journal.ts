export type TabName = "prompts" | "uploads" | "merch" | "profile";
export type PromptVibe = "EASY" | "CHILL" | "RARE";
export type PromptCadence = "daily" | "weekly";
export type TimeOfDay = "Morning" | "Golden Hour" | "Night";
export type WeatherMood = "Sunny" | "Cloudy" | "Rainy";
export type TeeColorHex = "#FFFFFF" | "#0000FF" | "#EEF2FF";
export type TeeColorName = "White" | "Cobalt" | "Ice";
export type TeePlacement = "front" | "back";
export type TeeSize = "S" | "M" | "L" | "XL";

export interface PromptItem {
  id: string;
  code: string;
  title: string;
  vibe: PromptVibe;
  cadence?: PromptCadence;
  desc: string;
  isFeatured?: boolean;
}

export interface UploadItem {
  id: string;
  promptId: string;
  caption: string;
  location: string;
  timeTag: TimeOfDay;
  weatherTag: WeatherMood;
  author: string;
  authorAvatar?: string;
  explorerId?: string;
  time: string;
  likes: number;
  liked: boolean;
  dropVotes: number;
  dropVoted: boolean;
  mine: boolean;
  image: string;
  createdAt?: string;
}

export interface ExplorerProfile {
  explorerId: string;
  handle: string;
  displayName: string;
  avatarEmoji: string;
  bio: string;
  xp?: number;
  createdAt?: string;
}

export interface AuthUserSummary {
  id: string;
  email: string | null;
  displayName?: string;
  provider: string;
}

export interface MerchRequest {
  id: string;
  photoId: string;
  promptCode: string;
  colorName: string;
  size: TeeSize;
  placement: "FRONT" | "BIG BACK";
  stamp?: string;
  name: string;
  status: string;
}
