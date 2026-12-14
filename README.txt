# Somnia

A two-page sleep tracker and dream journal prototype made with plain HTML, CSS and JavaScript.

## Files
- `index.html` — page structure and the two main views
- `style.css` — Midnight theme and responsive layout
- `script.js` — navigation, sleep score, sleep history, dream journal and demo dream reflection
- `images/` — optional folder for your own images

## Run the site
1. Keep all files in the same `Somnia` folder.
2. Open `index.html` in a browser, or use the Live Server extension in Visual Studio Code.
3. Use the top navigation to switch between Sleep Tracker and Dream Journal.

## What works
- Sleep duration is calculated from bedtime and wake-up time.
- Sleep score is an illustrative score based on duration, self-rated quality and morning mood.
- Sleep and dream entries are saved in the current browser with `localStorage`.
- Dream entries can be selected, reflected on and deleted.
- The reflection demo checks broad keywords and offers cautious prompts.

## Important note about the demo analysis
The included dream reflection is NOT a live AI model. It uses simple keyword matching in `script.js` so the prototype works without accounts, servers or API keys. It does not diagnose a person or establish what a dream means.

To add real AI later, connect a secure backend service to an AI provider. Do not put a private API key in `script.js` or any browser-visible file.

## Add your own images
You can put image files in the `images` folder and reference them from `index.html` or `style.css`, for example:
`<img src="images/your-image.jpg" alt="Night sky">`
