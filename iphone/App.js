// My day for iPhone, first version. Everything is stored on the phone; nothing is sent anywhere.
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo, ActivityIndicator, Alert, Animated, AppState, Easing, Keyboard, KeyboardAvoidingView, LayoutAnimation, Linking, Modal,
  PanResponder, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Switch, Text, TextInput, useColorScheme, useWindowDimensions, View,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, SvgXml } from 'react-native-svg';

const DARK = {
  dark: true, bg: '#05060c', glow: ['#07123d', '#05060c', '#05060c', '#1d0b33'], card: '#17181f', raise: '#2c2c31', sheet: '#1b1c22', bar: '#1a1b21f5', on: '#ffffff1a',
  line: '#ffffff14', track: '#ffffff20', text: '#ffffff', dim: '#9a9aa3', blue: '#0a84ff', orange: '#ff9f0a', red: '#ff453a', green: '#30d158', violet: '#bf5af2', onBlue: '#ffffff', onOrange: '#1c1000', gold: '#ff9f0a',
};
const LIGHT = {
  dark: false, bg: '#eef0f7', glow: ['#d5e0ff', '#eef0f7', '#eef0f7', '#ecdcff'], card: '#ffffff', raise: '#e3e4ec', sheet: '#ffffff', bar: '#fffffff5', on: '#0000000f',
  line: '#3c3c5a1f', track: '#3c3c5a26', text: '#111116', dim: '#5f606b', blue: '#0071eb', orange: '#ff9500', red: '#d92d20', green: '#28a745', violet: '#9333c9', onBlue: '#ffffff', onOrange: '#1c1000', gold: '#9a5b00',
};
// ---------- themes: only colours and the picture behind the app; shapes and fonts never change ----------
// `blue` is the main colour, `orange` the second one, `gold` is for XP text. `art` is drawn on a 390 x 844 canvas.
const glowAt = (id, x, y, r, color, a) => '<defs><radialGradient id="' + id + '" cx="' + x + '" cy="' + y + '" r="' + r + '" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="' + color + '" stop-opacity="' + a + '"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></radialGradient></defs><rect width="390" height="844" fill="url(#' + id + ')"/>';
const shape = (d, color, a) => '<path d="' + d + '" fill="' + color + '" fill-opacity="' + a + '"/>';
const stars = (list) => list.map(([x, y, r, a]) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#ffffff" fill-opacity="' + a + '"/>').join('');
const THEMES = {
  aurora: {
    name: 'Aurora', dark: true, bg: '#04100f', glow: ['#04100f', '#04100f', '#04100f', '#04100f'], card: '#0f1e1d', raise: '#1f3331', sheet: '#11211f', bar: '#0f1e1df5', on: '#5ff0c01f',
    line: '#9dffe01a', track: '#9dffe026', text: '#f0fffa', dim: '#93aea8', blue: '#4fe3b3', orange: '#b79bff', red: '#ff7a70', green: '#4fe3b3', violet: '#b79bff', onBlue: '#04231a', onOrange: '#180a3a', gold: '#c6b0ff',
    art: glowAt('a', 40, 30, 330, '#17c98f', 0.5) + glowAt('b', 390, 170, 300, '#7a4dff', 0.42) + glowAt('c', 330, 800, 330, '#0a9e94', 0.34) + shape('M0 210 C90 120 180 250 390 90 L390 150 C230 300 110 190 0 280 Z', '#5ff0c0', 0.07),
  },
  mocha: {
    name: 'Mocha', dark: true, bg: '#17100d', glow: ['#17100d', '#17100d', '#17100d', '#17100d'], card: '#261c17', raise: '#3b2d26', sheet: '#2a1f1a', bar: '#261c17f5', on: '#ffe6cc1c',
    line: '#ffe6cc1a', track: '#ffe6cc26', text: '#fff6ec', dim: '#b9a498', blue: '#f0b37e', orange: '#e8785a', red: '#ff8b78', green: '#a3c585', violet: '#e6a4b4', onBlue: '#2e1705', onOrange: '#260a02', gold: '#f5c89a',
    art: glowAt('a', 340, 0, 380, '#8a4a26', 0.6) + shape('M0 700 C110 620 230 760 390 640 L390 844 L0 844 Z', '#6b3d25', 0.35) + shape('M0 770 C140 700 250 820 390 730 L390 844 L0 844 Z', '#a7633a', 0.28),
  },
  ultraviolet: {
    name: 'Ultraviolet', dark: true, bg: '#000000', glow: ['#000000', '#000000', '#000000', '#000000'], card: '#131017', raise: '#2a2333', sheet: '#17131d', bar: '#131017f5', on: '#c08bff24',
    line: '#c9a6ff1f', track: '#c9a6ff2b', text: '#ffffff', dim: '#a59db3', blue: '#a970ff', orange: '#d4ff3a', red: '#ff5c7a', green: '#7be06a', violet: '#ff7ad9', onBlue: '#12002b', onOrange: '#1a2200', gold: '#d4ff3a',
    art: glowAt('a', 195, 980, 520, '#7a22ff', 0.75) + glowAt('b', 195, 930, 260, '#ff3fb4', 0.4) + stars([[40, 70, 1.2, 0.7], [120, 32, 0.9, 0.5], [210, 90, 1.1, 0.5], [300, 48, 1.4, 0.7], [352, 130, 0.9, 0.5], [66, 205, 1, 0.4], [250, 240, 0.9, 0.4], [330, 330, 1.2, 0.4], [28, 420, 0.9, 0.4], [180, 470, 1, 0.35], [368, 520, 1, 0.4], [96, 560, 1.1, 0.35]]),
  },
  matcha: {
    name: 'Matcha', dark: false, bg: '#f4f1e6', glow: ['#f4f1e6', '#f4f1e6', '#f4f1e6', '#f4f1e6'], card: '#fffdf6', raise: '#e6e7d3', sheet: '#fffdf6', bar: '#fffdf6f5', on: '#3f6b3a1f',
    line: '#3f5a3424', track: '#3f5a342b', text: '#1d2618', dim: '#5b6552', blue: '#3f6f3c', orange: '#e2a13b', red: '#b8402a', green: '#5d9150', violet: '#9a4f35', onBlue: '#ffffff', onOrange: '#291800', gold: '#7d5200',
    art: glowAt('a', 330, 60, 250, '#f7d98c', 0.75) + shape('M0 610 C90 540 210 640 390 540 L390 844 L0 844 Z', '#cfdcae', 0.75) + shape('M0 700 C130 630 260 740 390 650 L390 844 L0 844 Z', '#a9c288', 0.7),
  },
  sorbet: {
    name: 'Sorbet', dark: false, bg: '#fff1ee', glow: ['#fff1ee', '#fff1ee', '#fff1ee', '#fff1ee'], card: '#ffffff', raise: '#f6d3de', sheet: '#fffafa', bar: '#fffffff5', on: '#d62d6f1f',
    line: '#a02c5a1f', track: '#a02c5a26', text: '#2b1220', dim: '#6b4d61', blue: '#c9246a', orange: '#ff9a62', red: '#c22a1c', green: '#2c8f63', violet: '#7a3fd0', onBlue: '#ffffff', onOrange: '#2e0f00', gold: '#a34a10',
    art: glowAt('a', 20, 40, 330, '#ffb199', 0.85) + glowAt('b', 400, 200, 330, '#ff9ecb', 0.7) + glowAt('c', 30, 640, 330, '#cdb4ff', 0.75) + glowAt('d', 390, 830, 280, '#ffd3a1', 0.85),
  },
  butter: {
    name: 'Butter', dark: false, bg: '#fff4cf', glow: ['#fff4cf', '#fff4cf', '#fff4cf', '#fff4cf'], card: '#fffdf4', raise: '#f7e8b5', sheet: '#fffdf4', bar: '#fffdf4f5', on: '#1f3fd61c',
    line: '#1b2a7a24', track: '#1b2a7a2b', text: '#131a3d', dim: '#575b75', blue: '#1f3fd6', orange: '#ff7a4d', red: '#c42b16', green: '#23875a', violet: '#a02fae', onBlue: '#ffffff', onOrange: '#2b0b00', gold: '#a43c10',
    art: '<circle cx="345" cy="70" r="150" fill="#ffd84f" fill-opacity=".75"/><circle cx="345" cy="70" r="105" fill="#ffc72e" fill-opacity=".6"/>' + shape('M-60 844 A190 190 0 0 1 320 844 Z', '#bcd0ff', 0.75) + shape('M190 844 A140 140 0 0 1 470 844 Z', '#ffb59b', 0.6),
  },
};
const Backdrop = React.memo(function Backdrop({ look }) {
  const t = THEMES[look];
  return t ? <View pointerEvents="none" style={StyleSheet.absoluteFill}><SvgXml width="100%" height="100%" xml={'<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' + t.art + '</svg>'} /></View> : null;
});
// The look can change while the app runs: Main picks the colours before it draws anything else.
let C = DARK, s = null;
const KEY = 'myday-iphone-v1';
const NATIVE = Platform.OS !== 'web';
const MIN = 60e3;
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const XP = { reminder: 10, event: 20 };
const PER_LEVEL = 200;

// ---------- dates ----------
const pad = (n) => (n < 10 ? '0' : '') + n;
const hm = (t) => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const addDays = (t, n) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); };
const dayStart = (t) => addDays(t, 0);
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const monday = (t) => addDays(t, -((new Date(t).getDay() + 6) % 7));
function dayLabel(t) {
  if (sameDay(t, Date.now())) return 'Today';
  if (sameDay(t, addDays(Date.now(), 1))) return 'Tomorrow';
  if (sameDay(t, addDays(Date.now(), -1))) return 'Yesterday';
  const d = new Date(t);
  return DAY_NAMES[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3);
}
const onDay = (x, day) => x.at < addDays(day, 1).getTime() && Math.max(x.end || 0, x.at + 1) > dayStart(day).getTime();

