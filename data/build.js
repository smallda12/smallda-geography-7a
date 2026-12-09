// 單元資料的共用組裝工具
// 測驗與自擬題在資料檔裡一律「第一個選項是正解」，這裡把正解挪到指定位置，讓 A～D 分布平均且不成規律
const QUIZ_POS = "CADBBCADDACABDCBACDB";
const ORIG_POS = "CADBDBAC";

export const yt = (q) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);

function place(options, pos) {
  const out = options.slice(1);
  out.splice(pos, 0, options[0]);
  return out;
}

/** rows: [小節, 題目, [正解, 錯1, 錯2, 錯3], 提示, 詳解]；shift 讓各單元的答案順序不同 */
export function buildQuiz(rows, shift = 0) {
  return rows.map(([sec, q, options, hint, exp], i) => {
    const pos = "ABCD".indexOf(QUIZ_POS[(i + shift) % QUIZ_POS.length]);
    return { id: i + 1, sec, q, options: place(options, pos), ans: pos, hint, exp };
  });
}

/** 歷屆真題：保留原本選項順序。 */
export const real = (year, q, options, ans, exp, svg) => ({ year: `${year} 會考`, q, options, ans, exp, svg });

/** 本站自擬題：[題目, [正解, 錯1, 錯2, 錯3], 詳解] */
export function buildOriginals(rows, shift = 0) {
  return rows.map(([q, options, exp], i) => {
    const pos = "ABCD".indexOf(ORIG_POS[(i + shift) % ORIG_POS.length]);
    return { year: "素養練習・原創", q, options: place(options, pos), ans: pos, exp };
  });
}

/** rows: [小節, 正面, 背面] */
export const buildCards = (prefix, rows) => rows.map(([sec, front, back], i) => ({ id: `${prefix}f${i + 1}`, sec, front, back }));

/** 影音路徑依單元代號固定 */
export const mediaPaths = (u, poster) => ({
  audioSrc: `media/${u}/${u}_audio_summary.mp3`,
  videoSrc: `media/${u}/${u}_video_summary.mp4`,
  videoVtt: `media/${u}/${u}_video_summary.vtt`,
  poster: `assets/${u}/${poster}`,
  audioBadge: "雙人對談語音摘要",
});
