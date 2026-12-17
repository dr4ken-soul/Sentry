# Sentry demo video

90-second `product-launch-film` for Sentry, built from the Motion-Design-Studio framework.

## Output

- `out/sentry-demo.mp4` — final deadline master (90 s, 1920x1080, 30fps, H.264/AAC; still-sequence fallback)
- SHA-256: `41c0c36e43fe02c32283ac5170558131612b265e72de9806208f2c7d07b3cd84`
- `src/` — Remotion source composition (editable, deterministic)
- `stills/` — full-resolution approved proof frames
- `captures/` — genuine Sentry UI captures
- `src/audio/` — narration, original score and SFX
- `docs/` — brief, direction, storyboard, reference analysis, provenance and inventory

## Reproduce

```sh
cd demo-video
npm ci
npx remotion compositions src/index.ts --browser-executable=/usr/bin/chromium
npx remotion render src/index.ts Sentry out/sentry-demo-remotion.mp4 --browser-executable=/usr/bin/chromium
```

The shipped `out/sentry-demo.mp4` is the deadline fallback assembled from the approved Remotion proof frames with the full narration and original score. See `docs/production-summary.md`.

## Tools

Node 26.15.0, Remotion 4.0.330, Chromium 156, FFmpeg/FFprobe 7.1.6, Python 3.13. No API credentials are required.
