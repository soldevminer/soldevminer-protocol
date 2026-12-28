# Layout study: solanatestnetminer.tech (structure and motion only)

## Section order
Top notice/contract bar, header (brand, nav, social, account, wallet), then one document with views:
- home: hero (form column + machine figure + 6-figure strip + finished blocks + key), multipliers (3 columns), network (2 columns)
- profile (card, charts, streak, log), NFTs (3 kinds, 6 samples, mint box), market (shop grid), burn (form + art),
  payouts (claim + facts + leaderboard), money flow diagram, analytics (6 blocks), how (4 steps, 2-column list, CLI), footer

## Layout
- Container max 1320px, side padding 44px (18px at <=640)
- Header min-height 88px (58px), gap 2px 28px; nav gap 28px (20px at <=1080)
- Hero grid: minmax(0,420px) minmax(0,1fr), column-gap 64px (40px), padding 22px / 30px
- Two columns gap 44px 72px; three columns gap 40px; steps 4 columns gap 36px 40px; kinds gap 28px 32px; shop 4 columns gap 34px 26px
- Finished blocks 12 columns gap 18px (scroll strip, 88px, at <=1080)
- Part padding-top clamp(76px,9vw,124px) (52px); first part clamp(24px,3.4vw,48px); footer margin clamp(84px,10vw,140px), padding 24px 0 56px
- Breakpoints 1240 (brand text hidden), 1080, 860 (single column), 640 (bottom nav)

## Type (Archivo, system fallback)
- body 400 16/1.5 (15 mobile); h1 750 clamp(52px,5.4vw,76px)/.98 -.035em (min(8.9vw,44px)/1.05 mobile)
- h2 750 40/1.04 (28); first h2 clamp(44px,4.5vw,62px)/1; h3 650 16 (14)
- read 17/1.5 (14.5/1.45); small/dt 14; big figures 700 27/1.25 -.025em; counters 650 19/1.3
- button 600 15/1.2; big button 650 19; input 500 14/1.4; labels 15

## Radii (px)
3, 4, 5, 7, 8, 9 (default), 11, 12, 14, 16

## Controls
input h54 (48) pad 0 15; button min-h48 pad 8 18; big button min-h62 (54) margin-top 12; progress bar h5 r3;
dialog 480px pad 26 r16; mobile bottom nav line-height 54, active inset 3px; chat panel 380x580 r14

## Colours seen on the reference (not reused; this project samples its own art)
#eceaf3 #dcd8ea #fbfafd #6d5ab3 #23202e #5f5b6d #cbc6db #bf341b #1767ad #1b7a41 #847d9b #cbc4e2 #454057 #5ee08a #ff5a43 #5cc4ff

## Motion and hover
- smooth scroll; meter transform .4s linear; lamps fill .25s; bars width .8s cubic-bezier(.2,.8,.2,1)
- "come" keyframe: opacity from 0, .8s ease-out; mint bar .8s ease-out; hold bar .25s linear
- number roll 700ms, cubic ease-out
- links underline 1px -> 2px on hover; nav underline offset 7px; buttons darken on hover
- reduced motion removes smooth scroll and transitions

## Components and behaviour (from the module and worker files)
- Views switch by path; tabs (.range) for the three collectible views and chart periods; pager under the leaderboard
- Line charts: hover dot and tooltip, arrow keys, lowest and highest beneath; column charts: hovered column shaded, open column outlined
- Speed test bars: width .8s cubic-bezier(.2,.8,.2,1), fastest in the accent colour
- Booster popover: absolute under the tiles (in flow on phones), closes on outside press or Escape
- Machine: 8-frame fan, 200ms a frame speeding to 42ms (x0.9 per frame), slowing by x1.12; lamp fill .25s
- Lamps: 30, six columns split 3+3 by five rows; new ones appear staggered; the previous batch stays dimmed
- Only one keyframe on the reference (come). No canvas, no scroll reveal, no parallax. One IntersectionObserver,
  used to decide whether to poll a price, not for animation
- web3.js is a minified third-party library: searched for animation and canvas calls (none), not read line by line

## What this build adds
Spring scroll reveal, parallax hero, gradient mesh, spotlight, scroll progress, status pill, ticker, skeletons,
and the ping, march, drift, bob, blink, ownPulse, shimmer and flash keyframes.

## Deliberate differences
- Tap targets stay at least 44x44 where the reference goes down to 34-42px
- The machine is this project's logo art with an own fan and lamp drawn over it
- Reduced motion stops everything, the fan included
- Not reproduced: chat panel, live mining backend, wallet dialog, sale dialogs, command-line miner,
  money-flow diagram with figures, AI assistant prompt
