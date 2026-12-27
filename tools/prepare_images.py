"""Makes images/asleep.webp, images/alive.webp and images/mask.png
from the two pictures in images/original.

    pip install opencv-python numpy
    python tools/prepare_images.py

The hand-placed points below fit this statue. For another subject, move them.
"""
from pathlib import Path
import cv2
import numpy as np

IMAGES = Path(__file__).resolve().parent.parent / "images"
asleep = cv2.imread(str(IMAGES / "original" / "asleep.png"))[:, :, :3]
alive = cv2.imread(str(IMAGES / "original" / "alive.png"))[:, :, :3]
h, w = asleep.shape[:2]


# 1. Line the two faces up, so nothing jumps when a pane clears
def edges(img):
    grey = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    return cv2.GaussianBlur(cv2.createCLAHE(3, (8, 8)).apply(grey), (5, 5), 0)

face = np.zeros((h, w), np.uint8)
cv2.ellipse(face, (838, 370), (150, 240), 0, 0, 360, 255, -1)
_, move = cv2.findTransformECC(
    edges(asleep), edges(alive), np.eye(2, 3, dtype=np.float32), cv2.MOTION_AFFINE,
    (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), face, 5)
alive = cv2.warpAffine(alive, move, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP,
                       borderMode=cv2.BORDER_REPLICATE)

# 2. Cut the statue out (GrabCut), so the big name can stand behind her
BG, FG, MAYBE_BG, MAYBE_FG = 0, 1, 2, 3


def grabcut(marks, rounds):
    cv2.grabCut(alive, marks, None, np.zeros((1, 65)), np.zeros((1, 65)), rounds, cv2.GC_INIT_WITH_MASK)
    return ((marks == FG) | (marks == MAYBE_FG)).astype(np.uint8) * 255


marks = np.full((h, w), MAYBE_BG, np.uint8)
cv2.ellipse(marks, (832, 300), (262, 310), 0, 0, 360, MAYBE_FG, -1)
cv2.fillPoly(marks, [np.array([[720, 540], [945, 540], [960, 640], [1180, 690], [1300, 800],
                               [1375, 941], [310, 941], [350, 800], [430, 735], [700, 650]])], MAYBE_FG)
marks[:, :300] = marks[:, 1390:] = marks[:600, :560] = marks[:600, 1100:] = BG
cv2.ellipse(marks, (835, 330), (170, 230), 0, 0, 360, FG, -1)
cv2.ellipse(marks, (835, 70), (100, 45), 0, 0, 360, FG, -1)
cv2.fillPoly(marks, [np.array([[740, 560], [930, 560], [940, 680], [1160, 760], [1300, 900],
                               [1310, 941], [360, 941], [400, 820], [500, 760], [730, 690]])], FG)
statue = grabcut(marks, 6)
_, labels, stats, _ = cv2.connectedComponentsWithStats(statue)
statue = (labels == 1 + stats[1:, 4].argmax()).astype(np.uint8) * 255

# the loose curl on the left is thin, so it gets its own pass
curl = np.array([[672, 440], [648, 497], [668, 530], [686, 560], [668, 598], [676, 634]])
marks = np.zeros((h, w), np.uint8)
cv2.polylines(marks, [curl], False, MAYBE_FG, 34)
cv2.polylines(marks, [curl], False, FG, 5)
statue[grabcut(marks, 4) > 0] = 255

# 3. Pick out the blue and gold flowers by colour: they also sit in front of the name
hue, sat, val = cv2.split(cv2.cvtColor(alive, cv2.COLOR_BGR2HSV))
blue = (hue > 98) & (hue < 122) & (sat > 95) & (val > 70)
gold = (hue > 12) & (hue < 30) & (sat > 150) & (val > 150)
flowers = cv2.morphologyEx((blue | gold).astype(np.uint8) * 255, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
_, labels, stats, _ = cv2.connectedComponentsWithStats(flowers)
big = np.zeros(len(stats), np.uint8)
big[1:] = (stats[1:, 4] > 500) * 255
flowers = big[labels]


# 4. Trim the edges that the alignment stretched, and save
def trim(img):
    return img[8:926, 28:1660]


def soften(mask):
    return cv2.GaussianBlur(cv2.erode(mask, np.ones((3, 3), np.uint8)), (0, 0), 1.1)


cv2.imwrite(str(IMAGES / "asleep.webp"), trim(asleep), [cv2.IMWRITE_WEBP_QUALITY, 88])
cv2.imwrite(str(IMAGES / "alive.webp"), trim(alive), [cv2.IMWRITE_WEBP_QUALITY, 90])
# red = statue, green = flowers (OpenCV writes blue, green, red)
cv2.imwrite(str(IMAGES / "mask.png"), cv2.merge([np.zeros((918, 1632), np.uint8), trim(soften(flowers)), trim(soften(statue))]))
print("Done: asleep.webp, alive.webp, mask.png")
