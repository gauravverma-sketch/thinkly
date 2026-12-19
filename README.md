# Thinkly

A calm place to capture ideas, tasks, questions and insights. Built with React and Vite, with a liquid glass interface.

## Features

- Save thoughts with a tag: Idea, Task, Question or Insight
- Filter saved thoughts by tag
- Delete thoughts you no longer need
- Thoughts are stored in your browser (localStorage), so nothing leaves your device
- Liquid glass UI: frosted blur, specular edges and a displacement filter for the refractive effect (best in Chromium-based browsers; Safari and Firefox fall back to a clean frosted blur)
- Respects `prefers-reduced-motion`

## Getting started

```bash
npm install
npm run dev      # start the dev server
npm run build    # production build in dist/
npm run preview  # preview the production build
```

## Project structure

```
src/
  App.jsx     UI, state and the thought list
  index.css   Background, liquid glass styles and layout
  main.jsx    Entry point
```

## Notes

- The liquid distortion lives in `App.jsx` (the `thinkly-liquid` SVG filter) and is applied with `.glass.liquid` in `index.css`.
- Plain `.glass` surfaces use only blur and highlights, which is lighter on performance.
