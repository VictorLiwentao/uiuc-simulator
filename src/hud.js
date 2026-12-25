// All on-screen UI: title menu, settings, character editor, place banners, minimap, full map, prompts, toasts, journal.
import * as THREE from 'three';
import { MODES as WX_MODES } from './weather.js';
import { escapeHTML } from './multiplayer.js';
import { GameMenu } from './menu.js';
import { isTouch } from './config.js';
import { PRESETS, afterContextLoss, phoneRules } from './quality.js';
import { LOOKS, LOOK_NAMES, saveLook, randomLook, Character } from './people.js';
import { peopleNow, prepareLook, avatarFor, personFor, outfitFor, outfitOf, faceOnly } from './avatars.js';
import { ring } from './data.js';
import { Collision } from './collision.js';
import { bus } from './bus.js';
import { HudLayout } from './hudlayout.js';
import { first } from './firstlight.js';
import { HAND, verbOf, touchWords, byHand } from './input.js';
import { U } from './env.js';
import { freeMouse, takeMouse } from './mouse.js';

const CSS = `
#hud { position: fixed; inset: 0; pointer-events: none; z-index: 20; font-family: var(--font); color: var(--ink); }
#hud .panel { pointer-events: auto; } #hud #toasts .toast { pointer-events: none; }
#banner { position: absolute; top: calc(12vh + var(--sat)); left: 0; right: 0; text-align: center; opacity: 0; transition: opacity 1.2s ease; }
#banner .bt { font-size: clamp(30px, 4.6vw, 56px); letter-spacing: 0.03em; text-shadow: 0 2px 24px rgba(0,0,0,0.55); }
#banner .bs { font-size: 13px; letter-spacing: 0.4em; text-transform: uppercase; opacity: 0.62; margin-top: 6px; text-shadow: 0 1px 10px rgba(0,0,0,0.6); }
#banner .br { width: 220px; margin: 12px auto 0; }
#mini { position: absolute; left: calc(16px + var(--sal)); bottom: calc(16px + var(--sab)); width: 176px; text-align: center; }
#mini canvas { width: 176px; height: 176px; border-radius: 50%; border: 1px solid rgba(201,163,92,0.7); box-shadow: 0 6px 30px rgba(0,0,0,0.4); display: block; }
#mini .loc { margin-top: 8px; font-size: 14px; text-shadow: 0 1px 8px rgba(0,0,0,0.7); }
#mini .peers { font-size: 12px; color: #ffb27a; text-shadow: 0 1px 8px rgba(0,0,0,0.8); }
#c-name { font: inherit; font-size: 15px; color: #f4ead8; background: rgba(244,234,216,0.08); border: 1px solid rgba(201,163,92,0.6); border-radius: 6px; padding: 5px 9px; width: 190px; }
#mini .clock { font-size: 12px; opacity: 0.62; text-shadow: 0 1px 8px rgba(0,0,0,0.7); }
#prompt { position: absolute; left: 50%; bottom: calc(18vh + var(--sab)); transform: translateX(-50%); padding: 10px 18px; font-size: 17px; opacity: 0; transition: opacity 0.25s; white-space: nowrap; }
#prompt.on { opacity: 1; }
#hud #prompt { pointer-events: none; }   /* (E does it; on phones the button with the hand, or a tap on these words, which the touch layer reads: input.js) */
#prompt kbd { font-family: var(--font); border: 1px solid rgba(244,234,216,0.6); border-radius: 3px; padding: 0 7px; margin-right: 8px; }
.modal kbd { font-family: var(--font); font-size: 14px; border: 1px solid rgba(244,234,216,0.5); border-radius: 3px; padding: 1px 8px; }
#toasts { position: absolute; right: calc(16px + var(--sar)); top: calc(52px + var(--sat)); display: flex; flex-direction: column; gap: 8px; align-items: flex-end; pointer-events: none; }   /* (only words: a tap or drag on one reaches the game under it) */
.toast { padding: 10px 16px; font-size: 15px; max-width: 320px; animation: tin 0.4s ease; }
.toast .tt { font-size: 11px; letter-spacing: 0.3em; text-transform: uppercase; opacity: 0.62; margin-bottom: 3px; }
@keyframes tin { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: none; } }
#status { position: absolute; left: 50%; top: calc(84px + var(--sat)); transform: translateX(-50%); font-size: 15px; text-align: center; text-shadow: 0 1px 10px rgba(0,0,0,0.7); }
#status .big { font-size: 34px; letter-spacing: 0.04em; }
#hint { position: absolute; right: calc(16px + var(--sar)); bottom: calc(30px + var(--sab)); max-width: 46vw; font-size: 12px; opacity: 0.62; transition: opacity 1.5s; text-align: right; line-height: 1.6; text-shadow: 0 1px 8px rgba(0,0,0,0.7); }
.modal { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; z-index: 50; pointer-events: auto; background: rgba(8,14,28,0.35); }
.modal .panel { padding: 26px 30px; width: min(520px, 92vw); max-height: 86vh; overflow: auto; }
.modal .panel.wide { width: min(860px, 94vw); }
.spots { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; margin-top: 14px; }
.spot { text-align: left; padding: 10px 12px; border: 1px solid rgba(244,234,216,0.18); border-radius: 4px; background: rgba(244,234,216,0.04); transition: background 0.15s, border-color 0.15s; }
.spot:hover, .spot:focus-visible { background: rgba(201,163,92,0.16); border-color: rgba(201,163,92,0.7); outline: none; }
.spot b { display: block; font-weight: 400; font-size: 17px; color: #f4ead8; }
.spot span { display: block; font-size: 13px; opacity: 0.62; margin-top: 2px; }
.spot.hi { border-color: rgba(255,95,5,0.6); }
#fullmap canvas { cursor: pointer; }
.modal h2 { margin: 0; font-weight: 400; font-size: 28px; letter-spacing: 0.03em; }
.row { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin: 12px 0; font-size: 16px; }
.row .opts { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
.chip { padding: 4px 11px; border: 1px solid rgba(244,234,216,0.3); border-radius: 2px; font-size: 14px; opacity: 0.62; }
.chip.on { opacity: 1; border-color: var(--gold); }
.sw { width: 24px; height: 24px; border-radius: 50%; border: 1px solid rgba(244,234,216,0.35); }
.sw.on { outline: 2px solid var(--gold); outline-offset: 2px; }
.custom .ctabs { margin: 14px 0 6px; }
.custom .cname-note { font: 500 13px/1.3 var(--ui); opacity: 0.66; margin: -4px 0 4px; text-align: right; }
.custom .cpage { min-height: 15em; }
.custom .cpage .row { align-items: flex-start; }
.custom .cpage .row .opts { max-width: 78%; }
body:has(.modal.custom) #banner, body:has(.modal.custom) #toasts, body:has(.modal.custom) #soc-card { visibility: hidden; } /* nothing over you while you dress */
@media (max-width: 700px) and (orientation: portrait) {
  .modal.custom { align-items: flex-end; }
  .modal.custom .panel { margin: 0 auto calc(8px + var(--sab)) !important; max-height: 52vh; padding: 16px 18px; }
  .modal.custom h2, .modal.custom h2 + .rule { display: none; }
  .modal.custom .cpage { min-height: 0; }
  .modal.custom .row { margin: 9px 0; gap: 10px; }
}
.custom .faces { display: grid; grid-template-columns: repeat(6, 1fr); gap: 7px; width: 430px; max-width: 100%; max-height: clamp(150px, calc(100vh - 450px), 345px); overflow-y: auto; padding: 3px; margin: 4px 0; scrollbar-width: thin; }
.custom .face { aspect-ratio: 128 / 150; padding: 0; border-radius: 10px; border: 2px solid rgba(244,234,216,0.16); cursor: pointer;
  background: var(--faces) 0 0 / calc(var(--fcols) * 100%) calc(var(--frows) * 100%) no-repeat; transition: transform .12s, border-color .12s; }
.custom .face:hover { transform: scale(1.05); border-color: rgba(244,234,216,0.5); }
.custom .face.on { border-color: var(--gold); box-shadow: 0 0 0 2px rgba(201,163,92,0.35); }
.custom .who { text-align: center; font-size: 15px; letter-spacing: 0.05em; opacity: 0.85; min-height: 1.3em; margin-top: 4px; }
.custom .sexes { display: flex; gap: 6px; margin: 2px 0 6px; }
.custom .sexes .chip { font-size: 13px; padding: 2px 9px; }
.custom .outfits { display: grid; grid-template-columns: repeat(6, 1fr); gap: 7px; width: 430px; max-width: 100%; max-height: clamp(180px, calc(100vh - 420px), 400px); overflow-y: auto; padding: 3px; margin: 4px 0; scrollbar-width: thin; }
.custom .outfit { aspect-ratio: 100 / 176; padding: 0; border-radius: 10px; border: 2px solid rgba(244,234,216,0.16); cursor: pointer;
  background: var(--outfits, rgba(244,234,216,0.06)) 0 0 / calc(var(--ocols) * 100%) calc(var(--orows) * 100%) no-repeat; transition: transform .12s, border-color .12s; }
.custom .outfit:hover { transform: scale(1.04); border-color: rgba(244,234,216,0.5); }
.custom .outfit.on { border-color: var(--gold); box-shadow: 0 0 0 2px rgba(201,163,92,0.35); }
@media (max-width: 700px) and (orientation: portrait) { .modal.custom .faces { max-height: 21vh; gap: 6px; } .modal.custom .outfits { max-height: 25vh; gap: 6px; grid-template-columns: repeat(7, 1fr); } .modal.custom .ctabs { margin: 8px 0 4px; } .modal.custom .sexes { margin: 0 0 4px; } }
/* whatever the height: the page of pictures takes the room that is left and scrolls in it, so Done is always in sight */
.modal.custom .panel { display: flex; flex-direction: column; } .modal.custom .panel > * { flex: none; } .modal.custom .panel > .close { align-self: flex-start; }
.modal.custom .panel > .cpage { flex: 0 1 auto; min-height: calc(76px + 36px * var(--s)); display: flex; flex-direction: column; overflow-y: auto; } .modal.custom .panel > .cpage[hidden] { display: none; }
.modal.custom .cpage > * { flex: none; } .modal.custom .cpage > :is(.faces, .outfits) { flex: 0 1 auto; min-height: 70px; }
@media (orientation: portrait) and (max-height: 700px) { .modal.custom .panel { max-height: 66vh; padding: 12px 16px; } .modal.custom .panel > .rule { display: none; } }
@media (max-height: 500px) { .modal.custom .panel { width: min(430px, 52vw); max-height: calc(100vh - 16px); padding: 10px 16px; margin-right: calc(8px + var(--sar)) !important; } .modal.custom :is(h2, .rule, .cname-note) { display: none; } .modal.custom .cpage { min-height: 0; } .modal.custom .row { margin: 6px 0; } }   /* (a phone on its side: beside you, not over you) */
input[type=range] { accent-color: #c9a35c; width: 180px; }
.close { margin-top: 14px; font-size: 18px; opacity: 0.8; letter-spacing: 0.06em; }
.close:hover { opacity: 1; }
#flylabel { position: fixed; left: 0; right: 0; bottom: calc(70px + var(--sab)); text-align: center; z-index: 41; font-size: 14px; letter-spacing: 0.35em; text-transform: uppercase; opacity: 0; transition: opacity 0.8s; pointer-events: none; text-shadow: 0 1px 10px rgba(0,0,0,0.6); }
#fullmap { position: fixed; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center; background: rgba(8,14,28,0.55); pointer-events: auto; }
#fullmap canvas { max-width: 94vw; max-height: 86vh; border: 1px solid rgba(201,163,92,0.6); box-shadow: 0 10px 50px rgba(0,0,0,0.5); }
#fullmap .cap { position: absolute; top: calc(14px + var(--sat)); left: 0; right: 0; text-align: center; font-size: 13px; letter-spacing: 0.3em; text-transform: uppercase; opacity: 0.62; }
#journal { position: absolute; right: calc(16px + var(--sar)); top: 50%; transform: translateY(-50%); width: 270px; padding: 16px 18px; font-size: 14px; }
#journal h3 { margin: 0 0 6px; font-weight: 400; font-size: 18px; letter-spacing: 0.04em; }
#journal li { list-style: none; margin: 6px 0; opacity: 0.62; } #journal li.done { opacity: 1; }
#journal li.done::before { content: '✓ '; color: var(--gold); } #journal li:not(.done)::before { content: '○ '; }
#journal ul { padding: 0; margin: 0; }
#chimes { position: absolute; left: 50%; bottom: calc(26vh + var(--sab)); transform: translateX(-50%); padding: 14px 16px; display: flex; gap: 6px; pointer-events: auto; flex-wrap: wrap; justify-content: center; max-width: 94vw; }
#chimes button { width: 38px; height: 58px; border: 1px solid rgba(201,163,92,0.6); border-radius: 2px 2px 12px 12px; font-size: 13px; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 6px; background: linear-gradient(180deg, rgba(201,163,92,0.25), rgba(201,163,92,0.05)); }
#chimes button.hit { background: rgba(201,163,92,0.6); }
#chimes .wide { width: auto; height: 40px; padding: 0 12px; border-radius: 2px; align-items: center; padding-bottom: 0; }
#photo-flash { position: fixed; inset: 0; background: #fff; opacity: 0; pointer-events: none; z-index: 60; transition: opacity 0.6s; }
#touch #stick-zone { position: fixed; left: 0; bottom: 0; width: 45vw; height: 60vh; pointer-events: auto; z-index: 15; }
#touch #look-zone { position: fixed; right: 0; top: 0; width: 55vw; height: 100vh; pointer-events: auto; z-index: 14; }
#touch #stick { position: fixed; width: 140px; height: 140px; border-radius: 50%; border: 1px solid rgba(244,234,216,0.4); background: rgba(13,26,48,0.25); z-index: 16; pointer-events: none; }
#touch #stick-knob { position: absolute; left: 45px; top: 45px; width: 50px; height: 50px; border-radius: 50%; background: rgba(244,234,216,0.5); }
#tbtns { position: fixed; right: calc(14px + var(--sar)); bottom: calc(14px + var(--sab)); display: grid; grid-template-columns: repeat(3, 60px); gap: 10px; z-index: 17; }
#tbtns .tb { width: 60px; height: 60px; border-radius: 50%; background: rgba(13,26,48,0.55); border: 1px solid rgba(201,163,92,0.6); font-size: 13px; pointer-events: auto; }

@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) {
  #mini { top: calc(12px + var(--sat)); bottom: auto; width: 112px; }
  #mini canvas { width: 112px; height: 112px; }
  #mini .loc { font-size: 12px; } #mini .clock { font-size: 11px; }
  /* (where the prompt, the toasts, the banner, the goal and every other message sit on a phone: src/hudlayout.js) */
  #prompt { white-space: normal; text-align: center; }
  .toast { max-width: none; font-size: 14px; }
  #journal { right: 10px; left: 10px; width: auto; top: calc(160px + var(--sat)); transform: none; max-height: 50vh; overflow: auto; }
  #banner .bs { font-size: 11px; letter-spacing: 0.25em; } #banner .br { width: 140px; margin-top: 8px; }
  #hint { display: none; }
  #lockhint { top: 36%; width: 80vw; text-align: center; font-size: 13px; }
}
#lockhint { position: absolute; left: 50%; top: 36%; transform: translateX(-50%); font-size: 14px; letter-spacing: 0.04em; opacity: 0; transition: opacity 0.5s; text-shadow: 0 1px 10px rgba(0,0,0,0.9); pointer-events: none; }
#speedo { position: absolute; left: calc(206px + var(--sal)); bottom: calc(30px + var(--sab)); font-family: var(--ui); text-shadow: 0 1px 8px rgba(0,0,0,0.7); transition: opacity 0.4s; }
#speedo b { font-size: calc(30px * var(--s)); font-weight: 700; font-variant-numeric: tabular-nums; }
#speedo span { font-size: calc(13px * var(--s)); font-weight: 600; opacity: 0.85; margin-left: 5px; letter-spacing: 0.06em; }
#menubtn { position: absolute; right: calc(16px + var(--sar)); top: calc(16px + var(--sat)); pointer-events: auto; font-size: 13px; letter-spacing: 0.2em; text-transform: uppercase; opacity: 0.7; padding: 6px 10px; text-shadow: 0 1px 8px rgba(0,0,0,0.7); }
/* ---------------- UI v2: legible sans for UI text, bigger sizes (x --s, the Text size setting), softer panels */
#hud, .modal { font-family: var(--ui); }
.panel { background: rgba(12,22,40,0.91); border: 1px solid rgba(244,234,216,0.14); border-radius: 12px; box-shadow: 0 12px 40px rgba(0,0,0,0.35); }
#banner .bt { font-family: var(--font); }
#banner .bs { font-size: calc(13px * var(--s)); letter-spacing: 0.3em; font-weight: 600; opacity: 0.88; }
#mini .loc { margin-top: 10px; font-size: calc(16px * var(--s)); font-weight: 600; }
#mini .clock { font-size: calc(13.5px * var(--s)); opacity: 0.88; }
#mini .peers { font-size: calc(13.5px * var(--s)); font-weight: 600; }
#prompt { font-size: calc(18px * var(--s)); font-weight: 500; padding: 9px 20px 9px 10px; border-radius: 999px; }
#prompt kbd { font-family: var(--ui); font-weight: 700; font-size: calc(15px * var(--s)); background: var(--gold); color: #0d1a30; border: 0; border-radius: 999px; padding: 3px 11px; margin-right: 10px; }
.modal kbd { font-family: var(--ui); font-weight: 700; font-size: calc(14px * var(--s)); background: rgba(244,234,216,0.1); border: 1px solid rgba(244,234,216,0.25); border-radius: 8px; padding: 3px 10px; }
#toasts { top: calc(62px + var(--sat)); gap: 10px; }
.toast { font-size: calc(15.5px * var(--s)); line-height: 1.4; max-width: calc(360px * var(--s)); padding: 12px 18px; border-left: 3px solid var(--orange); }
.toast .tt { font-size: calc(12px * var(--s)); letter-spacing: 0.14em; font-weight: 700; color: #ffb27a; opacity: 1; margin-bottom: 4px; }
#status { font-size: calc(16px * var(--s)); font-weight: 500; }
#status .big { font-weight: 700; font-size: calc(38px * var(--s)); font-variant-numeric: tabular-nums; }
#hint { font-size: calc(13.5px * var(--s)); line-height: 1.7; opacity: 0.88; }
.modal { background: rgba(8,14,28,0.5); }
.modal .panel { padding: 28px 32px; width: min(calc(560px * var(--s)), 94vw); }
.modal .panel.wide { width: min(calc(900px * var(--s)), 95vw); }
.modal h2 { font-family: var(--font); font-size: calc(32px * var(--s)); }
.row { font-size: calc(16.5px * var(--s)); margin: 14px 0; }
.dim { opacity: 0.78 !important; }
.chip { font-size: calc(14.5px * var(--s)); font-weight: 500; padding: 6px 14px; border-radius: 999px; border-color: rgba(244,234,216,0.25); background: rgba(244,234,216,0.05); color: rgba(244,234,216,0.85); opacity: 1; transition: background 0.15s, border-color 0.15s; }
.chip:hover { border-color: rgba(201,163,92,0.85); }
.chip.on { background: var(--gold); border-color: var(--gold); color: #0d1a30; font-weight: 700; }
.sw { width: calc(28px * var(--s)); height: calc(28px * var(--s)); }
.spot { border-radius: 10px; padding: 12px 14px; }
.spot b { font-family: var(--font); font-size: calc(19px * var(--s)); }
.spot span { font-size: calc(14px * var(--s)); opacity: 0.8; }
.close { font-family: var(--ui); font-weight: 700; font-size: calc(15px * var(--s)); letter-spacing: 0.08em; text-transform: uppercase; background: var(--gold); color: #0d1a30; border-radius: 999px; padding: 9px 24px; opacity: 1; }
.close:hover { filter: brightness(1.08); }
input[type=range] { width: calc(200px * var(--s)); }
#journal { left: calc(16px + var(--sal)); right: auto; top: calc(70px + var(--sat)); transform: none; width: calc(330px * var(--s)); max-height: calc(100vh - 340px); overflow: auto; padding: 18px 20px; font-size: calc(15px * var(--s)); }
#journal h3 { font-family: var(--font); font-size: calc(22px * var(--s)); }
#journal li { margin: 8px 0; line-height: 1.35; opacity: 0.8; } #journal li.done { opacity: 1; }
#fullmap .cap { font-size: calc(14px * var(--s)); letter-spacing: 0.16em; font-weight: 600; opacity: 0.92; }
#lockhint { font-size: calc(15px * var(--s)); background: rgba(12,22,40,0.62); padding: 8px 18px; border-radius: 999px; }
#menubtn { font-size: calc(14px * var(--s)); font-weight: 700; letter-spacing: 0.14em; opacity: 0.95; background: rgba(12,22,40,0.55); border: 1px solid rgba(244,234,216,0.18); border-radius: 999px; padding: 8px 16px; }
#flylabel { font-family: var(--ui); font-weight: 600; font-size: calc(14px * var(--s)); }
#chimes button { font-family: var(--ui); font-weight: 700; font-size: calc(14px * var(--s)); }
#tbtns .tb { font-family: var(--ui); font-weight: 700; font-size: 14px; width: 64px; height: 64px; background: rgba(12,22,40,0.6); }
#tbtns { grid-template-columns: repeat(3, 64px); }
/* the button with the hand (input.js HAND): what E does on a keyboard, lit while there is something to do */
#tbtns .tb.act { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; padding: 0; font-size: 12px; letter-spacing: .01em; transition: background .2s, color .2s, border-color .2s; }
#tbtns .tb.act svg { width: 25px; height: 25px; }
#tbtns .tb.act.lit { background: var(--gold); border-color: #ffe4b0; color: #0d1a30; box-shadow: 0 0 16px rgba(255,210,138,.6); }
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) {
  #mini { width: 168px; left: calc(4px + var(--sal)); } #mini canvas { margin: 0 auto; }
  #speedo { left: auto; right: calc(14px + var(--sar)); bottom: auto; top: calc(78px + var(--sat)); } #speedo b { font-size: calc(22px * var(--s)); }
  #mini .loc { font-size: calc(13.5px * var(--s)); margin-top: 6px; } #mini .clock, #mini .peers { font-size: calc(12px * var(--s)); }
  #prompt { font-size: calc(16px * var(--s)); }
  .toast { font-size: calc(14.5px * var(--s)); max-width: none; }
  #journal { left: 10px; right: 10px; width: auto; top: calc(222px + var(--sat)); max-height: calc(100vh - 490px); min-height: 160px; }
  #banner .bs { font-size: calc(11px * var(--s)); letter-spacing: 0.2em; }
  .modal .panel { padding: 22px 20px; }
}

/* ---------------- UI v3: game-style HUD (framed square minimap, keycaps, discovery banner, goal splash) */
#hud kbd, .keycap { font-family: var(--ui); font-weight: 700; font-size: 0.82em; display: inline-block; min-width: 1.5em; text-align: center; background: rgba(244,234,216,0.14); border: 1px solid rgba(244,234,216,0.32); border-bottom-width: 2px; border-radius: 6px; padding: 1px 6px; line-height: 1.35; }
#mini { width: 204px; }
#mini .mapbox { position: relative; width: 204px; height: 204px; }
#mini canvas { width: 204px; height: 204px; border-radius: 22px; border: 2px solid rgba(244,234,216,0.55); outline: 1px solid rgba(201,163,92,0.55); outline-offset: 3px; box-shadow: 0 10px 34px rgba(0,0,0,0.45); background: #c9c2a8; }
#mini .loc { text-align: left; margin-top: 12px; font-size: calc(17px * var(--s)); font-weight: 700; letter-spacing: 0.01em; }
#mini .clock { text-align: left; font-size: calc(13.5px * var(--s)); opacity: 0.9; margin-top: 2px; }
#mini .peers { text-align: left; font-size: calc(13.5px * var(--s)); margin-top: 2px; }
#hud #prompt kbd { background: var(--gold); color: #0d1a30; border: 0; border-radius: 999px; padding: 3px 11px; margin-right: 10px; font-size: calc(15px * var(--s)); }
#mini #speedo { position: absolute; right: auto; left: calc(100% + 12px); bottom: 2px; top: auto; background: rgba(12,22,40,0.86); border: 1px solid rgba(244,234,216,0.22); border-radius: 999px; padding: 3px 12px 4px; box-shadow: 0 6px 18px rgba(0,0,0,0.35); }
#mini #speedo b { font-size: calc(20px * var(--s)); }
#mini #speedo span { font-size: calc(11.5px * var(--s)); }
#toasts { left: calc(18px + var(--sal)); right: auto; top: calc(18px + var(--sat)); align-items: flex-start; }
.toast { border-left: 0; border-top: 3px solid var(--orange); animation: tinl 0.45s cubic-bezier(.2,.8,.2,1); }
@keyframes tinl { from { opacity: 0; transform: translateX(-16px); } to { opacity: 1; transform: none; } }
#hint { line-height: 2.1; max-width: calc(50vw - 270px); }   /* wraps before it reaches the travel dock in the middle */
#hint .hk { white-space: nowrap; margin-left: 12px; }
#menubtn { display: flex; align-items: center; gap: 8px; }
#menubtn .ic { font-size: 1.15em; line-height: 1; }
@media (max-width: 340px) { #menubtn { font-size: 0; gap: 0; padding: 8px 14px; } #menubtn .ic { font-size: 17px; } }   /* (its word would push the acorns onto the map) */
#banner { top: calc(15vh + var(--sat)); }
#banner .bk { font-family: var(--ui); font-size: calc(12.5px * var(--s)); font-weight: 700; letter-spacing: 0.42em; text-transform: uppercase; color: #ffb27a; text-shadow: 0 1px 10px rgba(0,0,0,0.7); min-height: 1.2em; margin-bottom: 8px; }
#banner .bt { font-size: clamp(34px, 5vw, 64px); }
#banner .br { width: 300px; height: 1px; margin: 14px auto 0; background: linear-gradient(90deg, transparent, rgba(201,163,92,0.95) 30%, rgba(244,234,216,0.95) 50%, rgba(201,163,92,0.95) 70%, transparent); position: relative; }
#banner .br::after { content: ''; position: absolute; left: 50%; top: -4px; width: 8px; height: 8px; background: var(--gold); transform: translateX(-50%) rotate(45deg); box-shadow: 0 0 10px rgba(201,163,92,0.9); }
#banner.show .bt { animation: bannerIn 1.2s ease both; }
@keyframes bannerIn { from { letter-spacing: 0.18em; opacity: 0; filter: blur(4px); } to { letter-spacing: 0.03em; opacity: 1; filter: none; } }
#celebrate { position: absolute; left: 0; right: 0; top: 40%; text-align: center; pointer-events: none; opacity: 0; }
#celebrate .band { display: inline-block; padding: 18px 70px 20px; background: linear-gradient(90deg, transparent, rgba(8,14,28,0.82) 18%, rgba(8,14,28,0.82) 82%, transparent); }
#celebrate .ck { font-size: calc(15px * var(--s)); font-weight: 800; letter-spacing: 0.5em; text-transform: uppercase; color: var(--gold); text-shadow: 0 0 18px rgba(201,163,92,0.6); }
#celebrate .ct { font-family: var(--font); font-size: clamp(30px, 4.2vw, 54px); margin-top: 6px; text-shadow: 0 2px 20px rgba(0,0,0,0.6); }
#celebrate .ct span { font-family: var(--ui); font-size: 0.4em; opacity: 0.8; letter-spacing: 0.04em; vertical-align: middle; }
#celebrate .cs { font-size: calc(16px * var(--s)); opacity: 0.92; margin-top: 6px; max-width: 640px; margin-left: auto; margin-right: auto; }
#celebrate.on { animation: celeb 4.4s ease both; }
@keyframes celeb { 0% { opacity: 0; transform: scale(1.08); } 8% { opacity: 1; transform: scale(1); } 85% { opacity: 1; } 100% { opacity: 0; } }
#hud #prompt { bottom: calc(max(18vh, 156px) + var(--sab)); }   /* clear of the travel dock */
#goal { position: absolute; right: calc(18px + var(--sar)); top: calc(70px + var(--sat)); max-width: calc(320px * var(--s)); text-align: right; text-shadow: 0 1px 10px rgba(0,0,0,0.75); transition: opacity 0.4s; }
@media (min-width: 701px) and (pointer: fine) { #goal { right: calc(8px + var(--sar)); padding: 8px 14px 10px 46px; border-radius: 14px; background: linear-gradient(90deg, rgba(12,22,40,0), rgba(12,22,40,.5) 34%, rgba(12,22,40,.58)); } body.guide-goal #goal { background: none; } }   /* (to be read against sky and windows) */
#goal .gk { font-size: calc(11.5px * var(--s)); font-weight: 800; letter-spacing: 0.28em; text-transform: uppercase; color: #ffb27a; }
#goal .gt { font-size: calc(17px * var(--s)); font-weight: 600; margin-top: 4px; line-height: 1.3; }
#goal .gt::before { content: '◆ '; color: var(--orange); }
#goal .gd { font-size: calc(13.5px * var(--s)); opacity: 0.88; margin-top: 3px; }
@media (max-width: 700px), (pointer: coarse) and (max-height: 500px) {
  #mini { width: 150px; left: calc(10px + var(--sal)); }
  #mini .mapbox, #mini canvas { width: 118px; height: 118px; } #mini canvas { border-radius: 16px; }
  #mini .loc { font-size: calc(13.5px * var(--s)); margin-top: 8px; }
  #mini #speedo { right: auto; left: calc(118px + 8px); bottom: 0; padding: 2px 9px; } #mini #speedo b { font-size: calc(15px * var(--s)); }
  #banner .bt { font-size: 30px; }
  #goal .gt { font-size: calc(14px * var(--s)); } #goal .gk { font-size: calc(10px * var(--s)); }
  #celebrate .band { padding: 14px 24px; } #celebrate.slim .cs { display: none; }
}
#toasts.tight { gap: 6px; }
#toasts.tight .toast { padding: 8px 14px; font-size: calc(13.5px * var(--s)); line-height: 1.3; }
#toasts.tight .toast .tt { margin-bottom: 2px; letter-spacing: 0.2em; }
#toasts.small .toast { padding: 6px 11px; font-size: 12.5px; line-height: 1.25; } #toasts.small .toast .tt { font-size: 11px; }
#toasts.narrow { left: calc(10px + var(--sal)); right: auto; width: min(calc(186px * var(--s)), calc(100vw - 184px)); align-items: stretch; }
#banner.slim .bk { margin-bottom: 3px; } #banner.slim .bt { font-size: 22px; } #banner.slim .br { margin-top: 8px; width: 220px; } #banner.slim .bs { margin-top: 6px; }
#banner.mini .bk, #banner.mini .br, #banner.mini .bs { display: none; } #banner.mini .bt { font-size: 19px; line-height: 1.15; padding: 0 12vw; text-wrap: balance; }
/* phones: the thing to press is the button with the hand, lit while there is something to do (setPrompt) */
#hud #prompt:has(.hand) { display: flex; align-items: center; width: max-content; text-align: left; line-height: 1.25; } #prompt span { text-wrap: balance; }
#hud #prompt kbd.hand { flex: none; min-width: 0; padding: 3px 9px; line-height: 0; }
#hud #prompt kbd.hand svg { width: calc(20px * var(--s)); height: calc(20px * var(--s)); }
.hand-i { width: 1.25em; height: 1.25em; vertical-align: -0.25em; }
`;

