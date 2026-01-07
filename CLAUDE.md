# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

```bash
npm run dev      # Start Vite development server
npm run build    # Production build
npm run preview  # Preview production build locally
```

## Architecture Overview

This is an Eisenhower Matrix task management app with an integrated Pomodoro timer, built with **Vite + React 18**.

### Single-Component Architecture

All application logic lives in `src/App.jsx` (~843 lines). This includes:
- Task state management via React hooks (useState, useEffect, useRef)
- Inline CSS-in-JS styling with a theme object
- Nested sub-components: TaskItem, DueSoonPanel, PomodoroTimer (not extracted)

### Data Flow

- **Persistence**: localStorage with keys `eisenhower-tasks`, `eisenhower-editor`, `eisenhower-darkmode`
- **No external state management** - all state is local to EisenhowerApp component

### Task Syntax

Tasks use a markdown-style format with metadata annotations:
- `- [ ]` or `- [x]` for incomplete/complete
- `@urgent` / `@important` flags
- `@due:YYYY-MM-DD` for due dates
- `#notes:text` for annotations

### Key Functions in App.jsx

- `parseTaskFromLine()` - Parses markdown task syntax into task objects
- `addTaskFromEditor()` - Validates and adds tasks
- `getQuadrantTasks(urgent, important)` - Filters tasks for matrix quadrants
- `getDueSoonTasks()` - Returns tasks due within 3 days

### Views

- **Editor view**: Text editor for task input with due-soon panel
- **Matrix view**: 2x2 Eisenhower grid (Do First/Schedule/Delegate/Eliminate)
