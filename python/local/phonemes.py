from __future__ import annotations

import re
import unicodedata

try:
    from pypinyin import Style, lazy_pinyin
except ImportError:
    lazy_pinyin = None
    Style = None

# Order: fixed strings, Hangul, kana, CJK ideographs, Cyrillic, Latin.
_TOKEN_RE = re.compile(
    r"\[long pause\]|\[pause\]|\.\.\.|,,|[.,?\-]|"
    r"[\uAC00-\uD7A3]+|"
    r"[\u3040-\u309F\u30A0-\u30FF]+|"
    r"[\u4E00-\u9FFF\u3400-\u4DBF]+|"
    r"[\u0400-\u04FF]+|"
    r"[A-Za-z]+",
    re.IGNORECASE,
)

_VOWELS = {"A", "E", "I", "O", "U"}
_DIRECT_CONSONANTS = {"B", "P", "M", "S", "T", "K", "L", "R"}

_CONSONANT_FALLBACK = {
    "C": "K",
    "D": "T",
    "F": "B",
    "G": "K",
    "H": "K",
    "J": "S",
    "N": "L",
    "Q": "K",
    "V": "B",
    "W": "U",
    "X": "K",
    "Y": "I",
    "Z": "S",
}

_PAUSE_DURATION = {
    ".": 0.64,
    "?": 0.62,
    "...": 0.92,
    "[pause]": 0.65,
    ",,": 0.4,
    "-": 0.44,
    "[long pause]": 1.25,
}

_SPEECH_TOKEN_DURATION = 0.16
_MAX_OUTPUT_TOKENS = 340

_HIRAGANA_ONE = {
    "ぁ": "a",
    "ぃ": "i",
    "ぅ": "u",
    "ぇ": "e",
    "ぉ": "o",
    "あ": "a",
    "い": "i",
    "う": "u",
    "え": "e",
    "お": "o",
    "か": "ka",
    "き": "ki",
    "く": "ku",
    "け": "ke",
    "こ": "ko",
    "さ": "sa",
    "し": "shi",
    "す": "su",
    "せ": "se",
    "そ": "so",
    "た": "ta",
    "ち": "chi",
    "つ": "tsu",
    "て": "te",
    "と": "to",
    "な": "na",
    "に": "ni",
    "ぬ": "nu",
    "ね": "ne",
    "の": "no",
    "は": "ha",
    "ひ": "hi",
    "ふ": "fu",
    "へ": "he",
    "ほ": "ho",
    "ま": "ma",
    "み": "mi",
    "む": "mu",
    "め": "me",
    "も": "mo",
    "や": "ya",
    "ゆ": "yu",
    "よ": "yo",
    "ら": "ra",
    "り": "ri",
    "る": "ru",
    "れ": "re",
    "ろ": "ro",
    "わ": "wa",
    "ゐ": "i",
    "ゑ": "e",
    "を": "wo",
    "ん": "n",
    "が": "ga",
    "ぎ": "gi",
    "ぐ": "gu",
    "げ": "ge",
    "ご": "go",
    "ざ": "za",
    "じ": "ji",
    "ず": "zu",
    "ぜ": "ze",
    "ぞ": "zo",
    "だ": "da",
    "ぢ": "ji",
    "づ": "zu",
    "で": "de",
    "ど": "do",
    "ば": "ba",
    "び": "bi",
    "ぶ": "bu",
    "べ": "be",
    "ぼ": "bo",
    "ぱ": "pa",
    "ぴ": "pi",
    "ぷ": "pu",
    "ぺ": "pe",
    "ぽ": "po",
    "ゔ": "vu",
    "ー": "",
}

