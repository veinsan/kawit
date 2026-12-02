"""The legal-basis corpus (docs/ARCHITECTURE.md section 7.1). Official texts only.

Approved for download by the user on 2026-12-02. Two official pages block automated access
(the EU Green Forum myth buster and the Capacity4dev geolocation note) and are left out
rather than worked around.
"""

# EU acts come from Cellar, the Publications Office's API for machine access; EUR-Lex itself
# answers scripts with a bot challenge. Reuse of EU documents is allowed with acknowledgment
# (Commission Decision 2011/833/EU); only the Official Journal text is authentic.
CELLAR = "http://publications.europa.eu/resource/celex/"
EU_LICENCE = "EU reuse policy, Commission Decision 2011/833/EU: reuse allowed with acknowledgment"
# UU 28/2014 Pasal 42: statutes and regulations carry no copyright.
ID_LICENCE = "No copyright on regulations (UU 28/2014 Pasal 42)"

SOURCES = [
    {
        "id": "eudr",
        "title": "Regulation (EU) 2023/1115 on deforestation-free products, consolidated text of 18 September 2026",
        "publisher": "European Union",
        "url": CELLAR + "02023R1115-20260918",
        "page": "https://eur-lex.europa.eu/eli/reg/2023/1115/2026-09-18",
        "format": "xhtml",
        "language": "english",
        "licence": EU_LICENCE,
    },
    {
        "id": "guidance",
        "title": "Commission Notice C/2026/3896: Guidance Document for Regulation (EU) 2023/1115",
        "publisher": "European Commission",
        "url": CELLAR + "52026XC03896",
        "page": "https://eur-lex.europa.eu/eli/C/2026/3896/oj",
        "format": "xhtml",
        "language": "english",
        "licence": EU_LICENCE,
    },
    {
        "id": "benchmarking",
        "title": "Commission Implementing Regulation (EU) 2025/1093: list of countries presenting a low or high risk",
        "publisher": "European Commission",
        "url": CELLAR + "32025R1093",
        "page": "https://eur-lex.europa.eu/eli/reg_impl/2025/1093/oj",
        "format": "xhtml",
        "language": "english",
        "licence": EU_LICENCE,
    },
    {
        "id": "jrc-accuracy",
        "title": "JRC: accuracy assessment of the Global Forest Cover 2020 map (JRC141231)",
        "publisher": "Joint Research Centre",
        "url": "https://publications.jrc.ec.europa.eu/repository/handle/JRC141231",
        "page": "https://publications.jrc.ec.europa.eu/repository/handle/JRC141231",
        "format": "pdf-from-page",
        "language": "english",
        "licence": "CC BY 4.0, stated in the report under Commission Decision 2011/833/EU",
    },
    {
        "id": "essd-gfc2020",
        "title": "Earth System Science Data 18, 1331 (2026): the JRC Global Forest Cover 2020 map",
        "publisher": "Copernicus Publications",
        "url": "https://essd.copernicus.org/articles/18/1331/2026/",
        "page": "https://essd.copernicus.org/articles/18/1331/2026/",
        "format": "html",
        "language": "english",
        "licence": "CC BY 4.0",
    },
    {
        "id": "permenlhk-9-2021",
        "title": "Peraturan Menteri LHK Nomor 9 Tahun 2021 tentang Pengelolaan Perhutanan Sosial",
        "publisher": "Kementerian Lingkungan Hidup dan Kehutanan",
        # The PDF link on the details page opens a viewer; /Download/ serves the file itself.
        "url": "https://peraturan.bpk.go.id/Download/288568/Permen%20LHK%20Nomor%209%20Tahun%202021.pdf",
        "page": "https://peraturan.bpk.go.id/Details/235324/permen-lhk-no-9-tahun-2021",
        "format": "pdf",
        "language": "indonesian",
        "licence": ID_LICENCE,
    },
]
