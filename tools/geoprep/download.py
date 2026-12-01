"""Fetch the raw reference data into raw/ (git-ignored). Skips files already present.

The raster tiles are 10x10 degrees (255 MB and 86 MB) and stored in row strips, so only
the demo-area rows are read over HTTP range requests and saved as small clipped GeoTIFFs.
"""

import urllib.request
from pathlib import Path

import rasterio
from rasterio.windows import from_bounds

from sources import AOI_BOUNDS, SOURCES

RAW = Path(__file__).parent / "raw"
GDAL_HTTP = {
    "GDAL_DISABLE_READDIR_ON_OPEN": "EMPTY_DIR",
    "GDAL_HTTP_MERGE_CONSECUTIVE_RANGES": "YES",
    "CPL_VSIL_CURL_CHUNK_SIZE": "1048576",
}


def clipped(key: str) -> Path:
    return RAW / SOURCES[key]["file"].replace(".tif", "_aoi.tif")


def clip_raster(key: str) -> None:
    target = clipped(key)
    if target.exists():
        print(f"{key}: already have {target.name}")
        return
    print(f"{key}: reading demo-area rows from {SOURCES[key]['url']}")
    with rasterio.Env(**GDAL_HTTP), rasterio.open("/vsicurl/" + SOURCES[key]["url"]) as src:
        window = from_bounds(*AOI_BOUNDS, transform=src.transform).round_offsets().round_lengths()
        band = src.read(1, window=window)
        profile = src.profile | {
            "width": band.shape[1],
            "height": band.shape[0],
            "transform": src.window_transform(window),
            "tiled": False,
            "compress": "lzw",
        }
    with rasterio.open(target, "w", **profile) as dst:
        dst.write(band, 1)
    print(f"{key}: {band.shape[1]}x{band.shape[0]} px, {target.stat().st_size:,} bytes")


def download(key: str) -> None:
    target = RAW / SOURCES[key]["file"]
    if target.exists():
        print(f"{key}: already have {target.name}")
        return
    print(f"{key}: downloading {SOURCES[key]['url']}")
    partial = target.with_suffix(target.suffix + ".part")
    # Some hosts refuse urllib's default User-Agent.
    request = urllib.request.Request(SOURCES[key]["url"], headers={"User-Agent": "kawit-geoprep/0.1"})
    with urllib.request.urlopen(request) as response:
        partial.write_bytes(response.read())
    partial.rename(target)
    print(f"{key}: {target.stat().st_size:,} bytes")


def main() -> None:
    RAW.mkdir(exist_ok=True)
    clip_raster("forest2020")
    clip_raster("loss")
    download("admin")
    download("imagery2020")
    download("imagery2024")


if __name__ == "__main__":
    main()
