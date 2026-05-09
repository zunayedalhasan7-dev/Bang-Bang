export const GDD_MARKDOWN = `
# 🎮 BANG BANG - GAME DESIGN DOCUMENT

**Tagline:** "Think Fast. Mark Faster. BANG First."

## 🎯 CORE GAME CONCEPT
Bang Bang is a fast-paced multiplayer strategy + reaction game. Each player has a 5x5 board containing numbers.
Numbers are announced/generated one by one. Matching tiles become marked/cut.
Completed lines generate "Bangs."

The first player to reach 5 Bangs enters the **Final Bang Phase**.
A huge animated "BANG!" button appears on screen. The fastest player to press it wins the match.

## 🧠 GAME MODES
### 1. Multiplayer Online (Planned)
* Real-time multiplayer & Matchmaking
* Private room system & Voice chat
* Reaction battle ending

### 2. Single Player vs AI (Playable in this Prototype)
* AI simulates real player behavior
* AI board remains hidden except marked tiles, creating suspense.

## 🎨 VISUAL STYLE & COLOR SYSTEM
* **Style:** Modern Minimal Casual 3D
* **Theme:** Dark Neon Casual
* **Palette:** Deep Navy Background, Neon Blue Glow, Electric Purple Accent, Neon Pink Highlights.

## 🧩 BOARD DESIGN
* **Grid:** 5x5 Grid
* **Tiles:** Rounded corners, soft 3D depth, responsive touch, smooth animations.

## 💥 BANG SYSTEM
When a line completes (Horizontal or Vertical), it generates 1 Bang.
The UI will showcase glowing impacts and satisfying visual feedback upon completion.

## 🏆 FINAL BANG PHASE
When a player reaches 5 Bangs:
* Time slows slightly, audio becomes intense.
* Huge glowing "BANG!" button appears.
* Players race to tap first. The fastest reaction time wins.

## 🛠 TECHNICAL ARCHITECTURE (React Prototype)
This prototype is built using React, Tailwind CSS, and Framer Motion. 
It encapsulates the **Single Player vs AI** experience, showcasing the Neon aesthetic, board logic, line detection, and the pivotal Final Bang reaction test.
`;