// ---------- repeating items ----------
// A repeating item is stored once. `expand` turns it into one entry per day, with the id "item@day".
// doneOn / skip / moved hold what happened to single days, by day.
const REPEATS = [['', 'Never'], ['daily', 'Every day'], ['weekdays', 'Weekdays'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year']];
const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const lastOf = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
function fallsOn(x, d) {
  const a = new Date(x.at);
  if (d < dayStart(x.at)) return false;
  if (x.repeat === 'daily') return true;
  if (x.repeat === 'weekdays') return d.getDay() > 0 && d.getDay() < 6;
  if (x.repeat === 'weekly') return d.getDay() === a.getDay();
  const sameDate = d.getDate() === Math.min(a.getDate(), lastOf(d));
  return x.repeat === 'monthly' ? sameDate : sameDate && d.getMonth() === a.getMonth();
}
const atTimeOf = (d, t) => { const a = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), a.getHours(), a.getMinutes()).getTime(); };
function single(x, key, at) {
  const span = (x.end || 0) - x.at;
  return { ...x, id: x.id + '@' + key, key, at, ...(x.end ? { end: x.allDay ? addDays(at, 1).getTime() : at + span } : {}), done: !!(x.doneOn && x.doneOn[key]) };
}
/** Everything that touches the time from `from` up to `to`, with repeating items written out day by day. */
function expand(items, from, to) {
  const out = [], a = dayStart(from).getTime(), b = new Date(to).getTime();
  const add = (x) => { if (x.at < b && Math.max(x.end || 0, x.at + 1) > a) out.push(x); };
  items.forEach((x) => {
    if (!x.repeat) return add(x);
    const moved = x.moved || {}, skip = x.skip || {};
    for (let d = addDays(Math.max(a, x.at), -1); d.getTime() < b; d = addDays(d, 1)) {
      const k = dayKey(d);
      if (fallsOn(x, d) && !skip[k] && !moved[k]) add(single(x, k, atTimeOf(d, x.at)));
    }
    return Object.keys(moved).forEach((k) => { if (!skip[k]) add(single(x, k, moved[k])); });
  });
  return out;
}
const onDate = (items, day) => expand(items, day, addDays(day, 1));
/** Unfinished one-off reminders from the past, plus today's. A repeating one only counts on its own day, so it never piles up. */
const lateOnes = (items, now) => items.filter((x) => !x.repeat && x.at < dayStart(now).getTime()).concat(onDate(items, now)).filter((x) => x.type === 'reminder' && !x.done && x.at < now);
/** The first time a repeating item happens after `t`. */
function nextTime(x, t) {
  for (let i = 0, d = dayStart(Math.max(t, x.at)); i < 800; i++, d = addDays(d, 1)) if (fallsOn(x, d) && atTimeOf(d, x.at) > t) return atTimeOf(d, x.at);
  return x.at;
}
/** Changes one stored item by the id of a single day of it; `fn` gets the item and the day. */
const change1 = (items, id, fn) => { const [base, key] = id.split('@'); return items.map((x) => (x.id === base ? fn(x, key) : x)); };
const setDone = (items, id, done) => change1(items, id, (x, k) => (k ? { ...x, doneOn: { ...x.doneOn, [k]: done } } : { ...x, done }));
const moveTo = (items, id, at) => change1(items, id, (x, k) => (k ? { ...x, moved: { ...x.moved, [k]: at } } : { ...x, at, ...(x.end ? { end: at + x.end - x.at } : {}) }));
const skipDay = (items, id) => change1(items, id, (x, k) => ({ ...x, skip: { ...x.skip, [k]: true } }));
const isDone = (items, id) => { const [base, k] = id.split('@'), x = items.find((y) => y.id === base); return !x || !!(k ? x.doneOn && x.doneOn[k] : x.done); };
/** Saves an edit made on one day of a repeating item, for that day only or for all of them. */
function saveRepeat(items, was, x, all) {
  const [base, key] = was.id.split('@'), plain = { ...x };
  ['key', 'doneOn', 'skip', 'moved'].forEach((k) => delete plain[k]);
  if (!all) return [...skipDay(items, was.id), { ...plain, id: newId(), repeat: '', done: !!was.done }];
  return items.map((o) => {
    if (o.id !== base) return o;
    if (!x.repeat) return { ...plain, id: base, done: !!was.done };
    const shift = Math.round((dayStart(x.at) - dayStart(was.at)) / (24 * 60 * MIN));
    const at = x.repeat === o.repeat ? atTimeOf(addDays(o.at, shift), x.at) : x.at;
    return { ...o, ...plain, id: base, done: false, at, moved: {}, ...(x.end ? { end: x.allDay ? addDays(at, 1).getTime() : at + x.end - x.at } : {}) };
  });
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- reads "call mum tomorrow at 17:00" (same code as the web app) ----------
// Copied from Code.gs by make_localparse.py: reads dates and spoken reminders on the phone, no server trip.
  var LocalParse = (function () {
    function sameDay_(a, b) { a = new Date(a); b = new Date(b); return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
// ============================================================
// 3. Date finder (rule-based). Pure JavaScript, no Google calls.
// ============================================================

var MONTHS_ = {
  // English
  january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2, april: 3, apr: 3, may: 4,
  june: 5, jun: 5, july: 6, jul: 6, august: 7, aug: 7, september: 8, sept: 8, sep: 8,
  october: 9, oct: 9, november: 10, nov: 10, december: 11, dec: 11,
  // Hungarian
  'január': 0, 'február': 1, febr: 1, 'március': 2, 'márc': 2, 'április': 3, 'ápr': 3,
  'május': 4, 'máj': 4, 'június': 5, 'jún': 5, 'július': 6, 'júl': 6, augusztus: 7,
  szeptember: 8, szept: 8, 'október': 9, okt: 9
};

var WEEKDAYS_ = {
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6,
  'vasárnap': 0, 'hétfő': 1, 'hétfőn': 1, kedd: 2, kedden: 2, szerda: 3, 'szerdán': 3,
  'csütörtök': 4, 'csütörtökön': 4, 'péntek': 5, 'pénteken': 5, szombat: 6, szombaton: 6
};

var DEADLINE_WORDS_ = /(deadline|due|until|no later than|by the end|határid|legkésőbb)/i;
var EVENT_WORDS_ = /(meeting|appointment|call|interview|event|party|dinner|lunch|webinar|exam|találkoz|megbeszél|időpont|értekezlet|vizsga|esemény|hívás|ebéd|vacsora|buli|program)/i;

function altOf_(obj) {
  return Object.keys(obj).sort(function (a, b) { return b.length - a.length; }).join('|');
}

// "letter before/after" guards, because \b does not work with accented letters.
var NL_ = '(?<![\\p{L}\\d])';
var NR_ = '(?![\\p{L}])';

function buildDateRegexes_() {
  var M = '(' + altOf_(MONTHS_) + ')\\.?';
  var W = '(' + altOf_(WEEKDAYS_) + ')';
  var HU_SUFFIX = '(?:-?(?:án|én|ján|jén|jától|étől|ától|áig|éig|ig|a|e|i))?';
  return [
    // 2026-11-28  |  2026.11.28.  |  2026. 11. 28.
    { type: 'ymd', re: new RegExp(NL_ + '(\\d{4})(?:-|\\.\\s?)(\\d{1,2})(?:-|\\.\\s?)(\\d{1,2})\\.?' + HU_SUFFIX, 'giu') },
    // 28/11/2026  |  28.11.2026  (day first, European)
    { type: 'dmy', re: new RegExp(NL_ + '(\\d{1,2})[./](\\d{1,2})[./](\\d{4}|\\d{2})(?!\\d)', 'giu') },
    // November 28, 2026  |  2026. november 28-án  |  nov. 28.
    { type: 'md', re: new RegExp(NL_ + '(?:(\\d{4})\\.?\\s+)?' + M + '\\s+(\\d{1,2})(?!\\d)(?:st|nd|rd|th|\\.)?' + HU_SUFFIX + '(?:,?\\s+(\\d{4}))?' + NR_, 'giu') },
    // 28 November 2026  |  28th of Nov
    { type: 'dm', re: new RegExp(NL_ + '(\\d{1,2})(?:st|nd|rd|th|\\.)?\\s+(?:of\\s+)?' + M + NR_ + '(?:,?\\s+(\\d{4}))?', 'giu') },
    // today / tomorrow / holnap / holnapután / ma
    { type: 'rel', re: new RegExp(NL_ + '(day after tomorrow|holnapután|tomorrow|holnap|today|tonight|ma este|ma)' + NR_, 'giu') },
    // next Friday / on Friday / jövő pénteken / pénteken
    { type: 'wd', re: new RegExp(NL_ + '(?:(next|this|on|coming|jövő|ezen a|e)\\s+)?' + W + NR_, 'giu') }
  ];
}

var DATE_RES_ = buildDateRegexes_();

var TIME_RE_ = new RegExp(
  NL_ + '(?:(délután|du\\.|este|éjjel|reggel|délelőtt|de\\.)\\s*)?' +
  '(?:at\\s+|@\\s*|kb\\.?\\s+)?' +
  '(\\d{1,2})(?:[:.](\\d{2}))?' +
  '\\s*(a\\.m\\.|p\\.m\\.|am|pm|órakor|órától|óráig|óra|-kor|-kör|-kot|-tól|-től|kor|h)?' + NR_,
  'giu');

var TIME_END_RE_ = new RegExp(
  '^\\s*(?:-|–|to|until|till|és)\\s*(\\d{1,2})(?:[:.](\\d{2}))?\\s*(a\\.m\\.|p\\.m\\.|am|pm|óráig|-ig|ig)?',
  'iu');

function startOfDay_(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function addDays_(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }

function validDate_(y, m, d) {
  var dt = new Date(y, m, d);
  return (dt.getFullYear() === y && dt.getMonth() === m && dt.getDate() === d) ? dt : null;
}

/** Year missing: take the next occurrence (allow up to 7 days in the past). */
function inferYear_(m, d, ref) {
  var y = ref.getFullYear();
  var dt = validDate_(y, m, d);
  if (dt && dt < addDays_(startOfDay_(ref), -7)) dt = validDate_(y + 1, m, d);
  return dt;
}

/** Turn a time match into {h, m} or null when it is just a number. */
function parseTime_(tm) {
  var prefix = (tm[1] || '').toLowerCase();
  var h = parseInt(tm[2], 10);
  var min = tm[3] ? parseInt(tm[3], 10) : 0;
  var suffix = (tm[4] || '').toLowerCase();
  if (!tm[3] && !suffix && !prefix) return null; // a bare number is not a time
  if (!tm[3] && !suffix && prefix) return null;   // "du. 3" without -kor is too vague
  if (h > 23 || min > 59) return null;
  if ((suffix === 'pm' || suffix === 'p.m.') && h < 12) h += 12;
  if ((suffix === 'am' || suffix === 'a.m.') && h === 12) h = 0;
  if ((prefix === 'délután' || prefix === 'du.' || prefix === 'este') && h < 12) h += 12;
  if (suffix === 'am' || suffix === 'a.m.' || suffix === 'pm' || suffix === 'p.m.') {
    if (h > 23) return null;
  }
  return { h: h, m: min };
}

/** Find a time right after (preferred) or right before a date match. */
function findTimeNear_(text, start, end) {
  var after = text.slice(end, end + 35);
  // Do not cross into another sentence.
  after = after.split(/[\n;!?]|\.\s+[A-ZÁÉÍÓÖŐÚÜŰ]/)[0];
  var found = scanTimes_(after, false);
  if (found) { found.offset = end + found.index; return found; }
  var beforeStart = Math.max(0, start - 30);
  var before = text.slice(beforeStart, start);
  var parts = before.split(/[\n;!?]|\.\s+(?=[A-ZÁÉÍÓÖŐÚÜŰ])/);
  before = parts[parts.length - 1];
  found = scanTimes_(before, true);
  if (found) { found.offset = start - before.length + found.index; return found; }
  return null;
}

function scanTimes_(s, takeLast) {
  TIME_RE_.lastIndex = 0;
  var tm, result = null;
  while ((tm = TIME_RE_.exec(s)) !== null) {
    var t = parseTime_(tm);
    if (t) {
      var r = { h: t.h, m: t.m, index: tm.index, length: tm[0].length, text: tm[0] };
      var rest = s.slice(tm.index + tm[0].length);
      var em = TIME_END_RE_.exec(rest);
      if (em) {
        var eh = parseInt(em[1], 10), emin = em[2] ? parseInt(em[2], 10) : 0;
        var esuf = (em[3] || '').toLowerCase();
        if ((esuf === 'pm' || esuf === 'p.m.') && eh < 12) eh += 12;
        if (eh < t.h && t.h >= 12 && eh + 12 <= 23) eh += 12; // "3pm-4" -> 16:00
        if (eh <= 23 && emin <= 59 && (eh > t.h || (eh === t.h && emin > t.m))) {
          r.endH = eh; r.endM = emin; r.length += em[0].length; r.text += em[0];
        }
      }
      result = r;
      if (!takeLast) return result;
    }
    if (tm[0].length === 0) TIME_RE_.lastIndex++;
  }
  return result;
}

function resolveDateMatch_(type, m, ref) {
  var y, mo, d;
  switch (type) {
    case 'ymd':
      y = +m[1]; mo = +m[2] - 1; d = +m[3];
      return validDate_(y, mo, d);
    case 'dmy':
      d = +m[1]; mo = +m[2] - 1; y = +m[3]; if (y < 100) y += 2000;
      return validDate_(y, mo, d);
    case 'md':
      mo = MONTHS_[m[2].toLowerCase()]; d = +m[3];
      y = m[1] ? +m[1] : (m[4] ? +m[4] : null);
      return y ? validDate_(y, mo, d) : inferYear_(mo, d, ref);
    case 'dm':
      d = +m[1]; mo = MONTHS_[m[2].toLowerCase()];
      return m[3] ? validDate_(+m[3], mo, d) : inferYear_(mo, d, ref);
    case 'rel':
      var w = m[1].toLowerCase();
      if (w === 'tomorrow' || w === 'holnap') return addDays_(ref, 1);
      if (w === 'day after tomorrow' || w === 'holnapután') return addDays_(ref, 2);
      return startOfDay_(ref);
    case 'wd':
      var mod = (m[1] || '').toLowerCase();
      var target = WEEKDAYS_[m[2].toLowerCase()];
      var diff = (target - ref.getDay() + 7) % 7;
      if (mod === 'next' || mod === 'jövő') {
        // Next calendar week (weeks start on Monday): days until next Monday + weekday offset.
        var toNextMonday = 8 - (ref.getDay() || 7);
        return addDays_(ref, toNextMonday + (target + 6) % 7);
      }
      // Same weekday as today: "this Friday"/"pénteken" = today only with "this"/"e"; otherwise a week later.
      if (diff === 0 && mod !== 'this' && mod !== 'ezen a' && mod !== 'e') diff = 7;
      return addDays_(ref, diff);
  }
  return null;
}

/**
 * Find dates/times in a text.
 * @param {string} text
 * @param {Date} ref  "now" for this text (an email's sent date, or the current time)
 * @param {{looseTimes:boolean}=} opts  looseTimes: also treat a plain "14:30" with no date as today/tomorrow
 *        (used for typed reminders; emails only do this for "3pm", "10 a.m.", "15 órakor" style times)
 * @return {Array<{start:Date,end:Date,allDay:boolean,kind:string,confidence:number,matchedText:string,context:string,index:number}>}
 */
function findDates(text, ref, opts) {
  opts = opts || {};
  text = String(text || '');
  ref = ref || new Date();
  var raw = [];
  DATE_RES_.forEach(function (def) {
    def.re.lastIndex = 0;
    var m;
    while ((m = def.re.exec(text)) !== null) {
      // Lowercase English "may" is usually the verb, not the month.
      if ((def.type === 'md' || def.type === 'dm') && /(^|[^\p{L}])may\b/u.test(m[0])) continue;
      var day = resolveDateMatch_(def.type, m, ref);
      if (day) raw.push({ type: def.type, day: day, index: m.index, end: m.index + m[0].length, text: m[0] });
    }
  });

  // Drop overlapping matches and weekday/relative words sitting next to a full date
  // ("Friday, 28 November" -> keep only the full date).
  var absolute = raw.filter(function (r) { return r.type !== 'rel' && r.type !== 'wd'; });
  raw = raw.filter(function (r) {
    if (r.type !== 'rel' && r.type !== 'wd') return true;
    return !absolute.some(function (a) { return Math.abs(a.index - r.end) < 6 || Math.abs(r.index - a.end) < 6 || (r.index >= a.index && r.index < a.end); });
  });
  raw.sort(function (a, b) { return a.index - b.index || (b.end - b.index) - (a.end - a.index); });
  var kept = [];
  raw.forEach(function (r) {
    var last = kept[kept.length - 1];
    if (last && r.index < last.end) return; // overlap: keep the earlier/longer one
    kept.push(r);
  });

  var results = [];
  kept.forEach(function (r) {
    var t = findTimeNear_(text, r.index, r.end);
    var ctxStart = Math.max(0, r.index - 60), ctxEnd = Math.min(text.length, r.end + 60);
    var context = text.slice(ctxStart, ctxEnd).replace(/\s+/g, ' ').trim();
    var start, end, allDay;
    if (t) {
      start = new Date(r.day.getFullYear(), r.day.getMonth(), r.day.getDate(), t.h, t.m);
      end = (t.endH !== undefined)
        ? new Date(r.day.getFullYear(), r.day.getMonth(), r.day.getDate(), t.endH, t.endM)
        : new Date(start.getTime() + 60 * 60000);
      allDay = false;
    } else {
      start = startOfDay_(r.day);
      end = addDays_(start, 1);
      allDay = true;
    }
    var near = text.slice(Math.max(0, r.index - 40), Math.min(text.length, r.end + 40));
    var justBefore = text.slice(Math.max(0, r.index - 15), r.index);
    var kind = (DEADLINE_WORDS_.test(near) || /-?(ig|áig|éig)$/i.test(r.text.trim()) ||
                /(^|\s)(by|before|till)\s+(the\s+)?$/i.test(justBefore)) ? 'deadline' : 'event';
    var confidence = (r.type === 'rel' || r.type === 'wd') ? 0.45 : 0.6;
    if (t) confidence += 0.25;
    if (EVENT_WORDS_.test(near) || kind === 'deadline') confidence += 0.1;
    var matchedText = (t ? (t.offset < r.index ? text.slice(t.offset, r.end) : text.slice(r.index, t.offset + t.length)) : r.text).trim();
    results.push({
      start: start, end: end, allDay: allDay, kind: kind,
      confidence: Math.min(0.95, Math.round(confidence * 100) / 100),
      matchedText: matchedText, context: context, index: r.index,
      spanStart: Math.min(r.index, t ? t.offset : r.index),
      spanEnd: Math.max(r.end, t ? t.offset + t.length : r.end)
    });
  });

  // A time with no date ("call at 3pm") -> today, or tomorrow if that time has already passed.
  var used = results.map(function (c) { return [c.spanStart, c.spanEnd]; })
    .concat(raw.map(function (r) { return [r.index, r.end]; }));
  TIME_RE_.lastIndex = 0;
  var tm;
  while ((tm = TIME_RE_.exec(text)) !== null) {
    if (tm[0].length === 0) { TIME_RE_.lastIndex++; continue; }
    var a = tm.index, b = tm.index + tm[0].length;
    if (used.some(function (u) { return a < u[1] && b > u[0]; })) continue;
    var t0 = parseTime_(tm);
    if (!t0) continue;
    var strong = /^(a\.m\.|p\.m\.|am|pm|órakor|óra|-kor|-kör|-kot)$/i.test(tm[4] || '');
    if (!strong && !opts.looseTimes) continue;
    var st = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate(), t0.h, t0.m);
    if (st <= ref) st = addDays_(st, 1), st = new Date(st.getFullYear(), st.getMonth(), st.getDate(), t0.h, t0.m);
    var full = scanTimes_(text.slice(a), false); // picks up an end time like "3pm-4pm"
    var en = (full && full.index === 0 && full.endH !== undefined)
      ? new Date(st.getFullYear(), st.getMonth(), st.getDate(), full.endH, full.endM)
      : new Date(st.getTime() + 60 * 60000);
    var spanEnd = a + (full && full.index === 0 ? full.length : tm[0].length);
    var nearT = text.slice(Math.max(0, a - 40), Math.min(text.length, b + 40));
    results.push({
      start: st, end: en, allDay: false, kind: DEADLINE_WORDS_.test(nearT) ? 'deadline' : 'event',
      confidence: EVENT_WORDS_.test(nearT) ? 0.55 : 0.45,
      matchedText: text.slice(a, spanEnd).trim(),
      context: text.slice(Math.max(0, a - 60), Math.min(text.length, b + 60)).replace(/\s+/g, ' ').trim(),
      index: a, spanStart: a, spanEnd: spanEnd
    });
    used.push([a, spanEnd]);
    TIME_RE_.lastIndex = spanEnd;
  }
  results.sort(function (x, y) { return x.index - y.index; });

  // Same start twice -> keep the more confident one.
  var seen = {};
  return results.filter(function (c) {
    var k = c.start.getTime() + '|' + c.allDay;
    if (seen[k]) return false;
    seen[k] = true;
    return true;
  });
}

/** For quick capture: "holnap 9:00 hívd fel a bankot" -> title "hívd fel a bankot". */
function titleWithoutDate_(text, cand) {
  if (!cand) return text.trim();
  var t = (text.slice(0, cand.spanStart) + ' ' + text.slice(cand.spanEnd))
    .replace(/\s+(on|at|by|-kor)\s*$/i, '')
    .replace(/^\s*[,.:\-–]+\s*/, '')
    .replace(/\s*[,.:\-–]+\s*$/, '')
    .replace(/\s+/g, ' ').trim();
  return t || text.trim();
}

function cleanSubject_(s) {
  return String(s || '').replace(/^\s*((re|fw|fwd|vá|tov)\s*:\s*)+/i, '').trim() || '(no subject)';
}


// ---- Voice (or typed) quick add ----
var SPOKEN_LEAD_ = /^\s*(please\s+)?(remind me (to|that|about)?|reminder:?|don'?t forget (to)?|emlékeztess(?:\s+(arra|hogy))*|ne felejtsem(?:\s+el)?|ne felejtsd(?:\s+el)?)\s*/i;
var NOTE_LEAD_ = /^\s*(note|jegyzet|write down|jegyezd fel)\s*[:,-]?\s*/i;

// ---- Spoken times: "six", "6 o'clock", "half past six", "quarter to seven", "seven thirty", "hatkor", "fél hat", "in 20 minutes" ----
var SPOKEN_NUM_ = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, noon: 12, midnight: 0,
  egy: 1, kettő: 2, ketto: 2, két: 2, ket: 2, három: 3, harom: 3, négy: 4, negy: 4, öt: 5, ot: 5, hat: 6, hét: 7, het: 7, nyolc: 8, kilenc: 9, tíz: 10, tiz: 10,
  tizenegy: 11, tizenkettő: 12, tizenketto: 12, tizenkét: 12, tizenket: 12 };
var SPOKEN_MIN_ = { 'o\'clock': 0, oclock: 0, five: 5, ten: 10, fifteen: 15, twenty: 20, 'twenty five': 25, thirty: 30, 'thirty five': 35, forty: 40, 'forty five': 45, fifty: 50, 'fifty five': 55 };
var SPOKEN_COUNT_ = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30, forty: 40, 'forty five': 45, fifty: 50, sixty: 60, egy: 1, két: 2, ket: 2, három: 3, harom: 3, öt: 5, ot: 5, tíz: 10, tiz: 10, tizenöt: 15, tizenot: 15, húsz: 20, husz: 20, harminc: 30 };
function spokenTime_(text) {
  var t = String(text), m, W = '[a-záéíóöőúüű]+';
  var hour = function (x) { x = String(x).toLowerCase(); return /^\d+$/.test(x) ? Number(x) : SPOKEN_NUM_.hasOwnProperty(x) ? SPOKEN_NUM_[x] : null; };
  var mer = function (x) { if (!x) return ''; x = x.toLowerCase().replace(/[.\s]/g, ''); return /^(pm|este|délután|delutan|in the evening|in the afternoon|tonight)$/.test(x) ? 'pm' : /^(am|reggel|délelőtt|delelott|in the morning)$/.test(x) ? 'am' : ''; };
  var MER = '(?:\\s*(a\\.?m\\.?|p\\.?m\\.?|in the morning|in the afternoon|in the evening|tonight))?';
  var out = function (h, mi, a, b, me) { if (h == null || h > 23 || mi > 59) return null; return { h: h, m: mi, start: a, end: b, mer: mer(me) }; };
  // in 20 minutes / in an hour / in half an hour / 20 perc múlva / egy óra múlva / fél óra múlva
  if ((m = /\b(in\s+)(half an hour|an? hour and a half|(\d+|[a-z]+(?: five)?)\s*(minutes?|mins?|hours?|hrs?))\b/i.exec(t))) {
    var q = m[2].toLowerCase(), n = m[3] ? (/^\d+$/.test(m[3]) ? Number(m[3]) : SPOKEN_COUNT_[m[3].toLowerCase()]) : 0;
    var mins = q === 'half an hour' ? 30 : /hour and a half/.test(q) ? 90 : n ? (/^h/i.test(m[4]) ? n * 60 : n) : 0;
    if (mins) return { inMin: mins, start: m.index, end: m.index + m[0].length };
  }
  if ((m = new RegExp('\\b(fél óra|(\\d+|' + W + ')\\s*(perc|óra))\\s*múlva\\b', 'i').exec(t))) {
    var hn = m[1].toLowerCase() === 'fél óra' ? 30 : (/^\d+$/.test(m[2]) ? Number(m[2]) : SPOKEN_COUNT_[m[2].toLowerCase()]) * (/^ó/i.test(m[3]) ? 60 : 1);
    if (hn) return { inMin: hn, start: m.index, end: m.index + m[0].length };
  }
  // half past six / quarter past six / quarter to seven / ten past six / twenty to seven
  if ((m = new RegExp('\\b(?:at\\s+)?(half|quarter|\\d{1,2}|ten|five|twenty|twenty five)\\s+(past|after|to|till|before)\\s+(\\d{1,2}|' + W + ')' + MER, 'i').exec(t))) {
    var hh = hour(m[3]), mm = { half: 30, quarter: 15, ten: 10, five: 5, twenty: 20, 'twenty five': 25 }[m[1].toLowerCase()] || Number(m[1]);
    if (hh != null && !isNaN(mm)) { if (/^(to|till|before)$/i.test(m[2])) { hh = (hh + 23) % 24; mm = 60 - mm; } return out(hh, mm, m.index, m.index + m[0].length, m[4]); }
  }
  // Hungarian: fél hat (5:30), negyed hat (5:15), háromnegyed hat (5:45), with optional -kor
  if ((m = new RegExp('\\b(fél|negyed|háromnegyed)\\s+(' + W + '|\\d{1,2})(?:kor|ra|re)?\\b', 'i').exec(t)) && hour(m[2].replace(/(kor|ra|re)$/i, '')) != null) {
    var hb = hour(m[2].replace(/(kor|ra|re)$/i, '')), k = m[1].toLowerCase();
    return out((hb + 23) % 24, k === 'fél' ? 30 : k === 'negyed' ? 15 : 45, m.index, m.index + m[0].length, '');
  }
  // 5:15, 17.30, 6 o'clock, six o'clock, seven thirty, at six, at 6 pm
  if ((m = /\b(?:at\s+|@\s*|around\s+|about\s+)?(\d{1,2})[:.](\d{2})(?:\s*(?:órakor|kor))?(\s*(?:a\.?m\.?|p\.?m\.?))?/i.exec(t))) return out(Number(m[1]), Number(m[2]), m.index, m.index + m[0].length, m[3]);
  if ((m = new RegExp('\\b(?:at\\s+|around\\s+|about\\s+)?(\\d{1,2}|' + W + ")\\s*(o'?clock|o’clock)" + MER, 'i').exec(t)) && hour(m[1]) != null) return out(hour(m[1]), 0, m.index, m.index + m[0].length, m[3]);
  if ((m = new RegExp('\\b(?:at\\s+|around\\s+|about\\s+)(\\d{1,2}|' + W + ')(?:\\s+(fifteen|thirty|forty five|forty-five|forty|twenty|ten|fifty|oh five|\\d{2}))?' + MER + '\\b', 'i').exec(t)) && hour(m[1]) != null) {
    var mi2 = m[2] ? (/^\d+$/.test(m[2]) ? Number(m[2]) : m[2].toLowerCase() === 'oh five' ? 5 : SPOKEN_MIN_[m[2].toLowerCase().replace('-', ' ')]) : 0;
    return out(hour(m[1]), mi2 || 0, m.index, m.index + m[0].length, m[3]);
  }
  if ((m = /\b(\d{1,2})\s*(a\.?m\.?|p\.?m\.?)/i.exec(t))) return out(Number(m[1]), 0, m.index, m.index + m[0].length, m[2]);
  // Hungarian: hatkor, 6-kor, 6 órakor, hat órakor, este hatkor
  var reHu = new RegExp('\\b(?:(reggel|délelőtt|délután|este)\\s+)?(\\d{1,2}|' + W + ')(?:\\s*(?:óra)?kor|\\s*-\\s*kor|\\s+órakor)\\b', 'ig');
  while ((m = reHu.exec(t))) {
    var w2 = m[2].replace(/kor$/i, ''), hk = hour(w2) != null ? hour(w2) : hour(m[2]);
    if (hk != null) return out(hk, 0, m.index, m.index + m[0].length, m[1]);
  }
  return null;
}
/** Turn a spoken hour into a real time: "six" said at 17:00 means 18:00 today, said at 19:00 means 6:00 tomorrow. */
function spokenDue_(st, day, now, dayGiven) {
  if (st.inMin) return new Date(now.getTime() + st.inMin * 60000);
  var h = st.h;
  if (st.mer === 'pm' && h < 12) h += 12;
  if (st.mer === 'am' && h === 12) h = 0;
  var at = function (d, hh) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, st.m); };
  if (st.mer || h === 0 || h > 12) {
    var d1 = at(day, h);
    if (!dayGiven && d1 < now) d1 = at(addDays_(day, 1), h);
    return d1;
  }
  // 1-12 with no am/pm: the next time it comes round, skipping the small hours (0-5), which nobody means
  var cands = (h === 12 ? [12] : [h, h + 12]).filter(function (hh) { return hh >= 6; });
  if (dayGiven && !sameDay_(day, now)) return at(day, h <= 6 ? h + 12 : h);
  var best = null;
  [0, 1].forEach(function (k) { cands.forEach(function (hh) { var d = at(addDays_(startOfDay_(now), k), hh); if (d >= now && (!best || d < best)) best = d; }); });
  return best;
}

/** Work out what a spoken sentence means, without saving anything. */
function apiParseSpoken(text) {
  text = String(text || '').trim();
  if (!text) throw new Error('Nothing was heard. Try again or type it.');
  if (NOTE_LEAD_.test(text)) return { type: 'note', text: text.replace(NOTE_LEAD_, '') };
  var wantsReminder = SPOKEN_LEAD_.test(text);
  var clean = text.replace(SPOKEN_LEAD_, '');
  var now = new Date(), st = spokenTime_(clean);
  if (st) {
    var rest = (clean.slice(0, st.start) + ' ' + clean.slice(st.end)).replace(/\s+/g, ' ').trim();
    var dc = findDates(rest, now)[0], day = startOfDay_(now), given = false;
    if (dc) { day = startOfDay_(dc.start); given = true; rest = titleWithoutDate_(rest, dc) || rest; }
    var due2 = spokenDue_(st, day, now, given);
    var title2 = rest.replace(/^\s*(at|on|by|to)\s+/i, '').replace(/\s+(at|on|by|to|today|ma)\s*$/i, '').replace(/^\s*(today|ma)\s+/i, '').replace(/\s{2,}/g, ' ').trim() || clean;
    title2 = title2.charAt(0).toUpperCase() + title2.slice(1);
    return { type: 'reminder', title: title2, due: due2.toISOString(), past: due2 < now };
  }
  var c = findDates(clean, now, { looseTimes: true })[0];
  if (c) {
    var due = c.start;
    if (c.allDay) due = new Date(due.getFullYear(), due.getMonth(), due.getDate(), 9, 0);
    var title = (titleWithoutDate_(clean, c) || clean)
      .replace(/\s+(at|@|around|about|kb\.?|körül)?\s*\d{1,2}([:.]\d{2})?\s*(am|pm|a\.m\.|p\.m\.|órakor|kor)?\s*$/i, '')
      .replace(/^\s*(at|on|by)\s+/i, '').trim() || clean;
    title = title.charAt(0).toUpperCase() + title.slice(1);
    return { type: 'reminder', title: title, due: due.toISOString(), past: due < new Date() };
  }
  if (wantsReminder) {
    var t = clean.charAt(0).toUpperCase() + clean.slice(1);
    return { type: 'reminder', title: t, due: '', needsTime: true };
  }
  return { type: 'note', text: text };
}

    return apiParseSpoken;
  })();
