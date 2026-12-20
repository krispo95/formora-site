"""Builds the synthetic photo fixtures for the end-to-end tests.

No real person and no real place: flat colours, a made-up camera, and GPS
coordinates in the middle of the South Atlantic, there so a test can prove
they do not survive into the exported image.

    python3 tests/fixtures/make-fixtures.py
"""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).parent

# Displayed upright, this photo is portrait: red on top, blue below.
shown = Image.new("RGB", (300, 400), (220, 30, 30))
shown.paste((30, 60, 220), (0, 200, 300, 400))
# Stored on its side, with EXIF Orientation 6 ("rotate 90° clockwise to
# display") — what an iPhone writes for a portrait photo.
stored = shown.rotate(90, expand=True)
exif = Image.Exif()
exif[0x0112] = 6                       # Orientation
exif[0x010F] = "SECRETCAM-MAKE"        # Make
exif[0x0110] = "SECRETCAM-MODEL"       # Model
gps = {1: "S", 2: (10.0, 30.0, 0.0), 3: "W", 4: (20.0, 15.0, 0.0)}
exif[0x8825] = gps                     # GPSInfo
stored.save(HERE / "SECRET-PHOTO-9f3k.jpg", "JPEG", quality=90, exif=exif.tobytes())

Image.new("RGB", (300, 400), (40, 170, 90)).save(HERE / "second-photo.png", "PNG")
(HERE / "not-a-photo.jpg").write_text("this is not an image\n")
print("fixtures written")
