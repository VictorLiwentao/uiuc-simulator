# Download real ground elevation for the map box: USGS 3DEP bare-earth DEM (lidar-derived), 2 m grid, float32 GeoTIFF.
# Source: The National Map 3DEP Elevation ImageServer (public domain, no key). ~25 MB, saved to data/dem/ (not committed).
# Then run: python3 tools/bake_terrain.py
import os, sys, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
from config import BBOX, KX, KZ

S, W, N, E = BBOX
STEP = 2.0
cols = round((E - W) * KX / STEP)
rows = round((N - S) * KZ / STEP)
url = ("https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage"
       f"?bbox={W},{S},{E},{N}&bboxSR=4326&imageSR=4326&size={cols},{rows}"
       "&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image")
os.makedirs("data/dem", exist_ok=True)
out = "data/dem/dem2m.tif"
print(f"fetching {cols}x{rows} elevation grid ...")
with urllib.request.urlopen(url, timeout=300) as r, open(out, "wb") as f:
    f.write(r.read())
print(out, os.path.getsize(out), "bytes")