function noteText(text) {
  try { const p = LocalParse(text); return p.type === 'note' ? p.text : text; } catch (e) { return text; }
}
// "every day", "every Monday", "minden nap", "minden kedden"...
const EVERY = [
  [/(^|\s)(every day|every (morning|evening)|minden ?nap|naponta)(?=[\s,.]|$)/i, 'daily'],
  [/(^|\s)(every weekday|(on )?weekdays|minden hétköznap|hétköznaponként)(?=[\s,.]|$)/i, 'weekdays'],
  [/(^|\s)(every week|minden héten|hetente)(?=[\s,.]|$)/i, 'weekly'],
  [/(^|\s)(every month|minden hónapban|havonta)(?=[\s,.]|$)/i, 'monthly'],
  [/(^|\s)(every year|minden évben|évente)(?=[\s,.]|$)/i, 'yearly'],
];
const EVERY_DAY = /(^|\s)(?:every|minden)\s+((?:mon|tues|wednes|thurs|fri|satur|sun)day|hétfőn?|kedden?|szerdán?|szerda|csütörtökön?|pénteken?|szombaton?|vasárnap)(?=[\s,.]|$)/i;
/** What the text says about time: { title, at, repeat }. `at` is null when it only says how often. */
function readTime(text) {
  let rest = text, repeat = '';
  const rule = EVERY.find((r) => r[0].test(text));
  if (EVERY_DAY.test(text)) { repeat = 'weekly'; rest = text.replace(EVERY_DAY, '$1$2'); }
  else if (rule) { repeat = rule[1]; rest = text.replace(rule[0], '$1'); }
  rest = rest.replace(/\s{2,}/g, ' ').trim();
  let p = null;
  // "at 8" for something daily means 8 in the morning, not the next 8 o'clock from now
  const daily = repeat === 'daily' || repeat === 'weekdays';
  try { p = LocalParse(daily && /\d/.test(rest) ? rest + ' tomorrow' : rest); } catch (e) { p = null; }
  if (!p || p.type !== 'reminder' || !p.due) return repeat && rest ? { title: rest.charAt(0).toUpperCase() + rest.slice(1), at: null, repeat } : null;
  let at = new Date(p.due).getTime();
  if (/every evening/i.test(text) && new Date(at).getHours() < 12) at += 12 * 60 * MIN;
  if (repeat) {
    const early = { repeat, at: atTimeOf(addDays(at, daily ? -1 : 0), at) };
    at = nextTime(early, Date.now());
  }
  return { title: p.title, at, repeat };
}

