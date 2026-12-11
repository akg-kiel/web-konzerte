"""Generate smaller, renamed Merriweather derivatives (fonttools[woff])."""
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONTS = Path(__file__).resolve().parents[1] / "public" / "fonts"


def rename(font, family):
    # OFL reserves the Merriweather name. Keep the original copyright and licence.
    for name in font["name"].names:
        if name.nameID in (1, 3, 4, 6, 16, 25) or name.nameID >= 256:
            value = name.toUnicode()
            replacement = family.replace(" ", "") if name.nameID in (6, 25) else family
            name.string = value.replace("Merriweather", replacement)


for charset in ("latin", "latin-ext"):
    with TTFont(FONTS / f"merriweather-{charset}-wght-normal.woff2", recalcTimestamp=False) as source:
        cmap = source.getBestCmap()
        # All ordinary display headings use weight 400; preserve the complete glyph set.
        font = instantiateVariableFont(source, {"wght": 400}, updateFontNames=True)
        assert font.getBestCmap() == cmap
        rename(font, "Petrus Text")
        font.save(FONTS / f"petrus-text-{charset}-normal.woff2", reorderTables=False)

# Fixed home title and quotation; keep the variable weights for the hero and quote.
texts = {
    "normal": "Konzerte in der",
    "italic": "Petruskirche Kiel Musik drückt das aus, was nicht gesagt werden kann und worüber zu schweigen unmöglich ist.",
}
for style, text in texts.items():
    with TTFont(FONTS / f"merriweather-latin-wght-{style}.woff2", recalcTimestamp=False) as font:
        options = subset.Options()
        options.name_IDs = ["*"]
        options.name_legacy = True
        options.name_languages = ["*"]
        sub = subset.Subsetter(options=options)
        sub.populate(text=text)
        sub.subset(font)
        assert set(map(ord, text)) <= font.getBestCmap().keys()
        rename(font, "Petrus Display")
        font.save(FONTS / f"petrus-display-{style}.woff2", reorderTables=False)