const TURN = 20000, AGAIN = 600000;   // [ms] how long news waits for its turn; how long till a place you know says its name again
export class HUD {
  constructor(game) {
    this.g = game;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    document.documentElement.style.setProperty('--s', localStorage.getItem('uiuc.text') || '1');
    const root = this.root = document.createElement('div'); root.id = 'hud'; root.className = 'hidden';
    root.innerHTML = `
      <div id="banner"><div class="bk"></div><div class="bt"></div><div class="br"></div><div class="bs"></div></div>
      <div id="celebrate"><div class="band"><div class="ck">Goal complete</div><div class="ct"></div><div class="cs"></div></div></div>
      <div id="status"></div>
      <div id="goal"><div class="gk">Current goal</div><div class="gt"></div><div class="gd"></div></div>
      <div id="mini"><div class="mapbox"><canvas width="408" height="408"></canvas><div id="speedo"><b>0</b><span>mph</span></div></div><div class="loc"></div><div class="clock"></div><div class="peers"></div></div>
      <div id="prompt" class="panel"></div>
      <div id="toasts"></div>
      <div id="hint">${isTouch ? '' : [['E', 'Interact'], ['M', 'Map'], ['J', 'Passport'], ['N', 'Online'], ['Enter', 'Chat'], ['Esc', 'Menu']].map(([k, v]) => `<span class="hk">${k.split(' ').map(x => `<kbd>${x}</kbd>`).join('')} ${v}</span>`).join('')}</div>
      <div id="lockhint">Click to look around with the mouse · Esc to free it</div>
      <button id="menubtn"><span class="ic">☰</span>Menu${isTouch ? '' : ' <kbd>Esc</kbd>'}</button>`;
    document.body.appendChild(root);
    this.flyLabel = document.createElement('div'); this.flyLabel.id = 'flylabel'; document.body.appendChild(this.flyLabel);
    this.flash = document.createElement('div'); this.flash.id = 'photo-flash'; document.body.appendChild(this.flash);
    this.$ = (s) => root.querySelector(s);
    this.layout = new HudLayout(this);   // who sits where, and whose turn it is
    this.$('#menubtn').addEventListener('click', () => this.menu.open('map'));
    this.buildPlaces();
    this._map = null; this.painting = this.paintMap(); this.painting.next(); this.g.chores.add(() => this.painting);   // (behind the title; whoever needs the map sooner finishes it: get map)
    this.placeTimer = 0; this.curPlace = null; this.bannerTimer = 0; this.seen = new Set(); this.unsaid = new Set(); this.saidAt = new Map();
    this.promptText = '';
    document.getElementById('btn-play').addEventListener('click', () => this.startPlay());
    document.getElementById('btn-where').addEventListener('click', () => this.menu.open('travel'));
    document.getElementById('btn-continue').addEventListener('click', () => { const l = this.g.spawns.last(); this.startPlay(l); });
    document.getElementById('btn-custom').addEventListener('click', () => this.openCustomize());
    document.getElementById('btn-settings').addEventListener('click', () => this.menu.open('settings'));
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.g.state === 'play' && !this.modalOpen) this.menu.open('map');
    });
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.g.state === 'play' && !this.modalOpen && !isTouch) { /* stays in play; click to re-lock */ }
    });
    if (game.input.touchRoot) game.input.showTouch(false);
    // a soft tick on every button
    document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button')) game.activities && game.activities.audio.tick(); }, true);
  }

  get menu() { return this._menu || (this._menu = new GameMenu(this.g)); }
  // ---------------------------------------------------------------- menus
  // "Champaign now · 6:42 pm · Light snow, 28°F · 12 playing now" under the title
  nowLine() {
    const g = this.g, e = document.getElementById('nowline'); if (!e) return;
    const parts = first.on ? [] : [g.env.real ? `Champaign now · ${g.env.timeLabel()}` : g.env.timeLabel()];   // (a first visit's afternoon isn't anyone's clock)
    const wx = !first.on && g.weather && g.weather.label(); if (wx) parts.push(wx.replace(/^./, c => c.toUpperCase()));
    const st = g.stats && g.stats.data; if (st && st.online) parts.push(`● ${st.online} playing now`); if (st && st.total) parts.push(`${st.total.toLocaleString()} players so far`);
    e.textContent = parts.join(' · '); e.style.visibility = parts.length ? '' : 'hidden';
    if (isTouch) document.documentElement.style.setProperty('--shade', (1 - 0.4 * U.uNight.value).toFixed(2));   // (phones: how dark the title lies over the view)
  }
  showMenu() {
    this.nowLine(); clearInterval(this.nowT); this.nowT = setInterval(() => this.nowLine(), 1000);
    const last = this.g.spawns && this.g.spawns.last(), bc = document.getElementById('btn-continue');
    if (last) { bc.textContent = last.name ? `Continue near ${last.name}` : 'Continue where you left off'; bc.classList.remove('hidden'); }
    document.getElementById('loadwrap').classList.add('hidden');
    document.getElementById('menu').classList.remove('hidden');
    document.getElementById('curtain').classList.add('live');
    // arrow keys move between menu items, Enter picks one
    if (!this.menuKeys) {
      this.menuKeys = true;
      addEventListener('keydown', (e) => {
        if (this.g.state !== 'title' || this.modalOpen || (this._menu && this._menu.isOpen)) return;
        const items = [...document.querySelectorAll('#menu button:not(.hidden)')]; if (!items.length) return;
        const i = items.indexOf(document.activeElement);
        if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { e.preventDefault(); items[(i + (e.code === 'ArrowDown' ? 1 : items.length - 1) + (i < 0 ? 1 : 0)) % items.length].focus(); }
      });
    }
  }
  startPlay(spawn) {
    // (only from the title: a title button that kept focus would otherwise start play again on every Enter or Space)
    if (this.g.state === 'play') return;
    clearInterval(this.nowT);
    // the Enter (or Space) that pressed a title button is not also a key press in the game (Enter would open chat),
    // and the button lets go of focus so later key presses go to the game, not to it
    try { this.g.input.pressed.clear(); } catch { /* no input yet */ }
    const fe = document.activeElement; if (fe && fe !== document.body && fe.blur) fe.blur();
    if (spawn) this.g.sim.tp(spawn.x, spawn.z, spawn.yaw);
    const c = document.getElementById('curtain'); c.classList.add('gone');
    this.flyLabel.style.opacity = 0;
    this.root.classList.remove('hidden'); document.body.classList.add('playing');
    this.g.state = 'play';
    this.g.input.enabled = true;
    bus.emit('play', { first: !this.g.returning && !this.playedOnce }); this.playedOnce = true;
    if (this.g.input.touchRoot) this.g.input.showTouch(true);
    if (!isTouch) { const r = this.g.renderer.domElement.requestPointerLock?.(); if (r && r.catch) r.catch(() => {}); }
    const p = this.g.player, r = this.g.rig;
    r.yaw = p.facing; r.cur = r.targetDist;
    this.g.trees.update(p.pos, true);
    this.placeTimer = 0;
    this.g.mp && this.g.mp.join();
    this.g.music && this.g.music.stinger('start');
    // (a first-timer gets the guided start instead, guide.js, which says hello itself)
    if (!this.welcomed) { this.welcomed = true; setTimeout(() => { if ((this.g.guide && this.g.guide.run) || this.g.returning) return; this.toast('Welcome to campus', isTouch ? 'The squirrels are watching. Menu › Passport has things to do.' : 'The squirrels are watching. Press J for things to do.', undefined, { ambient: true }); }, 1500); }
  }
  setFlyLabel(name, u) {
    this.flyLabel.textContent = name;
    this.flyLabel.style.opacity = u > 0.08 && u < 0.9 ? 0.62 : 0;
  }
  modal(html, onClose) {
    freeMouse();
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="panel">${html}<div class="rule"></div><button class="close">Done</button></div>`;
    document.body.appendChild(m);
    this.modalOpen = true;
    // (once, whichever way it is closed: Esc listened on after Done, and the next Esc in the game closed it again, which put you back on the title)
    const close = () => { if (!m.isConnected) return; removeEventListener('keydown', esc); m.remove(); this.modalOpen = false; onClose && onClose(); };
    m.querySelector('.close').addEventListener('click', close);
    m.addEventListener('pointerdown', (e) => { if (e.target === m) close(); });
    const esc = (e) => { if (e.code === 'Escape') close(); };
    setTimeout(() => { if (m.isConnected) addEventListener('keydown', esc); }, 50);
    return m;
  }
  openPause() { this.menu.open('map'); }
  _oldPause() {
    const prev = this.g.state; this.g.state = 'paused';
    const m = this.modal(`<h2>Paused</h2><div class="rule"></div>
      <div class="row"><button class="chip on" id="p-resume">Resume walking</button></div>
      <div class="row"><button class="chip" id="p-custom">Dress for class</button></div>
      <div class="row"><button class="chip" id="p-settings">Settings</button></div>
      <div class="row"><button class="chip" id="p-keys">Controls</button></div>
      <div class="row"><button class="chip" id="p-spawn">Travel somewhere else</button></div>`, () => { if (this.g.state === 'paused') this.g.state = prev === 'paused' ? 'play' : prev; });
    m.querySelector('#p-resume').onclick = () => m.querySelector('.close').click();
    m.querySelector('#p-custom').onclick = () => { m.querySelector('.close').click(); this.openCustomize(); };
    m.querySelector('#p-settings').onclick = () => { m.querySelector('.close').click(); this.openSettings(); };
    m.querySelector('#p-keys').onclick = () => { m.querySelector('.close').click(); this.openControls(); };
    m.querySelector('#p-spawn').onclick = () => { m.querySelector('.close').click(); this.g.spawns.openPicker('Travel to', (s) => this.g.spawns.travel(s)); };
  }
  openControls() { this.menu.open('controls'); }
  _oldControls() {
    const g = this.g, prevState = g.state; if (g.state === 'play') g.state = 'paused';
    const K = isTouch
      ? [['Left thumb', 'Walk (push past the rim to run)'], ['Drag right side', 'Look around'], ['Pinch', 'Zoom the camera'], ['E', 'Interact'], ['Jump', 'Jump (on the bike: Hop, hold it in a turn to skid)'], ['Bike', 'Get on or off the bike'], ['Throw', 'Throw the frisbee'], ['Wave', 'Wave to other players'], ['Map', 'Campus map (tap a place to travel)']]
      : [['W A S D', 'Walk'], ['Shift', 'Run (faster on the bike)'], ['Mouse', 'Look (click to capture, or drag)'], ['Wheel', 'Zoom the camera'], ['Space', 'Jump · on the bike: hop, or hold it in a turn to skid'], ['E', 'Interact'], ['B', 'Get on or off the bike'], ['F', 'Throw the frisbee'], ['H', 'Wave · on the bike: the bell'], ['T', 'Next goal on the compass'], ['M', 'Campus map (click a place to travel)'], ['J', 'Journal'], ['Esc', 'Menu']];
    this.modal(`<h2>Controls</h2><div class="rule"></div>${K.map(([k, v]) => `<div class="row" style="margin:8px 0"><kbd style="min-width:96px;text-align:center">${k}</kbd><span style="flex:1;text-align:right;opacity:0.85">${v}</span></div>`).join('')}`,
      () => { if (g.state === 'paused') g.state = prevState === 'paused' ? 'play' : prevState; });
  }
  openSettings() { this.menu.open('settings'); }
  _oldSettings() {
    const g = this.g, env = g.env, q = localStorage.getItem('uiuc.quality') || 'auto';
    const prevState = g.state; if (g.state === 'play') g.state = 'paused';
    const chips = (id, opts, cur) => `<div class="opts" id="${id}">${opts.map(([v, l]) => `<button class="chip ${String(v) === String(cur) ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>`;
    const m = this.modal(`<h2>Settings</h2><div class="rule"></div>
      <div class="row"><span>Text size</span>${chips('s-text', [['1', 'Normal'], ['1.15', 'Large'], ['1.3', 'Extra large']], localStorage.getItem('uiuc.text') || '1')}</div>
      <div class="row">Quality ${chips('s-q', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], q)}</div>
      <div class="row">Time of day <input type="range" id="s-time" min="5" max="22" step="0.05" value="${env.hour}"></div>
      ${g.post && g.post.available ? `<div class="row"><span>Bloom and color grading</span>${chips('s-fx', [[1, 'On'], [0, 'Off']], g.post.fx ? 1 : 0)}</div>` : ''}
      <div class="row"><span>Clock</span>${chips('s-clock', [['golden', 'Golden hour'], ['pass', 'Let it pass'], ['real', 'Champaign now']], env.clockMode())}</div>
      <div class="row"><span>Weather</span>${chips('s-wx', WX_MODES, g.weather.mode)}</div>
      <div class="row"><span>Winter wind</span>${chips('s-wind', [[1, 'On'], [0, 'Off']], g.activities.windOn ? 1 : 0)}</div>
      <div class="row"><span>See other players</span>${chips('s-mp', [[1, 'On'], [0, 'Off']], g.mp.enabled ? 1 : 0)}</div>
      <div class="row dim" style="font-size:13px">Players connect directly to each other (peer-to-peer), so other players can see your IP address. Turn this off to walk alone. The "playing now" count uses an anonymous random ID, nothing personal. Visits are counted by country and device with Cloudflare Web Analytics, without cookies.</div>
      <div class="row">Look sensitivity <input type="range" id="s-sens" min="0.3" max="2.5" step="0.05" value="${g.input.sens}"></div>
      <div class="row"><span>Invert look</span>${chips('s-inv', [[0, 'Off'], [1, 'On']], g.input.invert ? 1 : 0)}</div>
      <div class="row">Music <input type="range" id="s-music" min="0" max="1" step="0.05" value="${g.music.volume}"></div>
      <div class="row">Sound effects <input type="range" id="s-vol" min="0" max="1" step="0.05" value="${g.activities.audio.volume}"></div>
      <div class="row"><span>Speed units</span>${chips('s-units', [['mph', 'mph'], ['kmh', 'km/h']], localStorage.getItem('uiuc.units') || 'mph')}</div>
      <div class="row"><span>Camera follows you</span>${chips('s-follow', [[1, 'On'], [0, 'Off']], g.rig.follow ? 1 : 0)}</div>
      <div class="row dim" style="font-size:13px">Map data © OpenStreetMap contributors (ODbL). Live weather by Open-Meteo.com (CC BY 4.0). Unofficial fan project; not affiliated with the University of Illinois.</div>`,
      () => { if (g.state === 'paused') g.state = prevState === 'paused' ? 'play' : prevState; });
    const bindChips = (id, fn) => m.querySelectorAll(`#${id} .chip`).forEach(b => b.onclick = () => { m.querySelectorAll(`#${id} .chip`).forEach(x => x.classList.remove('on')); b.classList.add('on'); fn(b.dataset.v); });
    bindChips('s-text', (v) => { localStorage.setItem('uiuc.text', v); document.documentElement.style.setProperty('--s', v); });
    bindChips('s-q', (v) => { localStorage.setItem('uiuc.quality', v); this.toast('Quality', 'Reload the page to apply.'); });
    const setChip = (id, v) => m.querySelectorAll(`#${id} .chip`).forEach(x => x.classList.toggle('on', x.dataset.v === v));
    bindChips('s-clock', (v) => { env.setClock(v); localStorage.setItem('uiuc.clock', v); m.querySelector('#s-time').value = env.hour; });
    bindChips('s-wx', (v) => {
      g.weather.set(v);
      // live weather looks wrong at a made-up hour: show Champaign's real time with it
      if (v === 'live' && !env.real) { env.setClock('real'); localStorage.setItem('uiuc.clock', 'real'); setChip('s-clock', 'real'); m.querySelector('#s-time').value = env.hour; }
    });
    bindChips('s-wind', (v) => { g.activities.windOn = v === '1'; });
    bindChips('s-mp', (v) => g.mp.setEnabled(v === '1'));
    bindChips('s-inv', (v) => { g.input.invert = v === '1'; localStorage.setItem('uiuc.invert', v); });
    m.querySelector('#s-time').oninput = (e) => {
      if (env.real) { env.setClock('pass'); localStorage.setItem('uiuc.clock', 'pass'); setChip('s-clock', 'pass'); }
      env.setHour(+e.target.value);
    };
    m.querySelector('#s-sens').oninput = (e) => { g.input.sens = +e.target.value; localStorage.setItem('uiuc.sens', e.target.value); };
    m.querySelector('#s-vol').oninput = (e) => { g.activities.audio.setVolume(+e.target.value); };
    m.querySelector('#s-music').oninput = (e) => { g.music.setVolume(+e.target.value); };
    if (g.post && g.post.available) bindChips('s-fx', (v) => g.post.setEnabled(v === '1'));
    bindChips('s-units', (v) => localStorage.setItem('uiuc.units', v));
    bindChips('s-follow', (v) => { g.rig.follow = v === '1'; localStorage.setItem('uiuc.follow', v); });
  }
  openCustomize() {
    const g = this.g, ch = g.player.char, L = { ...ch.look };
    const prevState = g.state; g.state = 'custom';
    const curtain = document.getElementById('curtain'); const wasTitle = !curtain.classList.contains('gone');
    if (wasTitle) curtain.style.opacity = 0;
    this.custT = 0;
    const ix = peopleNow();
    if (ix && !Character.stylised) return this.customPeople(ix, ch, L, prevState, curtain, wasTitle);
    const sw = (key) => `<div class="opts" data-key="${key}">${LOOKS[key].map((c, i) => `<button class="sw ${L[key] === i ? 'on' : ''}" style="background:${c}" data-i="${i}" aria-label="${key} ${i + 1}"></button>`).join('')}</div>`;
    const ch2 = (key) => `<div class="opts" data-key="${key}">${LOOK_NAMES[key].map((n, i) => `<button class="chip ${L[key] === i ? 'on' : ''}" data-i="${i}">${n}</button>`).join('')}</div>`;
    // three short pages instead of one long list, so it fits beside the character (and on a phone)
    const m = this.modal(`<h2>Dress for class</h2><div class="rule"></div>
      <div class="row">Name <input id="c-name" maxlength="18" autocomplete="off" spellcheck="false" value="${escapeHTML(g.mp.name)}"></div>
      <div class="cname-note">Other players see it, and so do the weekly race boards (Hall Cup tab)</div>
      <div class="row ctabs"><div class="opts tabs"><button class="chip on" data-p="look">Look</button><button class="chip" data-p="clothes">Clothes</button><button class="chip" data-p="extras">Extras</button></div><button class="chip" id="c-shuffle" title="A random outfit">Shuffle</button></div>
      <div class="cpage" data-p="look">
        <div class="row">Skin ${sw('skin')}</div>
        <div class="row">Body ${ch2('body')}</div>
        <div class="row">Face ${ch2('face')}</div>
        <div class="row">Hair ${sw('hair')}</div>
        <div class="row">Hair style ${ch2('hairStyle')}</div>
      </div>
      <div class="cpage" data-p="clothes" hidden>
        <div class="row">Top ${ch2('style')}</div>
        <div class="row">Color ${sw('top')}</div>
        <div class="row">Bottoms ${ch2('lower')}</div>
        <div class="row">Color ${sw('bottom')}</div>
        <div class="row">Shoes ${sw('shoes')}</div>
      </div>
      <div class="cpage" data-p="extras" hidden>
        <div class="row">Wear ${ch2('extra')}</div>
        <div class="row">Bag ${ch2('bag')}</div>
      </div>`,
      () => { g.state = prevState === 'custom' ? 'title' : prevState; if (wasTitle) curtain.style.opacity = ''; saveLook(ch.look); g.mp.setName(m.querySelector('#c-name').value); g.mp.profileChanged(); });
    m.classList.add('custom'); m.style.justifyContent = 'flex-end'; m.style.background = 'transparent'; m.querySelector('.panel').style.marginRight = '4vw';
    const mark = () => m.querySelectorAll('.cpage .opts').forEach(o => o.querySelectorAll('button').forEach(b => b.classList.toggle('on', L[o.dataset.key] === +b.dataset.i)));
    const apply = () => { ch.setLook({ ...L }); Object.assign(L, ch.look); mark(); };
    m.querySelectorAll('.cpage .opts').forEach(o => o.querySelectorAll('button').forEach(b => b.onclick = () => { L[o.dataset.key] = +b.dataset.i; apply(); }));
    m.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
      m.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
      m.querySelectorAll('.cpage').forEach(pg => { pg.hidden = pg.dataset.p !== b.dataset.p; });
    });
    m.querySelector('#c-shuffle').onclick = () => { Object.assign(L, randomLook()); apply(); };
  }
  // The person picker: a face (everyone in the game, portraits rendered in the game itself, filtered to women or men)
  // and clothes (any outfit of the face's sex: someone else's, worn with this face), or either at random. A new look
  // appears once its textures are in, so no one shows half-dressed.
  customPeople(ix, ch, L, prevState, curtain, wasTitle) {
    // (the merch people, whose faces are other people's, are only clothes)
    const who = ix.avatars.filter(a => !a.face), g = this.g, base = window.__PEOPLE || './data/people/', cols = 9, rows = Math.ceil(who.length / cols);
    const outs = ix.avatars.filter(a => !a.outfit), ocols = 8, orows = Math.ceil(outs.length / ocols);   // as tools/people/faces.py
    const tile = (cls, c, r) => (a, i) => `<button class="${cls}" data-id="${a.id}" data-sex="${a.sex}" aria-label="${escapeHTML(a.name)}" title="${escapeHTML(a.name)}" style="background-position:${(i % c) / (c - 1) * 100}% ${Math.floor(i / c) / Math.max(1, r - 1) * 100}%"></button>`;
    const m = this.modal(`<h2>Who are you today?</h2><div class="rule"></div>
      <div class="row">Name <input id="c-name" maxlength="18" autocomplete="off" spellcheck="false" value="${escapeHTML(g.mp.name)}"></div>
      <div class="cname-note">Other players see it, and so do the weekly race boards (Hall Cup tab)</div>
      <div class="row ctabs"><div class="opts tabs"><button class="chip on" data-p="face">Face</button><button class="chip" data-p="clothes">Clothes</button></div><button class="chip" id="c-shuffle">Shuffle</button></div>
      <div class="cpage" data-p="face">
        <div class="sexes"><button class="chip on" data-f="">All</button><button class="chip" data-f="f">Women</button><button class="chip" data-f="m">Men</button></div>
        <div class="faces" style="--faces:url('${base}faces.webp');--fcols:${cols};--frows:${rows}">${who.map(tile('face', cols, rows)).join('')}</div>
      </div>
      <div class="cpage" data-p="clothes" hidden>
        <div class="outfits" style="--ocols:${ocols};--orows:${orows}">${outs.map(tile('outfit', ocols, orows)).join('')}</div>
      </div>
      <div class="who" id="c-who"></div>`,
      () => { g.state = prevState === 'custom' ? 'title' : prevState; if (wasTitle) curtain.style.opacity = ''; saveLook(ch.look); g.mp.setName(m.querySelector('#c-name').value); g.mp.profileChanged(); });
    m.classList.add('custom'); m.style.justifyContent = 'flex-end'; m.style.background = 'transparent'; m.querySelector('.panel').style.marginRight = '4vw';
    const faces = [...m.querySelectorAll('.face')], outfits = [...m.querySelectorAll('.outfit')], shuffle = m.querySelector('#c-shuffle');
    const worn = () => { const b = outfits.find(x => x.classList.contains('on')); return b && b.dataset.id; };
    const sexOf = (id) => ix.byId.get(id).sex;
    // the face, and (L.ot) whose clothes it wears, if not its own (in merch, the face is the merch person's face's)
    let face = ch.avatar || avatarFor(L, ix), page = 'face', seq = 0;
    if (!ix.byId.has(face)) face = avatarFor({}, ix);
    const fm = ix.byId.get(face).face; if (fm) { L.ot = face; face = fm; }
    const mark = () => {
      const w = personFor({ ...L, av: face }, ix), wearing = w.body || outfitOf(w.id, ix);
      faces.forEach(b => b.classList.toggle('on', b.dataset.id === face));
      // (a face under its own hood, avatars.js hooded, has only its own clothes)
      outfits.forEach(b => { b.classList.toggle('on', b.dataset.id === wearing); b.hidden = b.dataset.sex !== sexOf(face) || (faceOnly(face) && b.dataset.id !== wearing); });
      const a = ix.byId.get(w.body || w.id); m.querySelector('#c-who').textContent = a ? a.name + (faceOnly(face) ? ' \u2014 hood up, so no other clothes' : '') : '';
    };
    const show = () => {
      const k = ++seq, look = { ...L, av: face, body: sexOf(face) === 'f' ? 0 : 1 };
      mark();
      prepareLook(look, true).then(() => {
        if (k !== seq) return;
        Object.assign(L, look); if (L.ot && !outfitFor(L, face, ix)) delete L.ot;   // (clothes that face can't wear: its own)
        ch.setLook({ ...L }); mark();
      }, (e) => {
        console.warn('look ' + face + (look.ot ? ' in ' + look.ot : ''), e);
        if (k === seq && look.ot) { delete L.ot; show(); }   // (that face and outfit won't go together: its own clothes)
      });
    };
    const pickFace = (id) => { face = id; if (L.ot && ix.byId.has(L.ot) && sexOf(L.ot) !== sexOf(id)) delete L.ot; show(); };
    const pickOutfit = (id) => { L.ot = id; show(); };
    faces.forEach(b => b.onclick = () => pickFace(b.dataset.id));
    outfits.forEach(b => b.onclick = () => pickOutfit(b.dataset.id));
    const shown = (list, cur) => { const b = list.find(x => x.dataset.id === cur); if (b) b.scrollIntoView({ block: 'nearest' }); };
    const tab = (p) => {
      page = p;
      m.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x.dataset.p === p));
      m.querySelectorAll('.cpage').forEach(pg => { pg.hidden = pg.dataset.p !== p; });
      shuffle.title = p === 'face' ? 'Someone at random' : 'Clothes at random';
      const box = m.querySelector('.outfits');
      if (p === 'clothes' && !box.style.getPropertyValue('--outfits')) box.style.setProperty('--outfits', `url('${base}outfits.webp')`);   // only when first looked at
      if (p === 'face') shown(faces, face); else shown(outfits, worn());
    };
    m.querySelectorAll('.tabs button').forEach(b => b.onclick = () => tab(b.dataset.p));
    m.querySelectorAll('.sexes button').forEach(b => b.onclick = () => {
      m.querySelectorAll('.sexes button').forEach(x => x.classList.toggle('on', x === b));
      faces.forEach(x => { x.hidden = !!b.dataset.f && x.dataset.sex !== b.dataset.f; });
    });
    shuffle.onclick = () => {
      const on = page === 'face' ? face : worn();
      const pool = (page === 'face' ? faces : outfits).filter(x => !x.hidden && x.dataset.id !== on); if (!pool.length) return;
      const b = pool[Math.floor(Math.random() * pool.length)];
      if (page === 'face') pickFace(b.dataset.id); else pickOutfit(b.dataset.id);
      b.scrollIntoView({ block: 'nearest' });
    };
    mark(); tab('face');
  }
  customCamera(dt) {
    const p = this.g.player, cam = this.g.camera; this.custT += dt;
    const f = p.facing, tall = innerWidth < 700 && innerHeight > innerWidth; // phone held upright: the panel is below, you above it
    const d = tall ? 3.3 : 2.6, side = tall ? 0 : 0.9, aim = tall ? 0 : 0.75;
    cam.position.set(p.pos.x + Math.sin(f) * d - Math.cos(f) * side, tall ? 1.2 : 1.45, p.pos.z - Math.cos(f) * d - Math.sin(f) * side);
    cam.lookAt(p.pos.x - Math.cos(f) * aim, tall ? 0.45 : 1.05, p.pos.z - Math.sin(f) * aim);
    p.char.pose(0, 0, this.custT);
    p.obj.position.copy(p.pos); p.obj.rotation.y = Math.PI - f;
  }
  // the game was updated while this page was open (net.js onStale): said once, when nothing is going on
  updated() {
    const g = this.g, F = g.fun, t = setInterval(() => {
      if (g.state !== 'play' || this.modalOpen || !F || F.busy() || F.splashing()) return; clearInterval(t);
      const m = this.modal('<h2>The campus was updated</h2><p class="dim">A new version came out while you were playing, and parts of this one are gone. What you have found and won is saved. Reload to step into the new one.</p>', () => location.reload());
      m.querySelector('.close').textContent = 'Reload';
    }, 500);
  }
  contextLost() {
    bus.emit('error', { kind: 'context-lost' });
    // the next start is lighter: Low on a phone, one step down on a computer (quality.js afterContextLoss)
    const next = afterContextLoss(this.g.quality.key), name = PRESETS[next].name;
    const why = phoneRules() ? 'this happens on busy phones' : 'a graphics driver can reset, or run short of room';
    const m = this.modal(`<h2>The graphics card took a break</h2><p class="dim">Your browser lost the 3D context (${why}). Reload to continue, on ${name} quality. Settings can change that.</p>`, () => { localStorage.setItem('uiuc.quality', next); location.reload(); });
    m.querySelector('.close').textContent = 'Reload';
  }

  // ---------------------------------------------------------------- places and banners
  buildPlaces() {
    const W = this.g.world;
    this.places = W.places.map(p => ({ name: p.n, rank: p.rank, x: p.c[0] / 10, z: p.c[1] / 10, poly: p.poly ? ring(p.poly) : null, r: p.r ? p.r / 10 : 0 }));
    for (const p of this.places) {
      if (p.poly) { let A = 0; for (let i = 0; i < p.poly.length; i++) { const a = p.poly[i], b = p.poly[(i + 1) % p.poly.length]; A += a[0] * b[1] - b[0] * a[1]; } p.area = Math.abs(A / 2); p.reach = 0; }
      else p.area = Math.PI * p.r * p.r;
    }
    // named buildings as minor places (for the location line)
    this.named = this.g.buildings.records.filter(r => r.name);
    this.pgrid = new Map(); const C = 40;
    const add = (k, v) => { let a = this.pgrid.get(k); if (!a) this.pgrid.set(k, a = []); a.push(v); };
    this.places.forEach((p, i) => {
      let x0, x1, z0, z1;
      if (p.poly) { x0 = Math.min(...p.poly.map(q => q[0])) - 12; x1 = Math.max(...p.poly.map(q => q[0])) + 12; z0 = Math.min(...p.poly.map(q => q[1])) - 12; z1 = Math.max(...p.poly.map(q => q[1])) + 12; }
      else { x0 = p.x - p.r; x1 = p.x + p.r; z0 = p.z - p.r; z1 = p.z + p.r; }
      for (let gx = Math.floor(x0 / C); gx <= Math.floor(x1 / C); gx++) for (let gz = Math.floor(z0 / C); gz <= Math.floor(z1 / C); gz++) add(gx + ',' + gz, i);
    });
    this.C = C;
  }
  placeAt(x, z) {
    const a = this.pgrid.get(Math.floor(x / this.C) + ',' + Math.floor(z / this.C));
    let best = null;
    if (a) for (const i of a) {
      const p = this.places[i];
      let inside;
      if (p.poly) {
        inside = Collision.pip(x, z, p.poly);
        if (!inside && p.area < 30000) { // near a building counts (within 10 m of its walls)
          let d = 1e9; for (let k = 0, j = p.poly.length - 1; k < p.poly.length; j = k++) { const [ax, az] = p.poly[j], [bx, bz] = p.poly[k]; const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t)); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
          inside = d < 10;
        }
      } else inside = Math.hypot(x - p.x, z - p.z) < p.r;
      if (inside && (!best || p.area < best.area)) best = p;
    }
    return best;
  }
  // One thing at a time. saying(): what is being said right now ('' for nothing). News that can wait (the name of a place, a tip
  // about a key, a stamp, the day's challenge) asks for its turn(), and gets it when nothing else is up and you are not in the
  // middle of a combo; since: when it first asked: after TURN a combo no longer holds it up
  saying(but) {
    const g = this.g, S = g.social; return but !== 'toast' && this.$('#toasts').children.length ? 'toast' : but !== 'place' && this.bannerTimer > 0 ? 'place' : but !== 'tip' && g.travel && g.travel.tip ? 'tip' : but !== 'card' && S && S.cardCur ? 'card' : '';
  }
  turn(kind, since = performance.now()) { return !this.saying(kind) && (performance.now() - since > TURN || !(this.g.toys && this.g.toys.mid)); }
  // place names, one after the other. They wait out races and songs (holdNews: fun/index.js) and their turn. A name is said where the
  // place is, or not at all (a discovery then waits till you come by again: unsaid)
  showBanner(title, sub, kicker = '') {
    const Q = this.banners || (this.banners = []); if (this.g.guide && this.g.guide.quiet) Q.length = 0;   // (June has the word: only the last place is worth saying afterwards)
    if (!kicker) for (let i = Q.length - 1; i >= 0; i--) if (!Q[i][2]) Q.splice(i, 1);
    const P = this.g.player.pos; Q.push([title, sub, kicker, this.curPlace && this.curPlace.name === title ? this.curPlace : null, P.x, P.z, performance.now()]); if (Q.length > 4) this.unsay(Q.splice(Math.max(0, Q.findIndex(b => !b[2])), 1)[0]);
    this.nextBanner();
  }
  nextBanner() {
    const Q = this.banners; if (!Q || !Q.length || this.bannerTimer > 0 || this.bannerGap > 0 || this.layout.covered() || (this.holdNews && this.holdNews())) return;
    const now = Q[0], [title, sub, kicker, place, ax, az, since] = now, P = this.g.player.pos;
    if (place && Math.hypot(P.x - ax, P.z - az) > (kicker ? 45 : 12) && this.placeAt(P.x, P.z) !== place) { this.unsay(Q.shift()); return; }
    if (place && !this.turn('place', since)) return;
    Q.shift(); this.bannerNow = now;
    const b = this.$('#banner'); b.querySelector('.bt').textContent = title; b.querySelector('.bs').textContent = sub || ''; b.querySelector('.bk').textContent = kicker;
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    b.style.opacity = 1; this.bannerTimer = 4.2;
  }
  noBanner() { this.$('#banner').style.opacity = 0; this.$('#banner').classList.remove('show'); this.bannerTimer = 0; this.bannerGap = 1.3; }   // (something else to look at)
  unsay(b) { if (b[2] && b[3]) this.unsaid.add(b[3].name); }
  // (a result card or a menu that opens over a name takes it away; it is said again, whole, once that is gone)
  bannerClock(dt) {
    const b = this.$('#banner'); if (this.bannerTimer > 0 && this.layout.covered()) { b.style.opacity = 0; b.classList.remove('show'); if (this.bannerTimer > 1.4 && this.bannerNow) this.banners.unshift(this.bannerNow); this.bannerTimer = 0; return; }
    if (this.bannerTimer > 0) { if ((this.bannerTimer = this.layout.tick(b, this.bannerTimer, dt)) <= 0) { b.style.opacity = 0; b.classList.remove('show'); this.bannerGap = 1.3; } }
    else if (this.bannerGap > 0) this.bannerGap -= dt;
    else this.nextBanner();
  }
  // a GTA-style "goal complete" splash in the middle of the screen
  celebrate(title, text) {
    const c = this.$('#celebrate'); c.querySelector('.ct').innerHTML = title; c.querySelector('.cs').textContent = text || '';
    c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
  }
  // opt.ambient: news, not the reply to something the player just did (someone arriving, a welcome, a goal or token
  // found in passing): it waits out races and Chime Hero songs (fun/index.js)
  toast(title, text, ms = 4800, opt) {   // (opt.ambient is read by that wrapper; opt.here: only worth saying while this is true, a place you may have left before its turn came)
    if (this._celebrate) { this._celebrate = false; this.celebrate(title, text); return; }
    const t = document.createElement('div'); t.className = 'toast panel';
    t.innerHTML = `<div class="tt">${touchWords(title)}</div><div>${touchWords(text)}</div>`;
    t._here = opt && opt.here; t._left = ms / 1000;   // (it runs while it can be seen: hudlayout.js clock())
    this.$('#toasts').appendChild(t);
  }
  setPrompt(text) {
    const hand = byHand(); if (text === this.promptText && hand === this.promptHand) return;
    this.promptText = text; this.promptHand = hand;
    const p = this.$('#prompt');
    if (text) { p.innerHTML = `${hand ? `<kbd class="hand">${HAND}</kbd><span>${touchWords(text)}</span>` : `<kbd>E</kbd>${text}`}`; p.classList.add('on'); } else p.classList.remove('on');
    if (isTouch) this.g.input.setAction(text ? verbOf(text) : '');
  }
  setStatus(html) { if (html !== this._status) { this._status = html; this.$('#status').innerHTML = html || ''; } }

  // ---------------------------------------------------------------- minimap
  // The map is drawn once, at load, into a 2048 px canvas (the big map's and the start picker's too: menu.js, title.js).
  // Browsers record canvas drawing and raster it when it is first used, and the HUD is hidden until you play: its ~28k
  // paths were rastered on the first frame of play (a 15-25 ms hitch on a GPU canvas). So it is rastered while the game
  // loads, into an ImageBitmap (finished pixels, which drawing never rasters again) that takes the canvas's place in
  // map.cv, and the canvas is let go (the same 16 MB, not twice). The bitmap is drawn once into the minimap then too,
  // and read back, so its upload and the minimap canvas's own setup are done before play as well.
  get map() { const P = this.painting; if (P) { this.painting = null; for (const _ of P); } return this._map; }
  *paintMap() {
    const W = this.g.world; const [x0, z0, x1, z1] = W.bounds.map(v => v / 10);
    const S = 2048; const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d'); const sx = S / (x1 - x0), sz = S / (z1 - z0);
    const M = this._map = { cv, x0, z0, sx, sz, S };
    this.mctx = this.$('#mini canvas').getContext('2d'); this.miniAt = null; this.miniKept = false;
    yield; let n = 0;
    g.fillStyle = '#c9c2a8'; g.fillRect(0, 0, S, S);
    const poly = (flat) => { g.beginPath(); for (let i = 0; i < flat.length; i += 2) { const X = (flat[i] / 10 - x0) * sx, Y = (flat[i + 1] / 10 - z0) * sz; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.closePath(); };
    const AC = { grass: '#a9ba84', wood: '#8ea474', pitch: '#9cbf7a', stadium: '#9cbf7a', farm: '#d7c48f', water: '#7fa3ad', parking: '#b8b3a6', plaza: '#ddd5c2', court: '#8fb09a', track: '#c08a70', urban: '#c6bea9', sand: '#dccfa8', playground: '#d0c09a', rail: '#b0a79a' };
    for (const [cls, f] of W.areas) { g.fillStyle = AC[cls] || '#c9c2a8'; poly(f); g.fill(); if (!(++n & 255)) yield; }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [cls, w, f] of W.roads) {
      g.strokeStyle = cls <= 2 ? '#f6f1e4' : '#efe6d2'; g.lineWidth = Math.max(cls <= 2 ? 2 : 1, (w / 10) * sx * (cls <= 2 ? 1 : 0.8));
      g.beginPath(); for (let i = 0; i < f.length; i += 2) { const X = (f[i] / 10 - x0) * sx, Y = (f[i + 1] / 10 - z0) * sz; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke();
      if (!(++n & 255)) yield;
    }
    g.fillStyle = '#7f5f4f';
    for (const b of W.b) { poly(b[0]); g.fill(); if (!(++n & 255)) yield; }
    g.fillStyle = '#13294b';
    const imp = new Set(this.places.filter(p => p.rank <= 30).map(p => p.name));
    for (const b of W.b) { const n = b[6] >= 0 ? W.names[b[6]] : null; if (n && [...imp].some(q => n.includes(q) || q.includes(n))) { poly(b[0]); g.fill(); } }
    this.painting = null;
    if (typeof createImageBitmap === 'function') createImageBitmap(cv).then((bm) => {
      if (M.cv !== cv || this._map !== M) { bm.close(); return; }
      M.cv = bm; cv.width = cv.height = 1; this.miniAt = null;
      const c = this.mctx; c.drawImage(bm, 0, 0, 8, 8, 0, 0, 2, 2); c.getImageData(0, 0, 1, 1); c.clearRect(0, 0, 2, 2);
    }, () => { /* (no bitmap: the canvas stays, rastered when first drawn) */ });
  }
  // The minimap's canvas, or null on a frame that keeps the last one (fun/index.js draws its icons over this right after
  // drawMinimap, so they are kept with it)
  get miniCtx() { return this.miniKept ? null : this.mctx; }
  drawMinimap() {
    const g = this.g, c = this.mctx, p = g.player.pos, M = this.map;
    const H = 204, scale = 2.4; // canvas half-size; canvas px per map px
    this.miniKept = false;
    if (this.miniOverride && this.miniOverride(c, H)) { this.miniAt = null; return; }   // something else draws it (the steam tunnels' own map)
    // A frame that would look the same keeps the last one: the map has moved under a third of a pixel (at the frame's
    // edge, for a turn; at the arrow's tip, for the arrow), no other player is on it, and it is under a quarter of a
    // second old (quest icons come and go). Walking, it is drawn every few frames; standing still, four times a second.
    const yaw = g.rig.yaw, f = g.player.facing, A = this.miniAt, mp = g.mp;
    if (A && A.cv === M.cv && g.t - A.t < 0.25 && !(mp && mp.peers.size) && Math.abs(p.x - A.x) * M.sx * scale < 0.33 && Math.abs(p.z - A.z) * M.sz * scale < 0.33
      && Math.abs(yaw - A.yaw) * H < 0.33 && Math.abs(f - A.f) * 16 < 0.33) { this.miniKept = true; return; }
    this.miniAt = { x: p.x, z: p.z, yaw, f, t: g.t, cv: M.cv };
    c.save(); c.clearRect(0, 0, 2 * H, 2 * H);
    c.beginPath(); c.roundRect(0, 0, 2 * H, 2 * H, 40); c.clip();
    c.translate(H, H); c.rotate(-yaw); c.scale(scale, scale);
    c.drawImage(M.cv, -(p.x - M.x0) * M.sx, -(p.z - M.z0) * M.sz);
    if (mp && mp.peers.size) {
      c.fillStyle = '#13294b'; c.strokeStyle = '#ffb27a'; c.lineWidth = 2.5 / scale;
      for (const r of mp.peers.values()) if (r.obj.visible) { c.beginPath(); c.arc((r.pos.x - p.x) * M.sx, (r.pos.z - p.z) * M.sz, 7 / scale, 0, 6.3); c.fill(); c.stroke(); }
    }
    c.restore();
    // player arrow (camera-up)
    c.save(); c.translate(H, H); c.rotate(f - yaw);
    c.fillStyle = '#ff5f05'; c.strokeStyle = '#f4ead8'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, -16); c.lineTo(11, 12); c.lineTo(0, 6); c.lineTo(-11, 12); c.closePath(); c.fill(); c.stroke();
    c.restore();
    // north tick
    // north marker on the frame's edge
    { const a = -yaw, r = H - 26, x = H + Math.sin(a) * r * 1.0, y = H - Math.cos(a) * r * 1.0;
      const k = Math.min(1, (H - 22) / Math.max(Math.abs(x - H), Math.abs(y - H))); const nx = H + (x - H) * k, ny = H + (y - H) * k;
      c.fillStyle = '#13294b'; c.beginPath(); c.arc(nx, ny, 17, 0, 6.3); c.fill(); c.fillStyle = '#f4ead8'; c.font = '700 20px -apple-system, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', nx, ny + 1); c.textBaseline = 'alphabetic'; }
  }
  toggleMap() { this.menu.open('map'); }
  _oldMap() {
    if (this.full) { this.full.remove(); this.full = null; return; }
    const M = this.map; const f = document.createElement('div'); f.id = 'fullmap';
    const cv = document.createElement('canvas'); cv.width = cv.height = 1400;
    const g = cv.getContext('2d'); const k = 1400 / M.S;
    g.drawImage(M.cv, 0, 0, 1400, 1400);
    g.font = '15px Georgia'; g.textAlign = 'center';
    for (const p of this.places) {
      if (p.rank > 45) continue;
      const X = (p.x - M.x0) * M.sx * k, Y = (p.z - M.z0) * M.sz * k;
      g.fillStyle = 'rgba(19,41,75,0.9)'; g.beginPath(); g.arc(X, Y, 3, 0, 6.3); g.fill();
      g.fillStyle = '#13294b'; g.strokeStyle = 'rgba(246,241,228,0.9)'; g.lineWidth = 4;
      g.strokeText(p.name, X, Y - 7); g.fillText(p.name, X, Y - 7);
    }
    if (this.g.mp) for (const r of this.g.mp.peers.values()) if (r.obj.visible) {
      const X = (r.pos.x - M.x0) * M.sx * k, Y = (r.pos.z - M.z0) * M.sz * k;
      g.fillStyle = '#13294b'; g.beginPath(); g.arc(X, Y, 6, 0, 6.3); g.fill(); g.strokeStyle = '#ffb27a'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#13294b'; g.strokeStyle = 'rgba(246,241,228,0.9)'; g.lineWidth = 4; g.font = 'italic 14px Georgia'; g.textAlign = 'center';
      g.strokeText(r.name, X, Y + 20); g.fillText(r.name, X, Y + 20);
    }
    const P = this.g.player.pos; const X = (P.x - M.x0) * M.sx * k, Y = (P.z - M.z0) * M.sz * k;
    g.fillStyle = '#ff5f05'; g.beginPath(); g.arc(X, Y, 8, 0, 6.3); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#13294b'; g.font = '13px Georgia'; g.textAlign = 'right'; g.fillText('© OpenStreetMap contributors', 1390, 1390);
    f.innerHTML = `<div class="cap">Urbana-Champaign · click a place to travel there · M to close</div>`; f.appendChild(cv);
    f.addEventListener('pointerdown', (e) => {
      if (e.target === cv) {
        const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * 1400, my = (e.clientY - r.top) / r.height * 1400;
        let best = null, bd = 28;
        for (const p of this.places) { if (p.rank > 45) continue; const X = (p.x - M.x0) * M.sx * k, Y = (p.z - M.z0) * M.sz * k; const d = Math.hypot(X - mx, Y - my); if (d < bd) { bd = d; best = p; } }
        if (best) { this.toggleMap(); this.g.spawns.travel(this.g.spawns.find(best.name)); return; }
      }
      this.toggleMap();
    });
    document.body.appendChild(f); this.full = f;
  }
  toggleJournal() { this.menu.open('journal'); }
  _oldJournal() {
    const j = this.$('#journal');
    if (j) { j.remove(); return; }
    const d = document.createElement('div'); d.id = 'journal'; d.className = 'panel';
    d.innerHTML = this.g.activities.journalHTML(); this.root.appendChild(d);
  }
  refreshJournal() { if (this._menu && this._menu.isOpen && this._menu.tab === 'journal') this._menu.show('journal'); }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    for (const t of [...this.$('#toasts').children]) if (t._here && !t._here()) t.remove();
    this.layout.clock(this.$('#toasts'), dt); this.bannerClock(dt);
    this.tick(dt);
    this.layout.step(dt);   // (last: everything has said what it wants to show)
  }
  tick(dt) {
    const g = this.g;
    if (g.state !== 'play') return;
    if (g.input.wasPressed('KeyM')) { this.menu.open('map'); return; }
    if (g.input.wasPressed('KeyJ') || g.input.wasPressed('Tab')) { this.menu.open('journal'); return; }
    this.placeTimer -= dt;
    if (this.placeTimer <= 0) {
      this.placeTimer = 0.25;
      // underground (the steam tunnels): no arrivals or discoveries for the places overhead; the interior names the spot
      const under = g.indoors && g.indoors.ik && g.indoors.ik.underground;
      const p = under ? this.curPlace : this.placeAt(g.player.pos.x, g.player.pos.z);
      // flying over a place (cannon, paraglider, Illini Suit swings) doesn't count as arriving: the banner (and any
      // discovery) waits until you land or perch somewhere
      const am = g.gadgets && g.gadgets.air && g.gadgets.air.mode;
      const flying = !!am && am !== 'roof' && am !== 'land' && am !== 'wall' && am !== 'hidden' && am !== 'puppet' || !!(g.fun && g.fun.busy());   // (nor does running through it in a game)
      if (p !== this.curPlace && !flying) {
        this.curPlace = p;
        if (p && (p.rank <= 60 || !this.seen.has(p.name))) {
          if (!this.seen.has(p.name) && p.rank <= 60) g.music && g.music.stinger('discover');
          bus.emit('place', { name: p.name, first: !this.seen.has(p.name) });
          // (a name you know is said again after AGAIN at the soonest; the map says where you are all the time)
          const now = performance.now(), late = this.unsaid.delete(p.name), first = late || !this.seen.has(p.name);
          if (first || (p.rank <= 12 && now - (this.saidAt.get(p.name) || -1e9) > AGAIN)) { this.saidAt.set(p.name, now); this.showBanner(p.name, p.rank <= 12 ? 'University of Illinois' : 'Urbana-Champaign', first ? 'Discovered' : '', late); }
          this.seen.add(p.name);
          g.activities.onPlace && g.activities.onPlace(p);
        }
      }
      let loc = under ? (g.indoors.ik.locLabel ? g.indoors.ik.locLabel(g.player.pos.x, g.player.pos.z) : g.indoors.name) : p ? p.name : '';
      if (!loc) {
        let bd = 30, bn = '';
        for (const r of this.named) { const d = Math.hypot(r.cx - g.player.pos.x, r.cz - g.player.pos.z); if (d < bd) { bd = d; bn = r.name; } }
        loc = bn ? 'Near ' + bn : 'Urbana-Champaign';
      }
      this.$('#mini .loc').textContent = loc;
      // everyone playing right now (you included), from the stats counter; the multiplayer room as a fallback
      const n = g.mp ? g.mp.count() : 0, on = g.stats && g.stats.data ? g.stats.data.online || 0 : 0, total = Math.max(on, n + 1);
      this.$('#mini .peers').textContent = total > 1 || (g.stats && g.stats.data) ? `● ${total} playing now` : '';
      const wx = g.weather ? g.weather.label() : '', cur = g.weather && g.weather.cur;
      const glyph = !cur ? '' : cur.snow > 0.2 ? '❄ ' : cur.rain > 0.2 ? '☂ ' : cur.fog > 6 ? '≋ ' : cur.cover > 0.7 ? '☁ ' : g.env.state.el < -4 ? '☾ ' : '☀ ';
      this.$('#mini .clock').textContent = first.on ? '' : glyph + g.env.timeLabel() + (g.env.hold && !wx && Math.abs(g.env.hour - 17.92) < 0.05 ? ' · golden hour' : '') + (wx ? ' · ' + wx : '');
    }
    // the keys in the corner: long enough to have been read (Menu › Controls has them all), and gone
    if (!(g.guide && g.guide.quiet) && !this.hintDim && (this.playT = (this.playT || 0) + dt) > (g.returning ? 12 : 45)) { this.hintDim = true; this.$('#hint').style.opacity = 0; }
    if (g.state === 'play' && !this.layout.covered() && !(g.social && g.social.wantsMouse())) takeMouse(g.renderer.domElement);
    if (!isTouch) { const free = !document.pointerLockElement && !g.input.dragging && !this.modalOpen; this.lockT = free ? (this.lockT || 0) + dt : 0; this.$('#lockhint').style.opacity = this.lockT > 2.5 && this.lockT < 14 ? 0.75 : 0; }
    this.drawMinimap();
    // speedometer
    const kmh = localStorage.getItem('uiuc.units') === 'kmh', v = (g.player.vNow || 0) * (kmh ? 3.6 : 2.23694);
    const sp = this.$('#speedo'); sp.firstChild.textContent = v < 0.5 ? '0' : v < 10 ? v.toFixed(1) : Math.round(v); sp.lastChild.textContent = kmh ? 'km/h' : 'mph';
    const am = g.gadgets && g.gadgets.air.mode, ride = g.player.riding || g.player.boarding || (!!am && am !== 'roof'); sp.style.opacity = !ride ? 0 : v < 0.5 ? 0.45 : 1;   // (a speed is for whoever rides or flies)
  }
}