// ---------- panda (same drawing as the web app) ----------
function panda(expr) {
    var K = '#2b2830', W = '#ffffff', P = '#ff9cb5';
    // big glossy eye (no white ring, so it never stares)
    var eye = function (x, y) {
      return '<ellipse cx="' + x + '" cy="' + y + '" rx="5.6" ry="6.4" fill="#0b0b0f"/>' +
        '<circle cx="' + (x + 1.9) + '" cy="' + (y - 2.4) + '" r="2.3" fill="' + W + '"/>' +
        '<circle cx="' + (x - 2) + '" cy="' + (y + 2.4) + '" r="1.05" fill="' + W + '" opacity=".85"/>';
    };
    var smileEye = function (x, y) { return '<path d="M' + (x - 5) + ' ' + (y + 1.5) + ' q5 -6.5 10 0" stroke="' + W + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>'; };
    var shutEye = function (x, y) { return '<path d="M' + (x - 5) + ' ' + (y - 0.5) + ' q5 5 10 0" stroke="' + W + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>'; };
    var L = 36, R = 64, EY = 60; // eye centres
    var eyes, mouth, extra = '', cheeks = 0.7, brow = '';
    switch (expr) {
      case 'excited':
        eyes = smileEye(L, EY) + smileEye(R, EY);
        mouth = '<path d="M44.5 73 q5.5 8 11 0 z" fill="' + K + '"/><path d="M47 75.6 q3 2.6 6 0 q-3 2.4 -6 0z" fill="' + P + '"/>';
        extra = '<path d="M88 16 l1.8 4.4 4.4 1.8 -4.4 1.8 -1.8 4.4 -1.8 -4.4 -4.4 -1.8 4.4 -1.8z" fill="#ffd60a"/><path d="M10 34 l1.3 3.2 3.2 1.3 -3.2 1.3 -1.3 3.2 -1.3 -3.2 -3.2 -1.3 3.2 -1.3z" fill="#ffd60a"/>';
        cheeks = 0.95; break;
      case 'sleepy':
        eyes = shutEye(L, EY + 1) + shutEye(R, EY + 1);
        mouth = '<ellipse cx="50" cy="74.5" rx="2.2" ry="1.8" fill="' + K + '"/>';
        extra = '<text x="78" y="26" font-family="-apple-system,system-ui,sans-serif" font-weight="800" font-size="12" fill="#9d9df5">z</text><text x="87" y="16" font-family="-apple-system,system-ui,sans-serif" font-weight="800" font-size="8.5" fill="#9d9df5">z</text>';
        cheeks = 0.5; break;
      case 'worried':
        eyes = eye(L, EY + 1) + eye(R, EY + 1);
        brow = '<path d="M30 46.5 q5 -3.2 9.5 -0.6" stroke="' + K + '" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M60.5 45.9 q4.5 -2.6 9.5 0.6" stroke="' + K + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
        mouth = '<path d="M46.5 75 q3.5 -2.6 7 0" stroke="' + K + '" stroke-width="2.1" fill="none" stroke-linecap="round"/>';
        extra = '<path d="M83 50 q3.6 5.4 0 8 q-3.6 -2.6 0 -8z" fill="#7fd8ff"/>';
        cheeks = 0.55; break;
      case 'proud':
        eyes = eye(L, EY) + smileEye(R, EY);
        mouth = '<path d="M44 71.5 q6 7 12 0" stroke="' + K + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
        extra = '<path d="M86 13 l2.4 5 5.4.8 -3.9 3.8 .9 5.4 -4.8 -2.6 -4.8 2.6 .9 -5.4 -3.9 -3.8 5.4 -.8z" fill="#ffd60a"/>';
        cheeks = 0.9; break;
      default: // happy
        eyes = eye(L, EY) + eye(R, EY);
        mouth = '<path d="M45.5 72 q2.25 2.6 4.5 0 q2.25 2.6 4.5 0" stroke="' + K + '" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      // ears: small and round, set wide
      '<circle cx="22" cy="24" r="11" fill="' + K + '"/><circle cx="78" cy="24" r="11" fill="' + K + '"/>' +
      '<circle cx="23" cy="25" r="5" fill="#4a3f47"/><circle cx="77" cy="25" r="5" fill="#4a3f47"/>' +
      // head: wide and soft
      '<circle cx="50" cy="56" r="40" fill="' + W + '"/>' +
      '<ellipse cx="50" cy="66" rx="33" ry="26" fill="#f7f6fa"/>' +
      '<circle cx="50" cy="56" r="40" fill="none" stroke="rgba(0,0,0,.07)" stroke-width="1.2"/>' +
      // soft droopy eye patches (teardrop, tilted outwards and down)
      '<path d="M' + (L + 7) + ' ' + (EY - 8) + ' C' + (L + 11) + ' ' + (EY + 2) + ' ' + (L + 4) + ' ' + (EY + 12) + ' ' + (L - 5) + ' ' + (EY + 10) + ' C' + (L - 12) + ' ' + (EY + 8) + ' ' + (L - 10) + ' ' + (EY - 4) + ' ' + (L - 4) + ' ' + (EY - 9) + ' C' + (L - 1) + ' ' + (EY - 11) + ' ' + (L + 4) + ' ' + (EY - 11) + ' ' + (L + 7) + ' ' + (EY - 8) + 'z" fill="' + K + '"/>' +
      '<path d="M' + (R - 7) + ' ' + (EY - 8) + ' C' + (R - 11) + ' ' + (EY + 2) + ' ' + (R - 4) + ' ' + (EY + 12) + ' ' + (R + 5) + ' ' + (EY + 10) + ' C' + (R + 12) + ' ' + (EY + 8) + ' ' + (R + 10) + ' ' + (EY - 4) + ' ' + (R + 4) + ' ' + (EY - 9) + ' C' + (R + 1) + ' ' + (EY - 11) + ' ' + (R - 4) + ' ' + (EY - 11) + ' ' + (R - 7) + ' ' + (EY - 8) + 'z" fill="' + K + '"/>' +
      brow + eyes +
      '<ellipse cx="24" cy="73" rx="6.5" ry="4" fill="' + P + '" opacity="' + cheeks + '"/><ellipse cx="76" cy="73" rx="6.5" ry="4" fill="' + P + '" opacity="' + cheeks + '"/>' +
      // tiny round nose with a shine
      '<ellipse cx="50" cy="67.6" rx="3.6" ry="2.6" fill="' + K + '"/><ellipse cx="49" cy="66.8" rx="1.2" ry=".7" fill="' + W + '" opacity=".6"/>' +
      mouth + extra + '</svg>';
  }
function Panda({ mood, size = 56 }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return undefined;
    const go = (toValue) => Animated.timing(v, { toValue, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const t = Animated.loop(Animated.sequence([go(1), go(0)]));
    t.start();
    return () => t.stop();
  }, []);
  const move = [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-3deg'] }) }];
  return <Pop on={mood}><Animated.View style={{ transform: move }}><SvgXml xml={panda(mood).replace(/ aria-hidden="true"/, '')} width={size} height={size} /></Animated.View></Pop>;
}

// ---------- movement ----------
let still = false; // the iPhone's "Reduce Motion" setting
const ms = (n) => (still ? 0 : n);
const slideTo = (v, toValue, duration = 220) => Animated.timing(v, { toValue, duration: ms(duration), easing: Easing.out(Easing.cubic), useNativeDriver: true });
const springTo = (v, toValue) => (still ? slideTo(v, toValue) : Animated.spring(v, { toValue, speed: 16, bounciness: 9, useNativeDriver: true }));
// Never call this while a sheet is closing: iOS can leave the sheet's window behind.
const smooth = () => { if (NATIVE && !still) LayoutAnimation.configureNext(LayoutAnimation.create(240, 'easeInEaseOut', 'opacity')); };
/** Fades and slides in when it first shows; `i` makes a list arrive one after another. */
function Appear({ i = 0, children, style }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { const t = Animated.sequence([Animated.delay(ms(Math.min(i, 8) * 45)), slideTo(v, 1, 280)]); t.start(); return () => t.stop(); }, []);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>{children}</Animated.View>;
}
/** A button that shrinks a little under the finger. */
function Press({ style, children, disabled, onPress, box, ...rest }) {
  const v = useRef(new Animated.Value(1)).current;
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={box} onPressIn={() => slideTo(v, 0.95, 90).start()} onPressOut={() => springTo(v, 1).start()} {...rest}>
      <Animated.View style={[style, { transform: [{ scale: v }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
/** Pops when `on` changes. */
function Pop({ on, children, style }) {
  const v = useRef(new Animated.Value(1)).current, first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } if (!still) { v.setValue(0.6); springTo(v, 1).start(); } }, [on]);
  return <Animated.View style={[style, { transform: [{ scale: v }] }]}>{children}</Animated.View>;
}
function Bar({ part }) {
  const v = useRef(new Animated.Value(part)).current;
  useEffect(() => { Animated.timing(v, { toValue: part, duration: ms(600), easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [part]);
  return <View style={s.track}><Animated.View style={[s.fill, { width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} /></View>;
}

// ---------- phone things ----------
let vibrate = true;
const buzz = () => { if (NATIVE && vibrate) Haptics.selectionAsync().catch(() => {}); };
const cheer = () => { if (NATIVE && vibrate) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };
if (NATIVE) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}
async function askToNotify() {
  if (!NATIVE) return true;
  const now = await Notifications.getPermissionsAsync();
  if (now.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}
/** Everything that should still ring, soonest first. iPhones keep at most 64 waiting. */
function alarmsFor(db, now) {
  const out = [];
  expand(db.items, now, addDays(now, 30)).forEach((x) => {
    if (x.done || x.allDay) return;
    const at = x.type === 'event' ? x.at - db.set.lead * MIN : x.at;
    if (at > now) out.push({ id: x.id, at, kind: x.type, title: x.title, body: x.type === 'event' ? 'Starts at ' + hm(x.at) : 'Reminder · ' + hm(x.at) });
  });
  const f = db.focus;
  if (f && f.limit && !f.pausedAt) {
    const at = f.startedAt + f.pausedMs + f.limit;
    if (at > now) out.push({ id: 'focus', at, title: 'Focus time is up', body: f.title });
  }
  // the next week of briefings and wrap-ups, written from what is planned right now
  [['brief', db.set.briefAt], ['wrap', db.set.wrapAt]].forEach(([k, mins]) => {
    if (!db.set[k]) return;
    for (let i = 0; i < 7; i++) {
      const day = addDays(now, i), at = new Date(day).setHours(Math.floor(mins / 60), mins % 60, 0, 0);
      if (at <= now) continue;
      const about = k === 'brief' ? day : addDays(day, 1);
      const list = onDate(db.items, about).filter((x) => !x.done).sort((a, b) => a.at - b.at), first = list.find((x) => !x.allDay);
      const word = k === 'brief' ? 'today' : 'tomorrow';
      out.push({ id: k + i, at, title: k === 'brief' ? 'Your day' : 'Evening wrap-up',
        body: list.length ? list.length + (list.length === 1 ? ' thing ' : ' things ') + word + (first ? '. First: ' + first.title + ' at ' + hm(first.at) : '') + '.' : 'Nothing planned ' + word + '.' });
    }
  });
  out.sort((a, b) => a.at - b.at);
  if (!db.items.some((x) => x.repeat) && out.length <= 60) return out;
  // repeating items never end but the iPhone's list does, so the last one asks to open the app, which refills it
  const first = out.slice(0, 59), end = first[first.length - 1];
  return end ? [...first, { id: 'refill', at: end.at + MIN, title: 'Open My day', body: 'So your next reminders can keep ringing.' }] : first;
}
if (NATIVE) {
  Notifications.setNotificationCategoryAsync('reminder', [
    { identifier: 'done', buttonTitle: 'Done', options: { opensAppToForeground: false } },
    { identifier: 'snooze', buttonTitle: 'In 15 min', options: { opensAppToForeground: false } },
  ]).catch(() => {});
}
let alarmQueue = Promise.resolve();
function syncAlarms(db) {
  if (!NATIVE) return;
  alarmQueue = alarmQueue.then(async () => {
    if (!(await Notifications.getPermissionsAsync()).granted) return;
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const a of alarmsFor(db, Date.now())) {
      await Notifications.scheduleNotificationAsync({
        identifier: a.id,
        content: { title: a.title, body: a.body, sound: true, data: { item: a.kind ? a.id : '' }, ...(a.kind === 'reminder' ? { categoryIdentifier: 'reminder' } : {}) },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(a.at) },
      });
    }
  }).catch(() => {});
}

// ---------- focus ----------
const PEP = ['One thing at a time. You are doing it.', 'Messy progress still counts.', 'I am right here with you.', 'Just the next small step.', 'Slow is fine.', 'Look at you go.'];
var STEP_KITS = [
    [/stud|learn|homework|exam|test|revise|read|tanul|házi|vizsga|olvas|dolgozat|zh\b/i, ['Clear the desk and put the phone face down', 'Open the book or notes at the right page', 'Read one page or one section', 'Write down 3 key points from it', 'Test yourself on those 3 points']],
    [/clean|tidy|wash|dish|laundry|vacuum|takarít|rendet|mosogat|mosás|porszív|pakol/i, ['Put on some music', 'Pick up 10 things and put them away', 'Clear one surface completely', 'Wipe it down', 'Take out the trash']],
    [/e-?mail|write|message|reply|letter|text\b|ír|levél|üzenet|válaszol|email/i, ['Open a blank draft', 'Write one rough sentence saying what you need', 'Add the details, messy is fine', 'Read it once and fix the obvious bits', 'Send it']],
    [/call|phone|ring|appointment|book a|hív|telefon|időpont/i, ['Find the number', 'Write down the one thing you need to ask', 'Dial', 'Write down what they said']],
    [/pay|bill|tax|invoice|bank|subscription|számla|fizet|adó|utal|befizet/i, ['Find the bill or log in', 'Check the amount and the due date', 'Make the payment', 'Save the receipt']],
    [/shop|buy|grocer|order|vásárol|bevásárl|vesz|rendel|ajándék|present|gift/i, ['Write a short list', 'Check what you already have', 'Pick the shop or site', 'Get it done']],
    [/project|essay|report|presentation|slides|code|build|design|plan|projekt|esszé|beszámoló|prezentáció|program|terv/i, ['Write the goal in one sentence', 'List the 3 main parts', 'Make the roughest possible version of part 1', 'Improve part 1 for 10 minutes', 'Write down what comes next']],
    [/gym|workout|run\b|running|exercise|train|walk|edz|fut|sport|tornáz|séta/i, ['Put on your workout clothes', 'Fill a water bottle', 'Warm up for 5 minutes', 'Do the main part', 'Stretch for 2 minutes']],
    [/cook|meal|dinner|lunch|breakfast|bake|főz|vacsor|ebéd|reggeli|süt/i, ['Pick what to make', 'Get the ingredients out', 'Prep everything', 'Cook it', 'Clean as you go']]
  ];
function stepsFor(title) {
  const kit = STEP_KITS.find((k) => k[0].test(title));
  return kit ? kit[1] : ['Get what you need in front of you', 'Do the smallest first piece', 'Keep going for 5 minutes', 'Check what is left'];
}
const elapsed = (f, now) => Math.max(0, (f.pausedAt || now) - f.startedAt - f.pausedMs);
function clock(ms) {
  const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60);
}

// ---------- small building blocks ----------
function Btn({ label, onPress, kind = 'grey', flex, disabled }) {
  const bg = kind === 'blue' ? C.blue : kind === 'red' ? C.red + '22' : C.raise;
  return (
    <Press disabled={disabled} onPress={onPress} box={flex && { flex: 1 }} style={[s.btn, { backgroundColor: bg, opacity: disabled ? 0.4 : 1 }]}>
      <Text numberOfLines={1} style={[s.btnT, { color: kind === 'blue' ? C.onBlue : kind === 'red' ? C.red : C.text }]}>{label}</Text>
    </Press>
  );
}
function Chip({ label, on, onPress, color = C.blue }) {
  return (
    <Press accessibilityState={{ selected: !!on }} onPress={() => { buzz(); onPress(); }} style={[s.chip, on && { backgroundColor: color }]}>
      <Text style={[s.chipT, on && { color: color === C.orange ? C.onOrange : C.onBlue }]}>{label}</Text>
    </Press>
  );
}
function IconBtn({ name, label, onPress, color = C.blue }) {
  return <Press accessibilityLabel={label} hitSlop={6} onPress={onPress} style={s.icon}><Ionicons name={name} size={22} color={color} /></Press>;
}
function Head({ title, children }) {
  return <View style={s.head}><Text style={s.h1} numberOfLines={1}>{title}</Text>{children}</View>;
}
/** Slides up, follows the finger down. `onAction` returns what to do once it has closed, or nothing to stay open. */
function Sheet({ title, onClose, action, onAction, left = 'Cancel', children }) {
  const inset = useSafeAreaInsets(), { height } = useWindowDimensions();
  const v = useRef(new Animated.Value(height)).current, leaving = useRef(false);
  useEffect(() => { (still ? slideTo(v, 0) : Animated.spring(v, { toValue: 0, speed: 14, bounciness: 3, useNativeDriver: true })).start(); }, []);
  const out = (then) => {
    if (leaving.current) return;
    leaving.current = true;
    Keyboard.dismiss();
    slideTo(v, height, 230).start(() => { onClose(); if (then) then(); });
  };
  const latest = useRef(out);
  latest.current = out;
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (e, g) => g.dy > 6 && g.dy > Math.abs(g.dx),
    onPanResponderMove: (e, g) => v.setValue(Math.max(0, g.dy)),
    onPanResponderRelease: (e, g) => { if (g.dy > 110 || g.vy > 0.9) latest.current(); else springTo(v, 0).start(); },
    onPanResponderTerminate: () => springTo(v, 0).start(),
  })).current;
  return (
    <Modal transparent visible animationType="none" onRequestClose={() => out()}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000000a0', opacity: v.interpolate({ inputRange: [0, height], outputRange: [1, 0], extrapolate: 'clamp' }) }]}>
          <Pressable accessibilityLabel="Close" style={{ flex: 1 }} onPress={() => out()} />
        </Animated.View>
        <Animated.View style={[s.sheet, { paddingBottom: inset.bottom + 16, maxHeight: '88%', transform: [{ translateY: v }] }]}>
          <View {...pan.panHandlers}>
            <View style={s.grab} />
            <View style={s.sheetHead}>
              <Pressable accessibilityRole="button" onPress={() => out()} hitSlop={10} style={{ minWidth: 60 }}><Text style={s.link}>{left}</Text></Pressable>
              <Text style={s.sheetT}>{title}</Text>
              <Pressable accessibilityRole="button" disabled={!action} onPress={() => { const then = onAction(); if (then) out(then); }} hitSlop={10} style={{ minWidth: 60, alignItems: 'flex-end' }}>
                <Text style={[s.link, { fontWeight: '700' }]}>{action || ''}</Text>
              </Pressable>
            </View>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">{children(out)}</ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
function When({ value, onPick, mode = 'datetime', label }) {
  if (!NATIVE) return <Text style={s.dim}>{mode === 'time' ? hm(value) : dayLabel(value) + ' ' + hm(value)}</Text>;
  return (
    <DateTimePicker accessibilityLabel={label} value={new Date(value)} mode={mode} display="compact" themeVariant={C.dark ? 'dark' : 'light'} locale="en_GB"
      onChange={(e, d) => { if (d) { const x = new Date(d); x.setSeconds(0, 0); onPick(x.getTime()); } }} />
  );
}

// ---------- add or change a reminder or event ----------
const PAST = 'That time has already passed. Pick a later one.';
function quickTimes() {
  const n = new Date(), hour = new Date(n.getTime() + 60 * MIN);
  hour.setMinutes(Math.ceil(hour.getMinutes() / 5) * 5, 0, 0);
  const eve = new Date(n.getFullYear(), n.getMonth(), n.getDate(), 19, 0);
  const t = addDays(n, 1);
  t.setHours(9);
  return [['In 1 hour', hour.getTime()]].concat(eve > n ? [['This evening', eve.getTime()]] : [], [['Tomorrow 9:00', t.getTime()]]);
}
function ItemSheet({ item, onClose, onSave, onDelete }) {
  const isNew = !item.id, event = item.type === 'event', series = !!item.key;
  const [often, setOften] = useState(isNew ? null : item.repeat || '');
  const [ask, setAsk] = useState(null); // a repeating item: only this day, or all of them?
  const [title, setTitle] = useState(item.title || '');
  const [at, setAt] = useState(item.at);
  const [len, setLen] = useState(item.end ? Math.max(15, Math.round((item.end - item.at) / MIN)) : 60);
  const [allDay, setAllDay] = useState(!!item.allDay);
  const [place, setPlace] = useState(item.place || '');
  const [touched, setTouched] = useState(!isNew);
  const [error, setError] = useState('');
  const found = touched ? null : readTime(title);
  const when = (found && found.at) || at, repeat = often !== null ? often : (found && found.repeat) || '';
  const pick = (t) => { if (found) { setTitle(found.title); if (often === null) setOften(found.repeat); } setTouched(true); setAt(t); setError(''); };
  function save() {
    const name = (found && found.title ? found.title : title).trim();
    if (!name) { setError(event ? 'Give the event a name first.' : 'Write what to remind you about first.'); return null; }
    if (!event && !repeat && when <= Date.now() && (isNew || when !== item.at)) { setError(PAST); return null; }
    let start = allDay && event ? dayStart(when).getTime() : when;
    if (repeat && (isNew || !series)) start = nextTime({ repeat, at: start }, event || !isNew ? start - 1 : Math.max(start - 1, Date.now()));
    const x = {
      ...item, title: name, at: start, repeat,
      ...(event ? { allDay, place: place.trim(), end: allDay ? addDays(start, 1).getTime() : start + len * MIN } : {}),
    };
    if (series) { Keyboard.dismiss(); setAsk({ word: 'Change', one: () => onSave(x, false), all: () => onSave(x, true) }); return null; }
    return () => onSave(x);
  }
  if (ask) {
    return (
      <Sheet title={ask.word + ' repeating ' + item.type} onClose={onClose}>{(out) => (
        <Appear style={{ gap: 10 }}>
          <Text style={s.hint}>“{item.title}” repeats. What do you want to {ask.word.toLowerCase()}?</Text>
          <Btn label={'Only ' + dayLabel(item.at).replace(/^T|^Y/, (c) => (/^(To|Ye)/.test(dayLabel(item.at)) ? c.toLowerCase() : c))} kind={ask.word === 'Delete' ? 'red' : 'blue'} onPress={() => out(ask.one)} />
          <Btn label="All of them" kind={ask.word === 'Delete' ? 'red' : 'grey'} onPress={() => out(ask.all)} />
        </Appear>
      )}</Sheet>
    );
  }
  return (
    <Sheet title={(isNew ? 'New ' : 'Edit ') + item.type} action={isNew ? 'Add' : 'Save'} onClose={onClose} onAction={save}>{(out) => <>
      <TextInput style={s.input} value={title} onChangeText={(t) => { setTitle(t); setError(''); }} autoFocus={isNew} placeholderTextColor={C.dim}
        placeholder={event ? 'Football practice Friday 16:00' : 'Call mum tomorrow at 17:00'} returnKeyType="done" keyboardAppearance={C.dark ? 'dark' : 'light'} onSubmitEditing={() => { const then = save(); if (then) out(then); }} maxLength={200} />
      {found ? <Text style={s.hint}>{found.at ? 'Time found: ' + dayLabel(found.at) + ' ' + hm(found.at) + '. ' : ''}Saved as “{found.title}”.</Text> : null}
      {!event ? <View style={s.wrap}>{quickTimes().map(([l, t]) => <Chip key={l} label={l} on={when === t} onPress={() => pick(t)} />)}</View> : null}
      {event ? (
        <View style={s.row}><Text style={s.rowT}>All day</Text><Switch accessibilityLabel="All day" value={allDay} onValueChange={setAllDay} trackColor={{ true: C.blue }} /></View>
      ) : null}
      <View style={s.row}>
        <Text style={s.rowT}>When</Text>
        <When label="When" value={when} onPick={pick} mode={allDay && event ? 'date' : 'datetime'} />
      </View>
      <Text style={[s.sec, { marginTop: 0 }]}>Repeat</Text>
      <View style={s.wrap}>{REPEATS.map(([k, l]) => <Chip key={k} label={l} on={repeat === k} onPress={() => { setOften(k); setError(''); }} />)}</View>
      {event && !allDay ? (
        <View style={s.wrap}>{[...new Set([30, 60, 90, 120, len])].sort((a, b) => a - b).map((m) => (
          <Chip key={m} label={m % 60 ? (m > 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min') : m / 60 + ' h'} on={len === m} onPress={() => setLen(m)} />
        ))}</View>
      ) : null}
      {event ? <TextInput style={[s.input, { fontSize: 16 }]} value={place} onChangeText={setPlace} placeholder="Place (optional)" placeholderTextColor={C.dim} maxLength={120} /> : null}
      {error ? <Text accessibilityRole="alert" style={[s.hint, { color: C.red }]}>{error}</Text> : null}
      {!isNew ? <View style={{ marginTop: 10 }}><Btn label={'Delete ' + item.type} kind="red" onPress={() => { if (series) setAsk({ word: 'Delete', one: () => onDelete(item, false), all: () => onDelete(item, true) }); else out(() => onDelete(item)); }} /></View> : null}
    </>}</Sheet>
  );
}
function NoteSheet({ note, onClose, onSave, onDelete }) {
  const [text, setText] = useState(note.text || '');
  return (
    <Sheet title={note.id ? 'Edit note' : 'New note'} action="Save" onClose={onClose} onAction={() => () => { if (text.trim()) onSave({ ...note, text: text.trim() }); }}>{(out) => <>
      <TextInput style={[s.input, { minHeight: 160, fontSize: 17, textAlignVertical: 'top' }]} multiline autoFocus={!note.id} value={text} onChangeText={setText} placeholder="Write anything" placeholderTextColor={C.dim} />
      {note.id ? <Btn label="Delete note" kind="red" onPress={() => out(() => onDelete(note))} /> : null}
    </>}</Sheet>
  );
}

// ---------- say it ----------
// Expo Go has no speech recognition of its own, so the talking goes through the iPhone keyboard's microphone.
function SaySheet({ onClose, onItem, onNote }) {
  const [text, setText] = useState('');
  const [picked, setPicked] = useState(null);
  const [error, setError] = useState('');
  const found = readTime(text), when = picked || (found && found.at), repeat = (found && found.repeat) || '', said = ((found && found.title) || text).trim(), name = said.charAt(0).toUpperCase() + said.slice(1);
  const change = (t) => { setText(t); setError(''); };
  function item(type) {
    if (!name) { setError('Say or type something first.'); return null; }
    if (!when) { setError('I did not hear a time. Pick one below, or save it as a note.'); return null; }
    if (when <= Date.now()) { setError(PAST); return null; }
    return () => onItem({ type, title: name, repeat, at: repeat ? nextTime({ repeat, at: when }, when - 1) : when, ...(type === 'event' ? { end: when + 60 * MIN, allDay: false, place: '' } : {}) });
  }
  return (
    <Sheet title="Say it" onClose={onClose}>{(out) => <>
      <View style={s.sayTip}><View style={s.sayMic}><Ionicons name="mic" size={26} color={C.onOrange} /></View>
        <Text style={[s.body, { flex: 1 }]}>Tap the microphone on your keyboard and talk. I will work out the time.</Text></View>
      <TextInput style={[s.input, { minHeight: 84, fontSize: 20, textAlignVertical: 'top' }]} multiline autoFocus value={text} onChangeText={change} keyboardAppearance={C.dark ? 'dark' : 'light'}
        placeholder="Buy bread tomorrow at 9" placeholderTextColor={C.dim} maxLength={500} />
      {text.trim() ? (
        <Appear style={[s.card, { padding: 14, marginBottom: 14 }]}>
          <Text style={s.itemT}>{name}</Text>
          <Text style={[s.dim, { marginTop: 3 }]}>{[when ? dayLabel(when) + ' at ' + hm(when) : 'No time heard yet', repeat && REPEATS.find((r) => r[0] === repeat)[1].toLowerCase()].filter(Boolean).join(' · ')}</Text>
        </Appear>
      ) : null}
      {text.trim() ? <View style={s.wrap}>{quickTimes().map(([l, t]) => <Chip key={l} label={l} on={when === t} onPress={() => { setPicked(t); setError(''); }} />)}</View> : null}
      {when && text.trim() ? <View style={s.row}><Text style={s.rowT}>When</Text><When label="When" value={when} onPick={(t) => { setPicked(t); setError(''); }} /></View> : null}
      {error ? <Text accessibilityRole="alert" style={[s.hint, { color: C.red }]}>{error}</Text> : null}
      <Btn label="Save reminder" kind="blue" onPress={() => { const then = item('reminder'); if (then) out(then); }} />
      <View style={[s.acts, { marginTop: 8, marginBottom: 0 }]}>
        <Btn flex label="Save as event" onPress={() => { const then = item('event'); if (then) out(then); }} />
        <Btn flex label="Save as note" onPress={() => { if (text.trim()) out(() => onNote({ text: noteText(text.trim()) })); else setError('Say or type something first.'); }} />
      </View>
    </>}</Sheet>
  );
}

// ---------- options ----------
function Row({ label, children }) { return <View style={s.row}><Text style={[s.rowT, { flex: 1 }]}>{label}</Text>{children}</View>; }
const LEADS = [[0, 'At the time'], [5, '5 min'], [10, '10 min'], [30, '30 min'], [60, '1 h']];
function OptionsSheet({ set, onChange, onClose, onErase }) {
  const [allowed, setAllowed] = useState(null);
  const [msg, setMsg] = useState('');
  const look = () => { if (NATIVE) Notifications.getPermissionsAsync().then((p) => setAllowed(p.granted)).catch(() => {}); };
  useEffect(() => { look(); const a = AppState.addEventListener('change', (st) => { if (st === 'active') look(); }); return () => a.remove(); }, []);
  const allow = async () => { const ok = await askToNotify().catch(() => false); setAllowed(ok); return ok; };
  async function turnOn() { if (await allow()) onChange({}); else Linking.openSettings().catch(() => {}); }
  async function test() {
    if (!NATIVE || !(await allow())) return setMsg('Notifications are off, so nothing can ring yet.');
    try {
      await Notifications.scheduleNotificationAsync({ content: { title: 'My day', body: 'Notifications work.', sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5 } });
      return setMsg('Sent. It arrives in 5 seconds.');
    } catch (e) { return setMsg('The test could not be sent.'); }
  }
  const daily = (k, label) => (
    <Row label={label}>
      {set[k] ? <When label={label + ' time'} mode="time" value={new Date().setHours(Math.floor(set[k + 'At'] / 60), set[k + 'At'] % 60, 0, 0)} onPick={(t) => { const d = new Date(t); onChange({ [k + 'At']: d.getHours() * 60 + d.getMinutes() }); }} /> : null}
      <Switch accessibilityLabel={label} value={set[k]} trackColor={{ true: C.blue }} onValueChange={(on) => { onChange({ [k]: on }); if (on) allow().then((ok) => { if (ok) onChange({}); }).catch(() => {}); }} style={{ marginLeft: 10 }} />
    </Row>
  );
  return (
    <Sheet title="Options" left="Close" onClose={onClose}>{(out) => <>
      <Text style={s.sec}>Your name</Text>
      <TextInput style={[s.input, { fontSize: 17 }]} value={set.name} onChangeText={(name) => onChange({ name })} placeholder="For the greeting" placeholderTextColor={C.dim} keyboardAppearance={C.dark ? 'dark' : 'light'} maxLength={30} autoCorrect={false} />
      <Text style={s.sec}>Look</Text>
      <View style={s.wrap}>{[['auto', 'Auto'], ['dark', 'Dark'], ['light', 'Light']].map(([k, l]) => <Chip key={k} label={l} on={set.look === k} onPress={() => onChange({ look: k })} />)}</View>
      <View style={s.themes}>{Object.keys(THEMES).map((k) => {
        const t = THEMES[k], on = set.look === k;
        return (
          <Press key={k} accessibilityLabel={t.name + ' theme'} accessibilityState={{ selected: on }} box={{ width: '31.5%' }} onPress={() => { buzz(); onChange({ look: k }); }} style={[s.theme, { backgroundColor: t.bg }, on && { borderColor: C.blue }]}>
            <View style={{ flexDirection: 'row', gap: 5 }}>{[t.blue, t.orange, t.card].map((c) => <View key={c} style={[s.swatch, { backgroundColor: c, borderColor: t.line }]} />)}</View>
            <Text numberOfLines={1} style={{ color: t.text, fontSize: 14, fontWeight: '600' }}>{t.name}</Text>
          </Press>
        );
      })}</View>
      <Text style={s.sec}>Notify me before events</Text>
      <View style={s.wrap}>{LEADS.map(([m, l]) => <Chip key={m} label={l} on={set.lead === m} onPress={() => onChange({ lead: m })} />)}</View>
      <Text style={s.sec}>Notifications</Text>
      {allowed === false ? <View style={{ marginBottom: 10 }}><Btn label="Turn on notifications" kind="blue" onPress={turnOn} /></View> : null}
      {daily('brief', 'Morning briefing')}
      {daily('wrap', 'Evening wrap-up')}
      <Btn label="Send a test" onPress={test} />
      {msg ? <Text style={[s.hint, { marginTop: 10, marginBottom: 0 }]}>{msg}</Text> : null}
      <Text style={s.sec}>Touch</Text>
      <Row label="Vibrate on taps"><Switch accessibilityLabel="Vibrate on taps" value={set.haptics} trackColor={{ true: C.blue }} onValueChange={(haptics) => onChange({ haptics })} /></Row>
      <Text style={s.sec}>Your data</Text>
      <Text style={s.hint}>Everything is stored only on this device.</Text>
      <Btn label="Erase everything" kind="red" onPress={() => Alert.alert('Erase everything?', 'This deletes all reminders, events, notes and XP on this device. It cannot be undone.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Erase', style: 'destructive', onPress: () => out(onErase) }])} />
    </>}</Sheet>
  );
}

// ---------- one reminder or event in a list ----------
function ItemCard({ x, now, onToggle, onOpen, onFix }) {
  const late = x.type === 'reminder' && !x.done && x.at < now;
  const live = x.type === 'event' && !x.allDay && !x.done && x.at <= now && x.end > now;
  const over = x.type === 'event' && x.end <= now;
  const sub = x.done ? 'Done' : late ? 'Missed, you can still finish it' : x.type === 'event'
    ? [x.allDay ? '' : live ? 'Now, until ' + hm(x.end) : 'Until ' + hm(x.end), x.place].filter(Boolean).join(' · ') : 'Reminder · +' + XP.reminder + ' XP';
  return (
    <View style={s.line}>
      <Text style={s.time}>{x.allDay ? 'All day' : hm(x.at)}</Text>
      <Press accessibilityLabel={'Edit ' + x.title} onPress={() => onOpen(x)} box={{ flex: 1 }}
        style={[s.card, s.item, late && { borderColor: C.orange, borderWidth: 2 }, live && { borderColor: C.blue, borderWidth: 2 }, (x.done || over) && { opacity: 0.5 }]}>
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!x.done }} accessibilityLabel={(x.done ? 'Undo ' : 'Finish ') + x.title} hitSlop={10} onPress={() => onToggle(x)}
        >
          <Pop on={!!x.done} style={[s.check, { borderColor: x.done ? C.green : x.type === 'event' ? C.blue : C.red }, x.done && { backgroundColor: C.green }]}>
            {x.done ? <Ionicons name="checkmark" size={16} color={C.dark ? '#000000' : '#ffffff'} /> : null}
          </Pop>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[s.itemT, x.done && { textDecorationLine: 'line-through' }]}>{x.title}</Text>
          {sub || x.repeat ? <Text style={[s.dim, live && { color: C.blue }]}>{x.repeat ? <Ionicons name="repeat" size={13} color={live ? C.blue : C.dim} /> : null}{x.repeat ? ' ' : ''}{sub}</Text> : null}
          {late ? <View style={s.fixes}>{fixes(x, now).map(([l, how]) => <Chip key={l} label={l} onPress={() => onFix(x, how)} />)}</View> : null}
        </View>
      </Press>
    </View>
  );
}
/** One-tap ways out of a missed reminder. */
function fixes(x, now) {
  const eve = new Date(now).setHours(19, 0, 0, 0), t = addDays(now, 1);
  return [['In 15 min', () => Date.now() + 15 * MIN]].concat(eve > now + 30 * MIN ? [['Tonight', () => eve]] : [], [x.key ? ['Skip today', null] : ['Tomorrow', () => atTimeOf(t, x.at)]]);
}
function DayList({ db, day, now, ...rest }) {
  const list = onDate(db.items, day).sort((a, b) => (b.allDay ? 1 : 0) - (a.allDay ? 1 : 0) || a.at - b.at);
  if (!list.length) return <Appear key={'empty' + day}><Text style={s.empty}>Nothing planned. Tap + to add something.</Text></Appear>;
  const line = sameDay(day, now) ? list.findIndex((x) => !x.allDay && x.at > now) : -1;
  return list.map((x, i) => (
    <Appear key={x.id + dayStart(day).getTime()} i={i}>
      {i === line ? <View style={s.now}><Text style={s.nowT}>{hm(now)}</Text><View style={s.nowDot} /><View style={s.nowLine} /></View> : null}
      <ItemCard x={x} now={now} {...rest} />
    </Appear>
  ));
}

// ---------- screens ----------
function Home({ db, now, day, setDay, go, options, ...rest }) {
  const week = monday(day), today = onDate(db.items, now), span = expand(db.items, week, addDays(week, 7));
  const open = today.filter((x) => !x.done && (x.type === 'reminder' || x.end > now));
  const missed = lateOnes(db.items, now);
  const older = missed.filter((x) => !sameDay(x.at, now)).sort((a, b) => a.at - b.at);
  const next = open.filter((x) => !x.allDay && x.at > now).sort((a, b) => a.at - b.at)[0];
  const done = today.filter((x) => x.done).length, hr = new Date(now).getHours();
  const mood = missed.length ? 'worried' : done && !open.length ? 'excited' : hr >= 21 || hr < 6 ? 'sleepy' : done >= 3 ? 'proud' : 'happy';
  const hello = hr < 5 ? 'Still up?' : hr < 12 ? 'Morning!' : hr < 18 ? 'Hey!' : 'Evening!';
  const say = hello + ' ' + (open.length ? open.length + (open.length === 1 ? ' thing' : ' things') + ' today, one at a time.' : done ? 'Everything for today is done.' : 'Nothing planned today.') +
    (next ? ' Up next: ' + next.title + ' at ' + hm(next.at) + '.' : '') +
    (missed.length ? (missed.length === 1 ? ' One reminder' : ' ' + missed.length + ' reminders') + ' slipped past, you can still finish ' + (missed.length === 1 ? 'it.' : 'them.') : '');
  return (
    <>
      <Head title={db.set.name.trim() ? 'Hi ' + db.set.name.trim() : 'My day'}>
        <Press onPress={() => go('focus')} style={s.pillBtn}><Ionicons name="radio-button-on" size={17} color={C.blue} /><Text style={s.pillBtnT}>Focus</Text></Press>
        <Press accessibilityLabel="Options" onPress={options} style={s.round}><Ionicons name="settings-outline" size={21} color={C.blue} /></Press>
      </Head>
      <View style={s.weekHead}>
        <Text style={s.month}>{MONTHS[new Date(day).getMonth()].toUpperCase()} {new Date(day).getFullYear()}</Text>
        <Text style={s.lv}>Lv {Math.floor(db.xp / PER_LEVEL) + 1}</Text>
        <View style={{ flex: 1 }} />
        {sameDay(day, now) ? null : <Pressable accessibilityRole="button" onPress={() => setDay(dayStart(now).getTime())} hitSlop={8}><Text style={s.link}>Today</Text></Pressable>}
        <IconBtn name="chevron-back" label="Previous week" onPress={() => setDay(addDays(day, -7).getTime())} />
        <IconBtn name="chevron-forward" label="Next week" onPress={() => setDay(addDays(day, 7).getTime())} />
      </View>
      <View style={s.week}>{[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const d = addDays(week, i), on = sameDay(d, day), has = span.some((x) => !x.done && onDay(x, d));
        const color = on ? C.onBlue : i > 4 ? C.violet : C.text;
        return (
          <Press key={i} box={{ flex: 1 }} accessibilityState={{ selected: on }} accessibilityLabel={dayLabel(d)} onPress={() => { buzz(); setDay(d.getTime()); }}
            style={[s.wd, on && { backgroundColor: C.blue }, !on && sameDay(d, now) && { borderColor: C.blue }, !on && d < dayStart(now) && { opacity: 0.45 }]}>
            <Text style={[s.wdT, { color: on ? C.onBlue : i > 4 ? C.violet : C.dim }]}>{DAY_NAMES[d.getDay()]}</Text>
            <Text style={[s.wdN, { color }]}>{d.getDate()}</Text>
            <View style={[s.dot, { backgroundColor: has ? (on ? C.onBlue : C.orange) : 'transparent' }]} />
          </Press>
        );
      })}</View>
      {sameDay(day, now) ? (
        <View style={s.buddy}><Panda mood={mood} /><View style={[s.card, s.bubble]}><Text style={s.body}>{say}</Text></View></View>
      ) : <Text style={s.h2}>{dayLabel(day)}</Text>}
      {sameDay(day, now) && older.length ? <><Text style={s.h2}>From earlier days</Text>{older.map((x) => <ItemCard key={x.id} x={x} now={now} {...rest} />)}<Text style={s.h2}>Today</Text></> : null}
      <DayList db={db} day={day} now={now} {...rest} />
    </>
  );
}
function Calendar({ db, now, day, setDay, ...rest }) {
  const d = new Date(day), first = new Date(d.getFullYear(), d.getMonth(), 1), from = monday(first);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0), weeks = Math.round((monday(last) - from) / (7 * 24 * 60 * MIN)) + 1;
  const span = useMemo(() => expand(db.items, from, addDays(from, weeks * 7)), [db.items, from.getTime(), weeks]);
  const move = (n) => { const max = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate(); setDay(new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), max)).getTime()); };
  return (
    <>
      <Head title={MONTHS[d.getMonth()] + ' ' + d.getFullYear()}>
        <IconBtn name="chevron-back" label="Previous month" onPress={() => move(-1)} />
        <IconBtn name="chevron-forward" label="Next month" onPress={() => move(1)} />
      </Head>
      <View style={[s.card, { padding: 10, marginBottom: 14 }]}>
        <View style={{ flexDirection: 'row' }}>{[1, 2, 3, 4, 5, 6, 0].map((i) => <Text key={i} style={s.mw}>{DAY_NAMES[i]}</Text>)}</View>
        {Array.from({ length: weeks }, (_, w) => (
          <View key={w} style={{ flexDirection: 'row' }}>{[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const x = addDays(from, w * 7 + i), on = sameDay(x, day), list = span.filter((y) => onDay(y, x)).slice(0, 3);
            return (
              <Pressable key={i} accessibilityRole="button" accessibilityLabel={x.getDate() + ' ' + MONTHS[x.getMonth()]} accessibilityState={{ selected: on }}
                onPress={() => { buzz(); setDay(x.getTime()); }} style={[s.md, x.getMonth() !== d.getMonth() && { opacity: 0.35 }]}>
                <View style={[s.mdN, on && { backgroundColor: C.blue }]}><Text style={[s.mdT, on && { color: C.onBlue }, !on && sameDay(x, now) && { color: C.blue, fontWeight: '700' }]}>{x.getDate()}</Text></View>
                <View style={s.dots}>{list.map((y) => <View key={y.id} style={[s.dot, { marginTop: 0, backgroundColor: y.type === 'event' ? C.blue : C.orange }]} />)}</View>
              </Pressable>
            );
          })}</View>
        ))}
      </View>
      <Text style={s.h2}>{dayLabel(day)}</Text>
      <DayList db={db} day={day} now={now} {...rest} />
    </>
  );
}
function Notes({ db, open }) {
  const [q, setQ] = useState('');
  const list = db.notes.filter((n) => n.text.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => b.at - a.at);
  return (
    <>
      <Head title="Notes" />
      <TextInput style={[s.input, { fontSize: 16 }]} value={q} onChangeText={setQ} placeholder="Search notes" placeholderTextColor={C.dim} clearButtonMode="while-editing" />
      {list.map((n, i) => {
        const [top, ...more] = n.text.split('\n');
        return (
          <Appear key={n.id} i={i}><Press onPress={() => open(n)} style={[s.card, s.note]}>
            <Text style={s.itemT}>{top}</Text>
            {more.join('\n').trim() ? <Text style={s.body} numberOfLines={5}>{more.join('\n').trim()}</Text> : null}
            <Text style={[s.dim, { marginTop: 4 }]}>{dayLabel(n.at)} {hm(n.at)}</Text>
          </Press></Appear>
        );
      })}
      {!list.length ? <Text style={s.empty}>{q ? 'No notes match that.' : 'No notes yet. Tap + to write one.'}</Text> : null}
    </>
  );
}
function Focus({ db, now, start, change, end }) {
  const [own, setOwn] = useState('');
  const [step, setStep] = useState('');
  const f = db.focus, into = db.xp % PER_LEVEL;
  const top = (
    <>
      <Head title="Focus" />
      <View style={s.lvRow}><Text style={s.itemT}>Level {Math.floor(db.xp / PER_LEVEL) + 1}</Text><Text style={s.dim}>{db.xp} XP</Text><View style={{ flex: 1 }} /><Text style={s.dim}>{PER_LEVEL - into} to next level</Text></View>
      <Bar part={into / PER_LEVEL} />
    </>
  );
  if (!f) {
    const late = lateOnes(db.items, now);
    const list = late.concat(onDate(db.items, now).filter((x) => !x.done && !late.some((y) => y.id === x.id) && (x.type === 'reminder' || x.end > now))).sort((a, b) => a.at - b.at);
    const log = db.log.day === new Date(now).toDateString() ? db.log : null;
    const go = () => { if (own.trim()) { start({ title: own.trim() }); setOwn(''); } };
    return (
      <>
        {top}
        <Text style={[s.dim, { marginBottom: 12 }]}>Pick one thing. Everything else can wait.</Text>
        {log && log.min ? <Text style={[s.body, { marginBottom: 12 }]}>Focused today: {log.min} min</Text> : null}
        {list.map((x, i) => (
          <Appear key={x.id} i={i}><Press onPress={() => start({ title: x.title, item: x.id })} style={[s.card, s.note, i === 0 && { backgroundColor: C.blue }]}>
            {i === 0 ? <Text style={[s.dim, { color: C.onBlue }]}>Start with this</Text> : null}
            <Text style={[i === 0 ? s.big : s.itemT, i === 0 && { color: C.onBlue }]}>{x.title}</Text>
            <Text style={[s.dim, i === 0 && { color: C.onBlue }]}>{x.type === 'event' ? 'Event' : x.at < now ? 'Missed' : 'Reminder'} · {x.allDay ? 'all day' : hm(x.at)}</Text>
          </Press></Appear>
        ))}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
          <TextInput style={[s.input, { flex: 1, fontSize: 16, marginBottom: 0 }]} value={own} onChangeText={setOwn} placeholder="Something else" placeholderTextColor={C.dim} returnKeyType="go" onSubmitEditing={go} maxLength={120} />
          <Btn label="Start" kind="blue" onPress={go} disabled={!own.trim()} />
        </View>
      </>
    );
  }
  const el = elapsed(f, now), left = f.limit ? f.limit - el : null, over = left !== null && left <= 0;
  const frac = left !== null ? Math.max(0, left) / f.limit : (el % (60 * MIN)) / (60 * MIN), R = 70, len = 2 * Math.PI * R;
  const idx = f.steps.findIndex((x) => !x.done), cur = f.steps[idx];
  const addStep = () => { if (step.trim()) { change({ steps: [...f.steps, { t: step.trim() }] }); setStep(''); } };
  const stuck = () => {
    if (!cur) return change({ steps: [...f.steps, ...stepsFor(f.title).filter((t) => !f.steps.some((x) => x.t === t)).concat(f.steps.length ? ['Spend 5 more minutes on it'] : []).map((t) => ({ t }))] });
    const tiny = /^Do just 2 minutes|^Take 3 slow|^Stand up/.test(cur.t);
    const extra = tiny ? [{ t: 'Stand up, drink some water, sit back down' }] : [{ t: 'Take 3 slow breaths' }, { t: 'Do just 2 minutes of: ' + cur.t }];
    change({ steps: [...f.steps.slice(0, idx), ...extra, ...f.steps.slice(idx)] });
  };
  return (
    <>
      {top}
      <Text style={s.month}>FOCUSING ON</Text>
      <Text style={s.big}>{f.title}</Text>
      <View style={s.ring}>
        <Svg width={170} height={170} viewBox="0 0 160 160" style={{ transform: [{ rotate: '-90deg' }] }}>
          <Circle cx="80" cy="80" r={R} stroke={C.raise} strokeWidth="11" fill="none" />
          <Circle cx="80" cy="80" r={R} stroke={over ? C.red : C.orange} strokeWidth="11" fill="none" strokeDasharray={[len, len]} strokeDashoffset={len * (1 - frac)} />
        </Svg>
        <View style={s.ringIn}><Text style={s.clock}>{left === null ? clock(el) : over ? '+' + clock(-left) : clock(left)}</Text><Text style={s.dim}>{f.pausedAt ? 'Paused' : left === null ? 'focused' : over ? 'over time' : 'left'}</Text></View>
      </View>
      <View style={[s.wrap, { justifyContent: 'center' }]}>{[10, 25, 45, 0].map((m) => <Chip key={m} label={m ? m + ' min' : 'No limit'} color={C.orange} on={f.pick === m} onPress={() => change({ pick: m, limit: m ? el + m * MIN : 0 })} />)}</View>
      <View style={s.acts}>
        <Btn flex label={f.pausedAt ? 'Resume' : 'Pause'} onPress={() => change(f.pausedAt ? { pausedMs: f.pausedMs + Date.now() - f.pausedAt, pausedAt: 0 } : { pausedAt: Date.now() })} />
        <Btn flex label="Finish" kind="blue" onPress={() => end(true)} />
        <Btn flex label="Switch" onPress={() => end(false)} />
      </View>
      <View style={[s.card, { padding: 16, marginBottom: 16 }]}>
        <Text style={s.month}>{cur ? 'NEXT SMALL STEP' + (f.steps.length > 1 ? ' · ' + (idx + 1) + ' OF ' + f.steps.length : '') : f.steps.length ? 'ALL STEPS DONE' : 'NEXT SMALL STEP'}</Text>
        <Text style={[s.itemT, { fontSize: 18, marginVertical: 8 }]}>{cur ? cur.t : f.steps.length ? 'Nice. Finish up, or add one more step.' : 'What is the very first thing you need to do?'}</Text>
        <View style={s.wrap}>
          {cur ? <Btn label="Step done" kind="blue" onPress={() => { buzz(); change({ steps: f.steps.map((x, i) => (i === idx ? { ...x, done: true } : x)) }); }} /> : null}
          <Btn label={cur ? 'Stuck?' : 'Break it down'} onPress={stuck} />
        </View>
        <TextInput style={[s.input, { fontSize: 16, marginBottom: 0 }]} value={step} onChangeText={setStep} placeholder="Add your own step" placeholderTextColor={C.dim} returnKeyType="done" onSubmitEditing={addStep} maxLength={100} />
      </View>
      <View style={s.buddy}><Panda mood={f.pausedAt ? 'sleepy' : 'happy'} /><View style={[s.card, s.bubble]}><Text style={s.body}>{PEP[Math.floor(el / (2 * MIN)) % PEP.length]}</Text></View></View>
    </>
  );
}

