# Performance notes

The measured production output occupied about 5.4 MiB on disk. The main JavaScript bundle was 285.87 kB before compression and 93.73 kB gzip. CSS was 17.60 kB and 5.82 kB gzip. PixiJS loads asynchronously. The portable build embeds the artwork and fonts in a single HTML file.

The 20 Hz simulation has a 2,400 tick hard cap. Playback samples those frames using elapsed time. Particle rendering uses a separate ticker, 480 sparks at most and 12 short effect rings. Quality levels adjust density and cap the visual ticker at 20, 30, 45, 60 or 60 updates per second. Low disables card foil. These are limits, not measured frame rates.

QA ran in Linux Chromium with software WebGL enabled. The 60 FPS targets for 1080p and 1440p on an RTX 3070 Ti remain unverified. GPU memory, long-session heap retention and frame pacing require target hardware tests.
