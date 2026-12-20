import type { Locale } from "@/core/i18n";
import type { DeepStrings } from "../format";
import { vi } from "./vi";
import { en } from "./en";
import { zh } from "./zh";
import { ja } from "./ja";
import { ko } from "./ko";

export type Messages = DeepStrings<typeof vi>;

export const MESSAGES: Record<Locale, Messages> = { vi, en, zh, ja, ko };
