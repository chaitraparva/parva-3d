# Real-ESRGAN x2 upscale of every PNG in SRC → JPG in OUT (resumable). Uses Apple GPU (MPS) when available.
import sys, os, glob, time, torch, numpy as np
from PIL import Image, ImageFilter
from spandrel import ModelLoader
src, out, weights = sys.argv[1:4]
dev = "mps" if torch.backends.mps.is_available() else "cpu"
model = ModelLoader().load_from_file(weights).to(dev).eval()
files = sorted(glob.glob(f"{src}/*.png")); todo = [f for f in files if not os.path.exists(f"{out}/{os.path.basename(f)[:-4]}.jpg")]
print(f"device={dev}  {len(files)-len(todo)} done, {len(todo)} to go", flush=True)
def up(img, tile=480, pad=16):
    x = torch.from_numpy(np.asarray(img, dtype=np.float32).transpose(2, 0, 1) / 255.)[None].to(dev)
    _, _, H, W = x.shape; s = 2; y = torch.zeros(1, 3, H * s, W * s, device=dev)
    with torch.no_grad():
        for t in range(0, H, tile):
            for l in range(0, W, tile):
                t0, l0 = max(t - pad, 0), max(l - pad, 0); t1, l1 = min(t + tile + pad, H), min(l + tile + pad, W)
                o = model(x[:, :, t0:t1, l0:l1]); h, w = min(tile, H - t) * s, min(tile, W - l) * s
                y[:, :, t*s:t*s+h, l*s:l*s+w] = o[:, :, (t-t0)*s:(t-t0)*s+h, (l-l0)*s:(l-l0)*s+w]
    return Image.fromarray((y[0].clamp(0, 1).cpu().numpy().transpose(1, 2, 0) * 255).round().astype(np.uint8))
t0 = time.time()
for i, f in enumerate(todo, 1):
    im = up(Image.open(f).convert("RGB")).resize((3840, 2160), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.0, 30, 2))
    im.save(f"{out}/{os.path.basename(f)[:-4]}.jpg", quality=93)
    el = time.time() - t0; print(f"  frame {i}/{len(todo)}  ~{el/i*(len(todo)-i)/60:.0f} min left", flush=True)
