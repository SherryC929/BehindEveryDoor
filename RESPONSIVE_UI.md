# Responsive UI

`src/responsive-tokens.css` owns shared UI dimensions. The baseline is 1440 × 900;
below it, existing mobile/tablet rules remain active. A bounded CSS length unit
grows only when **both** viewport width and height allow it. It reaches 1.25px
at 1920 × 1080 and caps at 1.5px on larger displays. This changes actual fonts,
spacing and box dimensions, not transforms or browser zoom. Book typography has
a gentler 1.3px cap. Scene geometry, camera and placement sizes are independent.

Adjust semantic tokens (`--ui-panel`, `--ui-body`, `--ui-title`, `--ui-photo`,
`--ui-tools`, `--ui-questions`, `--ui-answer`, `--ui-safe`) here. Small spacings
use multiples of `--ui-unit`. `readUiTokens()` resolves these CSS lengths once
per viewport size; main.js and questions.js use those same values for placement.
Navigation PNG coordinates are percentages normalized from original alpha bounds.

Desktop panels scroll only when constrained by viewport height; panel-below and
questions-flow retain document scrolling. Questions retain head projection and
fall back to flow if column clearance or measured vertical space is insufficient.
Scrapbook continues to measure and paginate its original content on resize.

Computed targets (not browser measurements):

| Viewport | Panel max | Body | Title | Padding | Photo height | Questions / answer max | Tools |
|---|---:|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 342 available | 13.5 | 25 | 22 | 110 | flow | 56 |
| 768 × 1024 | 410 | 13.5 | 25 | 22 | 110 | flow | 56 |
| 1280 × 720 | 410 | 13.5 | 25 | 22 | 110 | flow | 72 |
| 1440 × 900 | 410 | 13.5 | 25 | 22 | 110 | 430 / 370 | 72 |
| 1920 × 1080 | 512.5 | 16.875 | 31.25 | 27.5 | 137.5 | 537.5 / 462.5 | 90 |
| 2560 × 1440 | 615 | 20.25 | 37.5 | 33 | 165 | 645 / 555 | 108 |
| 3440 × 1440 | 615 | 20.25 | 37.5 | 33 | 165 | 645 / 555 | 108 |
| 3840 × 2160 | 615 | 20.25 | 37.5 | 33 | 165 | 645 / 555 | 108 |

Actual panel/bubble widths can be smaller when projected characters need space.
Browser validation still needs all six occupations, three Archive pages, full
answers, resize during Reflection, scrolling, navigation hover, and sticker/note
drops. The numeric token tests do not establish visual clearance or drag accuracy.
