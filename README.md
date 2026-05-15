# Storebox Frontend Assignment - File Explorer

Custom React + TypeScript implementation of a VS Code-style file explorer.

## Features

- Create a file at root level
- Create a folder at root level
- Create nested files and folders inside any folder
- Edit file name
- Edit folder name
- Delete file
- Delete folder
- Edit file content in the right-side editor panel

## Tech Stack

- React 19
- TypeScript
- Vite

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Start development server:

```bash
npm run dev
```

3. Build for production:

```bash
npm run build
```

4. Preview production build:

```bash
npm run preview
```

## Notes

- No ready-made file tree library is used.
- Tree rendering and all create/edit/delete logic are implemented manually with recursive components and immutable state updates.
