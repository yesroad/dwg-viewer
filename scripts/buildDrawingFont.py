"""도면 폰트 public/cad-data/fonts/noto-sans-kr.woff 만들기.

원본: https://github.com/google/fonts/tree/main/ofl/notosanskr 의 NotoSansKR[wght].ttf
준비: pip install fonttools==4.69.1
실행: python scripts/buildDrawingFont.py <원본 파일>

굵기를 400으로 고정하고 형식만 WOFF로 변환. 글자는 하나도 빼지 않음.
"""

import sys
from pathlib import Path

from fontTools.ttLib import TTFont, sfnt
from fontTools.varLib import instancer

OUTPUT = Path(__file__).resolve().parent.parent / "public/cad-data/fonts/noto-sans-kr.woff"

HANGUL = "".join(map(chr, range(0xAC00, 0xD7A4)))
ASCII = "".join(map(chr, range(0x20, 0x7F)))
GREEK = "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρστυφχψω"
PUNCTUATION = "·…‘’“”「」『』〈〉《》【】〔〕、。～–―"
SYMBOLS = "°±Ø×÷²³µ∅⌀≤≥≠㎡㎥㎜㎝㎞㎏℃※→←↑↓○●◎□■△▲▽▼◇◆☆★∠⊥∥√∞∴"


def ks_x_1001() -> str:
    """예전 DWG가 쓰는 한글 코드(KS X 1001)의 글자 전체. 한자 4,888자 포함"""
    chars = []
    for lead in range(0xA1, 0xFF):
        for trail in range(0xA1, 0xFF):
            try:
                chars.append(bytes((lead, trail)).decode("euc_kr"))
            except UnicodeDecodeError:
                continue
    return "".join(chars)


def build(source: str) -> None:
    font = TTFont(source, recalcTimestamp=False)
    instancer.instantiateVariableFont(font, {"wght": 400}, inplace=True, updateFontNames=True)
    font.flavor = "woff"
    sfnt.ZLIB_COMPRESSION_LEVEL = 9
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    font.save(OUTPUT)


def verify(source: str) -> bool:
    before = set(TTFont(source, lazy=True).getBestCmap())
    result = TTFont(OUTPUT, lazy=True)
    after = set(result.getBestCmap())
    print(f"{OUTPUT.name}: {OUTPUT.stat().st_size:,}바이트, 글자 {len(after):,}개, 굵기 {result['OS/2'].usWeightClass}")
    print(f"원본에서 빠진 글자: {len(before - after)}개")
    groups = {"한글": HANGUL, "영문, 숫자": ASCII, "그리스 문자": GREEK, "문장 부호": PUNCTUATION, "기호": SYMBOLS, "KS X 1001": ks_x_1001()}
    for name, chars in groups.items():
        missing = [c for c in chars if ord(c) not in after]
        print(f"{name} {len(chars):,}자 중 없는 글자: {' '.join(f'{c}(U+{ord(c):04X})' for c in missing) or '없음'}")
    return before == after


if __name__ == "__main__":
    build(sys.argv[1])
    sys.exit(0 if verify(sys.argv[1]) else 1)