_YOON = {
    ("き", "ゃ"): "kya",
    ("き", "ゅ"): "kyu",
    ("き", "ょ"): "kyo",
    ("ぎ", "ゃ"): "gya",
    ("ぎ", "ゅ"): "gyu",
    ("ぎ", "ょ"): "gyo",
    ("し", "ゃ"): "sha",
    ("し", "ゅ"): "shu",
    ("し", "ょ"): "sho",
    ("じ", "ゃ"): "ja",
    ("じ", "ゅ"): "ju",
    ("じ", "ょ"): "jo",
    ("ち", "ゃ"): "cha",
    ("ち", "ゅ"): "chu",
    ("ち", "ょ"): "cho",
    ("に", "ゃ"): "nya",
    ("に", "ゅ"): "nyu",
    ("に", "ょ"): "nyo",
    ("ひ", "ゃ"): "hya",
    ("ひ", "ゅ"): "hyu",
    ("ひ", "ょ"): "hyo",
    ("び", "ゃ"): "bya",
    ("び", "ゅ"): "byu",
    ("び", "ょ"): "byo",
    ("ぴ", "ゃ"): "pya",
    ("ぴ", "ゅ"): "pyu",
    ("ぴ", "ょ"): "pyo",
    ("み", "ゃ"): "mya",
    ("み", "ゅ"): "myu",
    ("み", "ょ"): "myo",
    ("り", "ゃ"): "rya",
    ("り", "ゅ"): "ryu",
    ("り", "ょ"): "ryo",
    ("ふ", "ぁ"): "fa",
    ("ふ", "ぃ"): "fi",
    ("ふ", "ぇ"): "fe",
    ("ふ", "ぉ"): "fo",
}

_H_JAMO_LEAD = {
    0x1100: "g",
    0x1101: "kk",
    0x1102: "n",
    0x1103: "d",
    0x1104: "tt",
    0x1105: "r",
    0x1106: "m",
    0x1107: "b",
    0x1108: "pp",
    0x1109: "s",
    0x110A: "ss",
    0x110B: "",
    0x110C: "j",
    0x110D: "jj",
    0x110E: "ch",
    0x110F: "k",
    0x1110: "t",
    0x1111: "p",
    0x1112: "h",
}
_H_JAMO_VOWEL = {
    0x1161: "a",
    0x1162: "ae",
    0x1163: "ya",
    0x1164: "yae",
    0x1165: "eo",
    0x1166: "e",
    0x1167: "yeo",
    0x1168: "ye",
    0x1169: "o",
    0x116A: "wa",
    0x116B: "wae",
    0x116C: "oe",
    0x116D: "yo",
    0x116E: "u",
    0x116F: "wo",
    0x1170: "we",
    0x1171: "wi",
    0x1172: "yu",
    0x1173: "eu",
    0x1174: "ui",
    0x1175: "i",
}
_H_JAMO_FINAL = {
    0x11A8: "g",
    0x11A9: "kk",
    0x11AA: "gs",
    0x11AB: "n",
    0x11AC: "nj",
    0x11AD: "nh",
    0x11AE: "d",
    0x11AF: "l",
    0x11B0: "lg",
    0x11B1: "lm",
    0x11B2: "lb",
    0x11B3: "ls",
    0x11B4: "lt",
    0x11B5: "lp",
    0x11B6: "lh",
    0x11B7: "m",
    0x11B8: "b",
    0x11B9: "bs",
    0x11BA: "s",
    0x11BB: "ss",
    0x11BC: "ng",
    0x11BD: "j",
    0x11BE: "ch",
    0x11BF: "k",
    0x11C0: "t",
    0x11C1: "p",
    0x11C2: "h",
}

_CYRILLIC_LATIN_LOWER = {
    "а": "a",
    "б": "b",
    "в": "v",
    "г": "g",
    "д": "d",
    "е": "e",
    "ё": "e",
    "ж": "zh",
    "з": "z",
    "и": "i",
    "й": "i",
    "к": "k",
    "л": "l",
    "м": "m",
    "н": "n",
    "о": "o",
    "п": "p",
    "р": "r",
    "с": "s",
    "т": "t",
    "у": "u",
    "ф": "f",
    "х": "h",
    "ц": "ts",
    "ч": "ch",
    "ш": "sh",
    "щ": "sch",
    "ъ": "",
    "ы": "y",
    "ь": "",
    "э": "e",
    "ю": "yu",
    "я": "ya",
    "і": "i",
    "ї": "i",
    "є": "e",
    "ґ": "g",
    "ў": "u",
    "ѐ": "e",
    "ѝ": "i",
}


def pcm_chunk_durations_seconds(
    chunks: list[bytes],
    *,
    sample_rate: int,
) -> list[float]:
    """Duration of float32 mono PCM byte buffers."""
    if sample_rate <= 0:
        return [0.0 for _ in chunks]
    return [len(chunk) / 4.0 / float(sample_rate) for chunk in chunks]


def split_sentences(text: str) -> list[str]:
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if s.strip()]


