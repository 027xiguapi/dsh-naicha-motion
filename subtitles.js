/**
 * Subtitle helpers: SRT parsing/serialising, sentence -> timed cues, and cue
 * grouping into drawable scenes.
 *
 * Everything here is deterministic and dependency free so the host, the agent
 * tools and the smoke test all agree on the same timeline.
 */

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/;
const SENTENCE_END = /[。！？!?；;…]/;
const CLAUSE_END = /[，,、：:]/;

export function round3(value) {
  return Math.round(Number(value) * 1000) / 1000;
}

function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}

function stamp(seconds) {
  const total = Math.max(0, Math.round(seconds * 1000));
  const ms = total % 1000;
  const s = Math.floor(total / 1000) % 60;
  const m = Math.floor(total / 60000) % 60;
  const hr = Math.floor(total / 3600000);
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  return `${pad(hr)}:${pad(m)}:${pad(s)},${pad(ms, 3)}`;
}

function parseStamp(hours, minutes, seconds, millis) {
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds) + Number(String(millis).padEnd(3, '0')) / 1000;
}

/** Parse an SRT document into `{start, end, text}` cues. Tolerates CRLF, BOM and stray indices. */
export function parseSrt(source) {
  const text = String(source || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const cues = [];
  for (const block of text.split(/\n{2,}/)) {
    const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
    if (!lines.length) continue;
    let cursor = 0;
    if (/^\d+$/.test(lines[0])) cursor = 1;
    const timing = (lines[cursor] || '').match(/(\d{1,3}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,3}):(\d{2}):(\d{2})[,.](\d{1,3})/);
    if (!timing) continue;
    const start = parseStamp(timing[1], timing[2], timing[3], timing[4]);
    const end = parseStamp(timing[5], timing[6], timing[7], timing[8]);
    const body = lines.slice(cursor + 1).join(' ').replace(/<[^>]+>/g, '').replace(/\{[^}]*\}/g, '').trim();
    if (!body) continue;
    cues.push({ start: round3(start), end: round3(Math.max(start + 0.2, end)), text: body });
  }
  return cues.sort((a, b) => a.start - b.start);
}

export function toSrt(cues) {
  return cues
    .map((cue, index) => `${index + 1}\n${stamp(cue.start)} --> ${stamp(cue.end)}\n${cue.text}`)
    .join('\n\n') + '\n';
}

