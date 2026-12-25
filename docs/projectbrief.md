# Project Brief

## What This Project Is

Looped is an interactive web story about the patterns that shape a person’s experience.

The repository also hosts [Echo, a local German pronunciation trainer](shadowing/README.md), in `shadowing/`. The static deployment requirements below apply to Looped.

## Core Capabilities

- Presents a person's life as an interactive, scrollable visualization.
- Guides viewers through the visualization in stages and steps.
- Uses animation to clarify transitions between loops.

## Key External Dependencies

None planned. The app should work as a static site in a modern browser.

## Module Overview

- `site/looper/index.html` serves the reader experience at `/story`. It owns the text, scene framing, animation and interaction. See [the storyboard](../lab/STORYBOARD.md) for the narrative sequence.
- `lab/journey.html` serves the earlier drawing studies and Threads controls at `/journey`. Changes here do not automatically reach the story.
- `lab/index.html` and `lab/lab.js` serve the geometry experiments at `/`. The lab saves a frame, its settings and a note through `lab/server.js`.