def _map_char_to_viseme(char: str) -> str | None:
    c = char.upper()
    if c in _VOWELS:
        return c
    if c in _DIRECT_CONSONANTS:
        return c
    return _CONSONANT_FALLBACK.get(c)


def _word_to_visemes(word: str) -> list[str]:
    visemes: list[str] = []
    for char in word:
        token = _map_char_to_viseme(char)
        if token is None:
            continue
        if not visemes or visemes[-1] != token:
            visemes.append(token)
    return visemes


def _fallback_script_viseme(ch: str) -> list[str]:
    v = "AEIOU"[ord(ch) % 5]
    return [v]


def _katakana_to_hiragana(s: str) -> str:
    out: list[str] = []
    for c in s:
        o = ord(c)
        if 0x30A1 <= o <= 0x30F6:
            out.append(chr(o - 0x60))
        elif c == "ヴ":
            out.append("ゔ")
        elif c == "ヵ":
            out.append("か")
        elif c == "ヶ":
            out.append("け")
        else:
            out.append(c)
    return "".join(out)


def _consume_mora(s: str, i: int) -> tuple[str, int]:
    n = len(s)
    if i >= n:
        return "", i
    if i + 1 < n and (s[i], s[i + 1]) in _YOON:
        return _YOON[(s[i], s[i + 1])], i + 2
    if s[i] == "ん":
        return "n", i + 1
    one = _HIRAGANA_ONE.get(s[i])
    if one is not None:
        return one, i + 1
    return "", i + 1


def _kana_to_romaji(s: str) -> str:
    s = unicodedata.normalize("NFKC", s)
    s = _katakana_to_hiragana(s)
    parts: list[str] = []
    i = 0
    n = len(s)
    while i < n:
        if s[i] == "っ":
            if i + 1 < n:
                mora, j = _consume_mora(s, i + 1)
                if mora and mora[0].isalpha():
                    parts.append(mora[0])
                parts.append(mora)
                i = j
            else:
                i += 1
            continue
        mora, j = _consume_mora(s, i)
        if mora:
            parts.append(mora)
        i = j
    return "".join(parts)


def _hangul_to_romaja(block: str) -> str:
    parts: list[str] = []
    for ch in block:
        o = ord(ch)
        if 0xAC00 <= o <= 0xD7A3:
            dec = unicodedata.normalize("NFKD", ch)
            lead = vowel = final = ""
            for jc in dec:
                u = ord(jc)
                if u in _H_JAMO_LEAD:
                    lead = _H_JAMO_LEAD[u]
                elif u in _H_JAMO_VOWEL:
                    vowel = _H_JAMO_VOWEL[u]
                elif u in _H_JAMO_FINAL:
                    final = _H_JAMO_FINAL[u]
            parts.append(lead + vowel + final)
        else:
            parts.append(ch)
    return "".join(parts)


def _cyrillic_to_latin(block: str) -> str:
    out: list[str] = []
    for c in block:
        cl = c.lower()
        out.append(_CYRILLIC_LATIN_LOWER.get(cl, ""))
    return "".join(out)


def _cjk_ideograph_visemes(block: str) -> list[str]:
    if lazy_pinyin and Style is not None:
        try:
            syllables = lazy_pinyin(list(block), style=Style.NORMAL, strict=False)
        except Exception:
            syllables = []
        if syllables and len(syllables) == len(block):
            vis: list[str] = []
            for ch, p in zip(block, syllables):
                if p and isinstance(p, str) and re.fullmatch(r"[a-z]+", p, re.I):
                    vis.extend(_word_to_visemes(p))
                else:
                    vis.extend(_fallback_script_viseme(ch))
            if vis:
                return vis
    vis = []
    for ch in block:
        vis.extend(_fallback_script_viseme(ch))
    return vis


def _extend_tokens_from_script(tokens: list[str], raw: str) -> None:
    if re.fullmatch(r"[\uAC00-\uD7A3]+", raw):
        rom = _hangul_to_romaja(raw)
        if rom:
            tokens.extend(_word_to_visemes(rom))
        return
    if re.fullmatch(r"[\u3040-\u309F\u30A0-\u30FF]+", raw):
        rom = _kana_to_romaji(raw)
        if rom:
            tokens.extend(_word_to_visemes(rom))
        return
    if re.fullmatch(r"[\u4E00-\u9FFF\u3400-\u4DBF]+", raw):
        tokens.extend(_cjk_ideograph_visemes(raw))
        return
    if re.fullmatch(r"[\u0400-\u04FF]+", raw):
        rom = _cyrillic_to_latin(raw)
        if rom:
            tokens.extend(_word_to_visemes(rom))


