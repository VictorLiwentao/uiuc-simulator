# Shared geographic config. Keep in sync with src/config.js.
import math
# Origin: centre of the Main Quad lawn, UIUC.
LAT0, LON0 = 40.10735, -88.22720
# Bounding box (south, west, north, east): main campus + Campustown + both downtowns.
BBOX = (40.0830, -88.2620, 40.1250, -88.2030)
KX = 111320 * math.cos(math.radians(LAT0))
KZ = 110574
def proj(lat, lon):
    return ((lon - LON0) * KX, -(lat - LAT0) * KZ)
def unproj(x, z):
    return (LAT0 - z / KZ, LON0 + x / KX)