/** Rough spoken length of a line: CJK ~4.6 chars/s, latin ~2.6 words/s. */
export function speakingSeconds(text) {
  const value = String(text || '');
  const cjk = (value.match(/[\u3400-\u4dbf\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const latin = (value.match(/[A-Za-z]+/g) || []).length;
  const digits = (value.match(/\d+(?:[.,]\d+)?/g) || []).length;
  const other = Math.max(0, value.replace(/\s/g, '').length - cjk - latin - digits);
  return cjk / 4.6 + latin / 2.6 + digits / 3.2 + other / 8;
}

/** Split a paragraph into clause-sized chunks, or into whole sentences. */
export function splitClauses(source, maxChars = 18, sentenceMode = false) {
  const text = String(source || '').replace(/\r\n?/g, '\n').replace(/\s*\n+\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
  if (!text) return [];
  const sentences = text.split(new RegExp(`(?<=${SENTENCE_END.source})`)).map((s) => s.trim()).filter(Boolean);
  if (sentenceMode) {
    const limit = Math.max(18, maxChars * 2);
    const chunks = [];
    for (const sentence of sentences) {
      // One sentence per caption; only over-long sentences fall back to clauses.
      if ([...sentence].length <= limit) { chunks.push(sentence); continue; }
      let buffer = '';
      for (const part of sentence.split(new RegExp(`(?<=${CLAUSE_END.source})`)).map((s) => s.trim()).filter(Boolean)) {
        if (buffer && [...buffer + part].length > limit) { chunks.push(buffer); buffer = ''; }
        buffer += part;
      }
      if (buffer) chunks.push(buffer);
    }
    return chunks;
  }
  const chunks = [];
  for (const sentence of sentences) {
    const clauses = sentence.split(new RegExp(`(?<=${CLAUSE_END.source})`)).map((s) => s.trim()).filter(Boolean);
    for (const clause of clauses) {
      if ([...clause].length <= maxChars) { chunks.push(clause); continue; }
      let buffer = '';
      for (const char of clause) {
        buffer += char;
        if ([...buffer].length >= maxChars && !CJK.test(char)) { chunks.push(buffer.trim()); buffer = ''; }
        else if ([...buffer].length >= maxChars + 4) { chunks.push(buffer.trim()); buffer = ''; }
      }
      if (buffer.trim()) chunks.push(buffer.trim());
    }
  }
  return chunks.filter(Boolean);
}

function allocate(chunks, total) {
  const weights = chunks.map((chunk) => Math.max(0.6, speakingSeconds(chunk)));
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  return weights.map((weight) => (total * weight) / sum);
}

/** Merge neighbouring chunks until every cue can be drawn (>= minSeconds). */
function enforceMinimum(chunks, total, minSeconds) {
  const list = chunks.slice();
  while (list.length > 1 && total / list.length < minSeconds) {
    let shortest = 0;
    for (let i = 1; i < list.length; i += 1) if (list[i].length < list[shortest].length) shortest = i;
    const at = shortest === list.length - 1 ? shortest - 1 : shortest;
    list.splice(at, 2, list[at] + list[at + 1]);
  }
  return list;
}

/**
 * Turn one sentence/paragraph into timed cues.
 * `duration` (audio length) wins when provided; otherwise the estimate is used.
 */
export function cuesFromText(source, { duration = 0, maxChars = 18, mode = 'clause', minSeconds = 1.4, maxSeconds = 9 } = {}) {
  let chunks = splitClauses(source, maxChars, mode === 'sentence');
  if (!chunks.length) return [];
  const estimated = chunks.reduce((sum, chunk) => sum + speakingSeconds(chunk), 0);
  let total = Number(duration) > 0 ? Number(duration) : Math.max(chunks.length * minSeconds, estimated);
  chunks = enforceMinimum(chunks, total, minSeconds);
  let spans = allocate(chunks, total).map((span) => clamp(span, minSeconds, maxSeconds));
  const spanSum = spans.reduce((a, b) => a + b, 0) || 1;
  if (Number(duration) > 0) {
    // Audio length is authoritative: fit the cues inside it exactly.
    const scale = total / spanSum;
    spans = spans.map((span) => span * scale);
  } else {
    // Estimate mode: keep every cue drawable instead of squeezing below the floor.
    total = spanSum;
  }
  const cues = [];
  let cursor = 0;
  chunks.forEach((chunk, index) => {
    const start = cursor;
    const end = index === chunks.length - 1 ? total : start + spans[index];
    cursor = end;
    cues.push({ start: round3(start), end: round3(end), text: chunk });
  });
  return cues;
}

/** Normalise incoming cues: sorted, non-overlapping, positive length. */
export function normalizeCues(cues, duration = 0) {
  const list = (Array.isArray(cues) ? cues : [])
    .map((cue) => ({
      start: Math.max(0, Number(cue?.start) || 0),
      end: Math.max(0, Number(cue?.end) || 0),
      text: String(cue?.text || '').replace(/\s+/g, ' ').trim(),
    }))
    .filter((cue) => cue.text)
    .sort((a, b) => a.start - b.start);
  let cursor = 0;
  return list.map((cue) => {
    const start = Math.max(cue.start, cursor);
    const end = Math.max(start + 0.4, cue.end);
    cursor = end;
    return { start: round3(start), end: round3(end), text: cue.text };
  }).map((cue) => (duration > 0 ? { ...cue, end: round3(Math.min(cue.end, Math.max(cue.start + 0.4, duration))) } : cue));
}

/** Stretch a cue list so the last cue ends exactly at `total` (audio length). */
export function rescaleCues(cues, total) {
  const list = normalizeCues(cues);
  if (!list.length || !(Number(total) > 0)) return list;
  const end = list[list.length - 1].end || 1;
  const factor = Number(total) / end;
  return list.map((cue) => ({ start: round3(cue.start * factor), end: round3(cue.end * factor), text: cue.text }));
}

/** Stretch scene durations with the same factor, keeping the timeline contiguous. */
export function rescaleScenes(scenes, total) {
  const list = Array.isArray(scenes) ? scenes : [];
  const sum = list.reduce((acc, scene) => acc + (Number(scene.duration) || 0), 0);
  if (!list.length || !(sum > 0) || !(Number(total) > 0)) return list;
  const factor = Number(total) / sum;
  let cursor = 0;
  return list.map((scene) => {
    const duration = round3(Math.max(0.8, (Number(scene.duration) || 0) * factor));
    const start = round3(cursor);
    cursor += duration;
    return { ...scene, duration, start, end: round3(cursor) };
  });
}

/**
 * Group cues into scenes the renderer can draw.
 * mode 'each' -> one scene per cue; mode 'auto' -> merge until the time/char budget is hit.
 */
export function groupCues(cues, { mode = 'auto', maxSeconds = 6, maxChars = 42 } = {}) {
  const list = Array.isArray(cues) ? cues : [];
  if (!list.length) return [];
  const groups = [];
  let current = null;
  for (const cue of list) {
    if (mode === 'each') { groups.push([cue]); continue; }
    const chars = current ? current.reduce((sum, item) => sum + [...item.text].length, 0) : 0;
    const fits = current
      && cue.end - current[0].start <= maxSeconds + 0.001
      && chars + [...cue.text].length <= maxChars;
    if (fits) current.push(cue);
    else { current = [cue]; groups.push(current); }
  }
  return groups.map((group, index) => {
    const text = group.map((cue) => cue.text).join('');
    return {
      index,
      start: round3(group[0].start),
      end: round3(group[group.length - 1].end),
      duration: round3(Math.max(0.8, group[group.length - 1].end - group[0].start)),
      text,
      title: [...text].slice(0, 12).join(''),
      cues: group.map((cue) => ({ ...cue })),
    };
  });
}