def _tokenize_text(text: str) -> list[str]:
    tokens: list[str] = []
    for raw in _TOKEN_RE.findall(text):
        lowered = raw.lower()
        if lowered in {"[pause]", "[long pause]", "...", ".", "?", ",,", "-"}:
            tokens.append(lowered)
        elif raw == ",":
            tokens.append(",,")
        elif raw.isascii() and raw.isalpha():
            tokens.extend(_word_to_visemes(raw))
        else:
            _extend_tokens_from_script(tokens, raw)
        if len(tokens) >= _MAX_OUTPUT_TOKENS:
            break
    return tokens[:_MAX_OUTPUT_TOKENS]


def generate_viseme_phonemes(text: str) -> list[dict[str, float | str]]:
    """
    Generate simple viseme timeline for avatar lip-sync.

    Returns list of {"phoneme": "A", "start": 0.0, "duration": 0.2}.
    """
    if not text or not text.strip():
        return []

    tokens = _tokenize_text(text)
    if not tokens:
        return []

    start = 0.0
    phonemes: list[dict[str, float | str]] = []
    for token in tokens:
        duration = _PAUSE_DURATION.get(token, _SPEECH_TOKEN_DURATION)
        phonemes.append(
            {
                "phoneme": token if token in _PAUSE_DURATION else token.upper(),
                "start": start,
                "duration": duration,
            }
        )
        start += duration

    return phonemes


def phoneme_timeline_end(phonemes: list[dict]) -> float:
    if not phonemes:
        return 0.0
    last = phonemes[-1]
    return float(last["start"]) + float(last["duration"])


def scale_phonemes_to_duration(
    phonemes: list[dict],
    target_duration: float,
) -> list[dict]:
    """Uniformly scale a viseme timeline so it ends at target_duration seconds."""
    if not phonemes or target_duration <= 0:
        return list(phonemes)

    current_end = phoneme_timeline_end(phonemes)
    if current_end <= 0:
        return list(phonemes)

    scale = target_duration / current_end
    if abs(scale - 1.0) < 1e-4:
        return list(phonemes)

    scaled: list[dict[str, float | str]] = []
    for item in phonemes:
        start = float(item["start"]) * scale
        duration = float(item["duration"]) * scale
        scaled.append(
            {
                "phoneme": item["phoneme"],
                "start": round(start, 4),
                "duration": round(duration, 4),
            }
        )
    return scaled


def chunk_phonemes_by_durations(
    phonemes: list[dict],
    chunk_durations: list[float],
) -> list[list[dict]]:
    """Split phonemes into per-audio-chunk lists using each chunk's playback duration."""
    if not chunk_durations:
        return []
    if not phonemes:
        return [[] for _ in chunk_durations]

    windows: list[tuple[float, float]] = []
    cursor = 0.0
    for duration in chunk_durations:
        windows.append((cursor, cursor + max(duration, 0.0)))
        cursor += max(duration, 0.0)

    grouped: list[list[dict]] = [[] for _ in chunk_durations]
    for item in phonemes:
        start = float(item["start"])
        end = start + float(item["duration"])
        best_index = 0
        best_overlap = -1.0
        for index, (window_start, window_end) in enumerate(windows):
            overlap = max(0.0, min(end, window_end) - max(start, window_start))
            if overlap > best_overlap:
                best_overlap = overlap
                best_index = index
        if best_overlap > 0:
            grouped[best_index].append(item)
        else:
            grouped[-1].append(item)
    return grouped


def align_phonemes_to_audio(
    phonemes: list[dict],
    audio_chunks: list[bytes],
    *,
    sample_rate: int,
) -> tuple[list[dict], list[list[dict]]]:
    """Scale viseme timing to match real PCM playback duration, then split per chunk."""
    if not audio_chunks:
        return phonemes, []

    chunk_durations = pcm_chunk_durations_seconds(audio_chunks, sample_rate=sample_rate)
    total_duration = sum(chunk_durations)
    if total_duration <= 0:
        return phonemes, [[] for _ in audio_chunks]

    scaled = scale_phonemes_to_duration(phonemes, total_duration)
    return scaled, chunk_phonemes_by_durations(scaled, chunk_durations)
