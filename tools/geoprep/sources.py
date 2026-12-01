"""Reference datasets, their licences and attribution. Recorded in ref_meta by load.py."""

# Kecamatan Pangalengan, Kertasari, and Ibun (lon_min, lat_min, lon_max, lat_max).
AOI_BOUNDS = (107.47, -7.33, 107.84, -7.02)

SOURCES = {
    "forest2020": {
        "name": "JRC Global map of forest cover 2020, version 4",
        "file": "JRC_GFC2020_V4_N0_E100.tif",
        "url": "https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/FOREST/GFC2020/LATEST/tiles/JRC_GFC2020_V4_N0_E100.tif",
        "license": "CC BY 4.0",
        "attribution": "European Commission, Joint Research Centre, Global map of forest cover 2020 - version 4 (2026), doi:10.2905/JRC.3KATEH8",
    },
    "loss": {
        "name": "Hansen/UMD Global Forest Change 2000-2025, v1.13, lossyear",
        "file": "Hansen_GFC-2025-v1.13_lossyear_00N_100E.tif",
        "url": "https://storage.googleapis.com/earthenginepartners-hansen/GFC-2025-v1.13/Hansen_GFC-2025-v1.13_lossyear_00N_100E.tif",
        "license": "CC BY 4.0",
        "attribution": "Source: Hansen/UMD/Google/USGS/NASA. Hansen et al. (2013), Science 342: 850-53",
    },
    "admin": {
        "name": "geoBoundaries Indonesia ADM2 (simplified)",
        "file": "geoBoundaries-IDN-ADM2_simplified.geojson",
        "url": "https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/IDN/ADM2/geoBoundaries-IDN-ADM2_simplified.geojson",
        "license": "CC BY 3.0 IGO",
        "attribution": "geoBoundaries (Runfola et al. 2020); source BPS, WFP, OCHA ROAP",
    },
    "forest_estate": {
        "name": "Sample forest estate polygons drawn by the Kawit team",
        "file": None,
        "url": None,
        "license": "Data contoh",
        "attribution": "Data contoh, bukan batas kawasan hutan resmi",
    },
}
