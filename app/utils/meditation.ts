import { parseBreathingMinutes } from "./breathing";
import type { PracticeRecord } from "./practiceRecords";
import { isSameDay } from "./practiceRecords";
export const meditations = [
  {
    id: "unwind",
    name: "下班放鬆",
    summary: "把今天的工作留在辦公室",
    image: "/images/home/feeling-calm.webp",
    cues: [
      "找個舒服的位置坐好，讓雙腳踩著地面。",
      "慢慢吐氣。鬆開下巴，讓肩膀往下沉。",
      "如果想到還沒做完的事，在心裡說聲「明天再想」。",
      "聽聽身邊的聲音，感覺自己正坐在這裡。",
      "動一動手指。接下來的時間，你想怎麼過？",
    ],
  },
  {
    id: "body",
    name: "身體掃描",
    summary: "從腳趾到額頭，慢慢鬆開",
    image: "/images/home/sleep-circle.webp",
    cues: [
      "留意腳底碰到地板的地方，輕輕動動腳趾。",
      "把注意力移到小腿和大腿，感覺椅子托著你。",
      "讓手掌自然攤開，感覺腹部隨著呼吸起伏。",
      "肩膀、後頸、下巴，哪裡還有些緊？",
      "鬆開眉心，感覺全身的重量。慢慢張開眼睛。",
    ],
  },
  {
    id: "quiet",
    name: "靜心計時",
    summary: "依自己的步調，安靜坐一會兒",
    image: "/images/home/normal-circle.webp",
    cues: [""],
  },
];
export interface MeditationSettings {
  mode: string;
  minutes: number;
  bell: boolean;
}
/** 上次選的模式、時長和提示音 */
export function parseMeditationSettings(
  saved: unknown,
): MeditationSettings | null {
  if (!saved || typeof saved !== "object") return null;
  const { mode, minutes, bell } = saved as Partial<MeditationSettings>;
  return meditations.some((m) => m.id === mode) &&
    parseBreathingMinutes(minutes) !== null &&
    typeof bell === "boolean"
    ? { mode: mode!, minutes: minutes!, bell }
    : null;
}
export function meditationDay(records: PracticeRecord[], date: Date) {
  const sessions = records
    .filter((r) => r.type === "meditation" && isSameDay(r.startedAt, date))
    .sort((a, b) => b.startedAt - a.startedAt);
  return { sessions, seconds: sessions.reduce((sum, r) => sum + r.seconds, 0) };
}