// ---------- the app ----------
const SET = { name: '', look: 'dark', lead: 10, haptics: true, brief: false, briefAt: 450, wrap: false, wrapAt: 1260 };
const EMPTY = { items: [], notes: [], xp: 0, focus: null, log: { day: '', min: 0 }, set: SET };
const TABS = [['home', 'Home', 'today-outline'], ['calendar', 'Calendar', 'calendar-outline'], ['focus', 'Focus', 'radio-button-on-outline'], ['notes', 'Notes', 'document-text-outline']];
const place = (t) => TABS.findIndex((x) => x[0] === t);
function Main() {
  const inset = useSafeAreaInsets();
  const [db, setDb] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [tab, setTab] = useState('home');
  const [day, setDay] = useState(dayStart(Date.now()).getTime());
  const [sheet, setSheet] = useState(null);
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState(null);
  const [broken, setBroken] = useState(false);
  const [fly, setFly] = useState(null);
  const saving = useRef(Promise.resolve());
  const focusOn = !!(db && db.focus);
  const { width } = useWindowDimensions(), phone = useColorScheme();
  const pager = useRef(null), x = useRef(new Animated.Value(0)).current, target = useRef(null), turn = useRef(new Animated.Value(0)).current;
  const look = db ? db.set.look : 'dark';
  const colors = THEMES[look] || ((look === 'auto' ? phone !== 'light' : look === 'dark') ? DARK : LIGHT);
  C = colors;
  s = useMemo(() => makeStyles(colors), [colors]);
  vibrate = !db || db.set.haptics;

  function load() {
    setBroken(false);
    AsyncStorage.getItem(KEY).then((t) => { const d = t ? JSON.parse(t) : {}; setDb({ ...EMPTY, ...d, set: { ...SET, ...d.set } }); }).catch(() => setBroken(true));
  }
  useEffect(load, []);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((on) => { still = on; }).catch(() => {});
    const a = AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => { still = on; });
    return () => a.remove();
  }, []);
  // Done and "In 15 min" pressed on a notification, also when that press is what started the app
  const ready = !!db, answered = useRef('');
  useEffect(() => {
    if (!NATIVE || !ready) return undefined;
    const answer = (r) => {
      if (!r) return;
      const req = r.notification.request, id = (req.content.data || {}).item, stamp = r.actionIdentifier + req.identifier + r.notification.date;
      if (!id || answered.current === stamp) return;
      answered.current = stamp;
      Notifications.clearLastNotificationResponseAsync().catch(() => {});
      setDb((d) => {
        if (isDone(d.items, id)) return d;
        if (r.actionIdentifier === 'done') return { ...d, xp: d.xp + XP.reminder, items: setDone(d.items, id, true) };
        return r.actionIdentifier === 'snooze' ? { ...d, items: moveTo(d.items, id, Date.now() + 15 * MIN) } : d;
      });
      setNow(Date.now());
    };
    const sub = Notifications.addNotificationResponseReceivedListener(answer);
    Notifications.getLastNotificationResponseAsync().then(answer).catch(() => {});
    return () => sub.remove();
  }, [ready]);
  useEffect(() => { springTo(turn, menu ? 1 : 0).start(); }, [menu]);
  // turning the iPad changes the page width: stay on the same tab
  useEffect(() => { if (pager.current) { target.current = tab; pager.current.scrollTo({ x: place(tab) * width, animated: false }); } }, [width]);
  useEffect(() => {
    if (!db) return undefined;
    const text = JSON.stringify(db);
    saving.current = saving.current.then(() => AsyncStorage.setItem(KEY, text)).catch(() => setToast({ text: 'Could not save on this phone' }));
    const t = setTimeout(() => syncAlarms(db), 400);
    return () => clearTimeout(t);
  }, [db]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), focusOn && tab === 'focus' ? 1000 : 15000);
    const a = AppState.addEventListener('change', (st) => { if (st === 'active') { setNow(Date.now()); setDb((d) => (d ? { ...d } : d)); } });
    return () => { clearInterval(t); a.remove(); };
  }, [focusOn, tab]);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  if (broken) return <View style={s.center}><Text style={s.body}>Your saved data could not be opened. Nothing was changed.</Text><Btn label="Try again" kind="blue" onPress={load} /></View>;
  if (!db) return <View style={s.center}><ActivityIndicator color={C.blue} /></View>;

  const go = (t) => {
    buzz(); setNow(Date.now()); setMenu(false);
    if (t === tab) return;
    target.current = t;
    setTab(t);
    pager.current.scrollTo({ x: place(t) * width, animated: !still });
  };
  const onSlide = (e) => {
    const i = Math.max(0, Math.min(TABS.length - 1, Math.round(e.nativeEvent.contentOffset.x / width))), k = TABS[i][0];
    if (target.current) { if (target.current === k) target.current = null; return; }
    if (k !== tab) { buzz(); Keyboard.dismiss(); setMenu(false); setNow(Date.now()); setTab(k); }
  };
  const options = () => { buzz(); setSheet({ options: true }); };
  const setOption = (p) => setDb((d) => ({ ...d, set: { ...d.set, ...p } }));
  const put = (list, x) => (list.some((y) => y.id === x.id) ? list.map((y) => (y.id === x.id ? x : y)) : [...list, x]);
  function add(type) {
    setMenu(false);
    if (type === 'note') return setSheet({ note: {} });
    if (type === 'say') return setSheet({ say: true });
    const hour = quickTimes()[0][1], h = new Date(hour);
    const other = !sameDay(day, Date.now()) && day > Date.now() && tab !== 'focus';
    return setSheet({ item: { type, at: other ? new Date(day).setHours(h.getHours(), h.getMinutes()) : hour } });
  }
  async function saveItem(x, all) {
    const item = x.id ? x : { ...x, id: newId() };
    setDb((d) => ({ ...d, items: x.key ? saveRepeat(d.items, sheet.item, x, all) : put(d.items, item) }));
    setDay(dayStart(item.at).getTime());
    if (tab !== 'calendar') go('home');
    if (item.allDay) return;
    const ok = await askToNotify().catch(() => false);
    if (ok) setDb((d) => ({ ...d }));
    else setToast({ text: 'Saved, but notifications are off, so it will not ring. Turn them on in Settings.' });
  }
  function finish(id, done, pts) {
    if (done && NATIVE) Notifications.dismissNotificationAsync(id).catch(() => {});
    setDb((d) => (isDone(d.items, id) === done ? d : { ...d, xp: Math.max(0, d.xp + (done ? pts : -pts)), items: setDone(d.items, id, done) }));
  }
  const putBack = (id) => { const old = db.items.find((y) => y.id === id.split('@')[0]); return () => { smooth(); setDb((d) => ({ ...d, items: put(d.items, old) })); }; };
  function fix(x, how) {
    const at = how && how(), undo = putBack(x.id);
    smooth();
    if (NATIVE) Notifications.dismissNotificationAsync(x.id).catch(() => {});
    setNow(Date.now());
    setDb((d) => ({ ...d, items: how ? moveTo(d.items, x.id, at) : skipDay(d.items, x.id) }));
    setToast({ text: how ? 'Moved to ' + dayLabel(at).toLowerCase() + ' ' + hm(at) : 'Skipped today', undo });
  }
  function toggle(x) {
    const done = !x.done, pts = XP[x.type];
    if (done) { cheer(); setFly({ key: Date.now(), text: '+' + pts + ' XP' }); } else buzz();
    smooth();
    setNow(Date.now());
    finish(x.id, done, pts);
    setToast(done ? { text: 'Done, +' + pts + ' XP', undo: () => toggle({ ...x, done: true }) } : null);
  }
  function remove(kind, x) {
    setDb((d) => ({ ...d, [kind]: d[kind].filter((y) => y.id !== x.id) }));
    const old = db[kind].find((y) => y.id === x.id) || x;
    setToast({ text: 'Deleted', undo: () => { smooth(); setDb((d) => ({ ...d, [kind]: put(d[kind], old) })); } });
  }
  function removeItem(x, all) {
    if (!x.key || all) return remove('items', { ...x, id: x.id.split('@')[0] });
    const undo = putBack(x.id);
    setDb((d) => ({ ...d, items: skipDay(d.items, x.id) }));
    return setToast({ text: 'Deleted for ' + dayLabel(x.at), undo });
  }
  function startFocus(f) {
    const t = Date.now();
    buzz(); smooth();
    setNow(t);
    setDb((d) => ({ ...d, focus: { ...f, startedAt: t, pausedAt: 0, pausedMs: 0, pick: 25, limit: 25 * MIN, steps: [] } }));
    askToNotify().then((ok) => { if (ok) setDb((d) => ({ ...d })); }).catch(() => {});
  }
  function saveNote(n) {
    const note = { ...n, id: n.id || newId(), at: Date.now() };
    setDb((d) => ({ ...d, notes: put(d.notes, note) }));
    go('notes');
  }
  function changeFocus(p) { if (p.steps) smooth(); setNow(Date.now()); setDb((d) => (d.focus ? { ...d, focus: { ...d.focus, ...p } } : d)); }
  function endFocus(done) {
    const f = db.focus;
    if (!f) return;
    const t = Date.now(), min = Math.round(elapsed(f, t) / MIN), item = done && f.item && !isDone(db.items, f.item) && db.items.find((x) => x.id === f.item.split('@')[0]);
    const pts = (min >= 1 ? Math.min(20, 5 + Math.floor(min / 5)) : 0) + (item ? XP[item.type] : 0);
    const today = new Date(t).toDateString();
    if (done) { cheer(); if (pts) setFly({ key: t, text: '+' + pts + ' XP' }); } else buzz();
    smooth();
    setNow(t);
    setDb((d) => ({
      ...d, focus: null, xp: d.xp + pts, log: { day: today, min: (d.log.day === today ? d.log.min : 0) + min },
      items: item ? setDone(d.items, f.item, true) : d.items,
    }));
    setToast({ text: done ? 'Nice work' + (pts ? ', +' + pts + ' XP' : '') : 'Stopped. Pick what is next.' });
  }

  const tabW = (width - 36) / TABS.length;
  const list = { onToggle: toggle, onFix: fix, onOpen: (x) => setSheet({ item: x }) };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle={C.dark ? 'light-content' : 'dark-content'} />
      <LinearGradient colors={C.glow} locations={[0, 0.4, 0.6, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Backdrop look={look} />
      <Animated.ScrollView ref={pager} testID="pager" horizontal pagingEnabled bounces={false} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={{ flex: 1 }}
        onScrollBeginDrag={() => { target.current = null; }} onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: NATIVE, listener: onSlide })}>
        {TABS.map(([k]) => (
          <View key={k} style={{ width }} accessibilityElementsHidden={tab !== k} aria-hidden={tab !== k}>
            <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets directionalLockEnabled showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingTop: inset.top + 10, paddingHorizontal: 18, paddingBottom: inset.bottom + 170, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
              {k === 'home' ? <Home db={db} now={now} day={day} setDay={setDay} go={go} options={options} {...list} /> : null}
              {k === 'calendar' ? <Calendar db={db} now={now} day={day} setDay={setDay} {...list} /> : null}
              {k === 'focus' ? <Focus db={db} now={now} start={startFocus} change={changeFocus} end={endFocus} /> : null}
              {k === 'notes' ? <Notes db={db} open={(n) => setSheet({ note: n })} /> : null}
            </ScrollView>
          </View>
        ))}
      </Animated.ScrollView>
      {menu ? <Pressable accessibilityLabel="Close menu" style={[StyleSheet.absoluteFill, { backgroundColor: '#000000a0' }]} onPress={() => setMenu(false)} /> : null}
      {menu ? (
        <View style={[s.menu, { bottom: inset.bottom + 160 }]}>{[['say', 'Say it', 'mic-outline'], ['event', 'Event', 'calendar-outline'], ['reminder', 'Reminder', 'alarm-outline'], ['note', 'Note', 'document-text-outline']].map(([k, l, i], n) => (
          <Appear key={k} i={3 - n}><Press onPress={() => add(k)} style={s.menuB}><Ionicons name={i} size={20} color={C.blue} /><Text style={s.itemT}>{l}</Text></Press></Appear>
        ))}</View>
      ) : null}
      {toast ? (
        <Appear key={toast.text} style={[s.toast, { bottom: inset.bottom + 90 }]}>
          <Text style={s.toastT}>{toast.text}</Text>
          {toast.undo ? <Pressable accessibilityRole="button" hitSlop={12} onPress={() => { const u = toast.undo; setToast(null); u(); }}><Text style={s.undo}>Undo</Text></Pressable> : null}
        </Appear>
      ) : null}
      {tab === 'focus' && focusOn ? null : (
        <Press accessibilityLabel="Add" onPress={() => { buzz(); setMenu(!menu); }} box={[s.fabBox, { bottom: inset.bottom + 88 }]} style={s.fab}>
          <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) }] }}><Ionicons name="add" size={32} color={C.onBlue} /></Animated.View>
        </Press>
      )}
      {fly ? <Fly key={fly.key} text={fly.text} onEnd={() => setFly(null)} /> : null}
      <View style={[s.tabs, { bottom: Math.max(inset.bottom, 10) }]}>
        <Animated.View style={[s.tabPill, { width: tabW, transform: [{ translateX: x.interpolate({ inputRange: [0, width * 3], outputRange: [0, tabW * 3], extrapolate: 'clamp' }) }] }]} />{TABS.map(([k, l, i]) => (
        <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => go(k)} style={s.tab}>
          <Ionicons name={i} size={23} color={tab === k ? C.blue : C.text} /><Text style={[s.tabT, tab === k && { color: C.blue }]}>{l}</Text>
        </Pressable>
      ))}</View>
      {sheet && sheet.item ? <ItemSheet item={sheet.item} onClose={() => setSheet(null)} onSave={saveItem} onDelete={removeItem} /> : null}
      {sheet && sheet.note ? <NoteSheet note={sheet.note} onClose={() => setSheet(null)} onDelete={(n) => remove('notes', n)} onSave={saveNote} /> : null}
      {sheet && sheet.say ? <SaySheet onClose={() => setSheet(null)} onItem={saveItem} onNote={saveNote} /> : null}
      {sheet && sheet.options ? <OptionsSheet set={db.set} onChange={setOption} onClose={() => setSheet(null)} onErase={() => { setDb(EMPTY); setToast({ text: 'Everything was erased.' }); }} /> : null}
    </View>
  );
}
/** "+10 XP" floating up after something is finished. */
function Fly({ text, onEnd }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { slideTo(v, 1, 1100).start(({ finished }) => { if (finished) onEnd(); }); }, []);
  return (
    <Animated.View pointerEvents="none" style={[s.fly, { opacity: v.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [30, -70] }) }] }]}>
      <Text style={s.flyT}>{text}</Text>
    </Animated.View>
  );
}
export default function App() { return <SafeAreaProvider><Main /></SafeAreaProvider>; }

