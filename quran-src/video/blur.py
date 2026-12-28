"""python3 blur.py مجلد/f : يدمج اللقطات الفرعية في إطار واحد بمتوسط ضوئي (ضبابية الحركة)"""
import glob, os, sys
import numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
def one(a):
    fs = [a[:-6] + f'_{k}.jpg' for k in range(8)]
    m = np.mean([(np.asarray(Image.open(f), np.float32) / 255) ** 2.2 for f in fs], 0)
    Image.fromarray((m ** (1 / 2.2) * 255 + .5).astype(np.uint8)).save(a[:-6] + '.jpg', quality=95)
    for f in fs: os.remove(f)
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as p: list(p.map(one, sorted(glob.glob(sys.argv[1] + '/*_0.jpg'))))
