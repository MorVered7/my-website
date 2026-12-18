# Personal website: the floating desk

**Goal:** employers and friends land on a cozy, night-lit floating desk, spin it around, click the old computer, and explore a Windows 95/98-style desktop holding your work.

## Simplest way to build it
- **Three.js + Vite + plain JavaScript.** One scene and one page, so React would add setup without helping.
- **The desktop is normal HTML/CSS, not 3D.** The camera flies to the monitor, then the real desktop fades in over it. Text stays sharp and links just work.
- **98.css** (a free stylesheet) for the grey windows and buttons, with original icons, name and sounds instead of Microsoft's.
- **Free 3D models** whose licenses allow reuse, with sources and credits listed in `CREDITS.md`.
- **One content file** holds all projects, bio and links, so placeholders are easy to replace.
- **No server:** Contact uses email and social links. Free static hosting.

## Steps (you check each one before I start the next)
1. **Project setup.** Git, Vite, a blank dark page. *Check: `npm run dev` opens it with no errors.*
2. **Floating desk from plain boxes.** Gentle bobbing; drag to orbit, scroll to zoom, with limits. *Check: the desk stays centered and you can't go under it or lose it.*
3. **Click the computer.** Camera flies in, a blank teal desktop fills most of the screen, and Esc or "Shut Down" flies back. *Check: go in and out several times; dragging never counts as a click.*
4. **Real models and night lighting.** Desk, beige CRT, keyboard, plant, mug, lamp, glowing screen. *Check: does it look realistic enough, and cozy? We swap any model you dislike.*
5. **Working desktop.** Icons, taskbar, clock, Start menu, windows that drag, stack, minimize and close. *Check: open three windows and shuffle them.*
6. **Placeholder content and shortcuts.** Three project folders, Resume with download, Notepad-style About Me, Contact, Credits. Also a nameplate on the desk, a corner label with your name and resume link, a "Click the computer" hint, and a plain, fast page with the same content. *Check: every icon opens and every link works.*
7. **Phones.** Swipe to orbit, full-screen windows and big icons. *Check: open it on your own phone.*
8. **First launch.** Put it online at a free address, with a loading screen and a link preview image. *Check: send it to one friend.*
9. **Minesweeper.** *Check: win a game, lose a game, and flag a mine on a phone.*
10. **Clickable clutter and sounds.** Lamp toggles, plant wobbles, matcha ice clinks; clicks, chime, hum, mute button. *Check: silent until the first click, and mute is remembered.*
11. **Your real content.** Resume, projects, bio and two or three personal objects for the desk. *Check: read every word as if you were an employer.*

## Main risks
- **Slow loading:** models get compressed, aiming for under 5 MB in total, measured at steps 4 and 8.
- **Mismatched models:** free models vary in style, so step 4 may take a few rounds.

## Later, not now
Boot-up sequence, custom domain, more games, changeable wallpaper, a guestbook.

## What I need from you (nothing blocks steps 1-3)
- By step 4: two or three hobbies or favorite things for the personal objects (stand-ins until then).
- By step 11: your resume, project details and pictures, and the email and social links you want public.