const makeStyles = (C) => StyleSheet.create({
  center: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 30 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, marginBottom: 12 },
  h1: { flex: 1, color: C.text, fontSize: 30, fontWeight: '700' },
  h2: { color: C.text, fontSize: 18, fontWeight: '600', marginBottom: 10, marginTop: 4 },
  big: { color: C.text, fontSize: 22, fontWeight: '700', marginVertical: 4 },
  body: { color: C.text, fontSize: 16, lineHeight: 22 },
  dim: { color: C.dim, fontSize: 14 },
  empty: { color: C.dim, fontSize: 16, textAlign: 'center', paddingVertical: 30 },
  link: { color: C.blue, fontSize: 17 },
  card: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  pillBtn: { flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: C.card, borderRadius: 22, paddingHorizontal: 14, height: 44, borderWidth: 1, borderColor: C.line },
  pillBtnT: { color: C.blue, fontSize: 15, fontWeight: '600' },
  weekHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  month: { color: C.dim, fontSize: 14, fontWeight: '600', letterSpacing: 0.5 },
  lv: { color: C.gold, fontSize: 13, fontWeight: '600', backgroundColor: C.card, borderRadius: 11, overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 3 },
  week: { flexDirection: 'row', gap: 5, marginBottom: 16 },
  wd: { alignItems: 'center', backgroundColor: C.card, borderRadius: 15, paddingVertical: 8, borderWidth: 1, borderColor: C.line },
  wdT: { fontSize: 13 }, wdN: { fontSize: 17, fontWeight: '600' },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 3 },
  buddy: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 },
  bubble: { flex: 1, paddingHorizontal: 15, paddingVertical: 12 },
  line: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  time: { width: 50, color: C.dim, fontSize: 14, fontWeight: '600', paddingTop: 16 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  itemT: { color: C.text, fontSize: 17, fontWeight: '600' },
  check: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  now: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  nowT: { width: 50, color: C.red, fontSize: 13, fontWeight: '700' },
  nowDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.red }, nowLine: { flex: 1, height: 2, backgroundColor: C.red },
  mw: { flex: 1, textAlign: 'center', color: C.dim, fontSize: 12, marginBottom: 4 },
  md: { flex: 1, alignItems: 'center', height: 48 }, mdN: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  mdT: { color: C.text, fontSize: 16 }, dots: { flexDirection: 'row', gap: 3, height: 5 },
  note: { padding: 15, marginBottom: 10, gap: 3 },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: C.track, alignSelf: 'center', marginBottom: 12 },
  sec: { color: C.dim, fontSize: 14, fontWeight: '600', marginTop: 14, marginBottom: 8 },
  themes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, marginBottom: 6 },
  theme: { borderRadius: 16, borderWidth: 3, borderColor: C.line, padding: 10, gap: 8 }, swatch: { width: 20, height: 20, borderRadius: 10, borderWidth: 1 },
  fixes: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  sayTip: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14 },
  sayMic: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.orange, alignItems: 'center', justifyContent: 'center' },
  fly: { position: 'absolute', top: '42%', left: 0, right: 0, alignItems: 'center' }, flyT: { color: C.gold, fontSize: 30, fontWeight: '700' },
  fabBox: { position: 'absolute', right: 18 }, tabPill: { position: 'absolute', left: 5, top: 5, bottom: 5, borderRadius: 28, backgroundColor: C.on },
  input: { backgroundColor: C.raise, color: C.text, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 18, marginBottom: 12 },
  hint: { color: C.dim, fontSize: 14, marginBottom: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: { backgroundColor: C.raise, borderRadius: 18, paddingHorizontal: 14, height: 36, justifyContent: 'center' }, chipT: { color: C.text, fontSize: 14, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, marginBottom: 10 }, rowT: { color: C.text, fontSize: 17 },
  btn: { minHeight: 46, borderRadius: 23, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  btnT: { color: C.text, fontSize: 16, fontWeight: '600' },
  sheet: { backgroundColor: C.sheet, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 16, width: '100%', maxWidth: 640, alignSelf: 'center' },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }, sheetT: { color: C.text, fontSize: 17, fontWeight: '600' },
  lvRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 6 },
  track: { height: 6, borderRadius: 3, backgroundColor: C.track, overflow: 'hidden', marginBottom: 16 }, fill: { height: 6, borderRadius: 3, backgroundColor: C.blue },
  ring: { alignItems: 'center', justifyContent: 'center', marginVertical: 14 }, ringIn: { position: 'absolute', alignItems: 'center' },
  clock: { color: C.text, fontSize: 36, fontWeight: '700', fontVariant: ['tabular-nums'] },
  acts: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  menu: { position: 'absolute', right: 18, gap: 10, alignItems: 'flex-end' },
  menuB: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, borderRadius: 24, paddingHorizontal: 18, backgroundColor: C.raise },
  fab: { width: 58, height: 58, borderRadius: 29, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', left: 18, right: 88, minHeight: 54, borderRadius: 18, backgroundColor: C.dark ? '#f2f2f7' : '#1c1c22', paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  toastT: { flex: 1, color: C.dark ? '#111111' : '#ffffff', fontSize: 15 }, undo: { color: C.dark ? '#111111' : '#ffffff', textDecorationLine: 'underline', fontSize: 15, fontWeight: '700' },
  tabs: { position: 'absolute', left: 12, right: 12, height: 66, borderRadius: 33, backgroundColor: C.bar, borderWidth: 1, borderColor: C.line, flexDirection: 'row', padding: 5 },
  tab: { flex: 1, borderRadius: 28, alignItems: 'center', justifyContent: 'center', gap: 2 }, tabT: { color: C.text, fontSize: 12 },
});
