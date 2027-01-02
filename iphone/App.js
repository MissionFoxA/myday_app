// My day for iPhone, first version. Everything is stored on the phone. Only a photo shown to the panda, or a note it is asked to tidy, is sent to the server/ in this repo.
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { requireOptionalNativeModule } from 'expo';
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo, ActivityIndicator, Alert, Animated, AppState, Easing, Image, Keyboard, KeyboardAvoidingView, LayoutAnimation, Linking, Modal,
  PanResponder, Platform, Pressable, ScrollView, Share, StatusBar, StyleSheet, Switch, Text, TextInput, useColorScheme, useWindowDimensions, View,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, SvgXml } from 'react-native-svg';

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
// A loose bamboo grove: far stalks are thin and plain, near ones have light, shade, rings and twigs.
// Colours come as [stalk, joint, light]; a layer is one stalk that sways on its own.
const n1 = (x) => Math.round(x * 10) / 10;
const leaf = (x, y, l, turn, c, rib) => '<g transform="translate(' + n1(x) + ' ' + n1(y) + ') rotate(' + turn + ')"><path d="M0 0 C' + n1(l * 0.22) + ' ' + n1(-l * 0.17) + ' ' + n1(l * 0.62) + ' ' + n1(-l * 0.13) + ' ' + l + ' 0 C' + n1(l * 0.66) + ' ' + n1(l * 0.09) + ' ' + n1(l * 0.26) + ' ' + n1(l * 0.12) + ' 0 0Z" fill="' + c + '"/>' +
  (rib ? '<path d="M3 0 Q' + n1(l * 0.5) + ' ' + n1(-l * 0.035) + ' ' + n1(l * 0.86) + ' 0" fill="none" stroke="' + rib + '" stroke-width="0.9" stroke-opacity="0.7"/>' : '') + '</g>';
/** A twig growing from a ring, with leaves hanging off it. `way` is 1 for right, -1 for left. */
function twig(x, y, [c, joint, light], way = 1, size = 1) {
  const at = (px, py) => [x + way * px * size, y + py * size], turn = (t) => (way > 0 ? t : 180 - t), rib = light && joint;
  const [mx, my] = at(15, -12), [ex, ey] = at(33, -15);
  const one = ([px, py], l, t, col) => leaf(px, py, Math.round(l * size), turn(t), col, rib);
  return '<path d="M' + n1(x) + ' ' + n1(y) + ' Q' + n1(at(12, -13)[0]) + ' ' + n1(at(12, -13)[1]) + ' ' + n1(ex) + ' ' + n1(ey) + '" fill="none" stroke="' + joint + '" stroke-width="' + (light ? 2.2 : 1.6) + '" stroke-linecap="round"/>' +
    one([mx, my], 40, 74, joint) + one([mx, my], 34, -38, light || c) + one([ex, ey], 46, 58, c) + one([ex, ey], 54, 24, light || c) + one([ex, ey], 40, -12, c);
}
function stalk(x, w, [c, joint, light], top, gap) {
  let out = '';
  for (let y = top; y < 870; y += gap) {
    const e = y + gap - 3, r = x + w;
    out += '<path d="M' + (x - 1) + ' ' + (y + 3) + ' Q' + (x + 1.2) + ' ' + (y + gap / 2) + ' ' + (x - 1) + ' ' + e + ' H' + (r + 1) + ' Q' + (r - 1.2) + ' ' + (y + gap / 2) + ' ' + (r + 1) + ' ' + (y + 3) + 'Z" fill="' + c + '"/>';
    if (light) out += '<rect x="' + n1(x + w * 0.2) + '" y="' + (y + 11) + '" width="' + n1(w * 0.16) + '" height="' + (gap - 30) + '" rx="' + n1(w * 0.08) + '" fill="' + light + '"/>' +
      '<rect x="' + n1(x + w * 0.8) + '" y="' + (y + 6) + '" width="' + n1(w * 0.2) + '" height="' + (gap - 12) + '" rx="1.5" fill="' + joint + '" fill-opacity="0.38"/>' +
      '<rect x="' + (x - 1) + '" y="' + (y + 4.5) + '" width="' + (w + 2) + '" height="2" rx="1" fill="' + light + '"/>';
    out += '<rect x="' + (x - 2) + '" y="' + (y - 1.5) + '" width="' + (w + 4) + '" height="4" rx="2" fill="' + joint + '"/>';
  }
  return out;
}
const lean = (turn, x, inner) => '<g transform="rotate(' + turn + ' ' + x + ' 844)">' + inner + '</g>';
const grove = (far, mid, near) => [
  lean(-5, 60, stalk(96, 9, far, -80, 92) + twig(105, 564, far, 1, 1.05) + twig(96, 288, far, -1, 0.9)),
  lean(7, 170, stalk(150, 8, far, -120, 92) + twig(150, 156, far, -1) + twig(158, 616, far, 1, 0.9)),
  lean(4, 250, stalk(236, 13, mid, -70, 104) + twig(249, 242, mid, 1) + twig(236, 554, mid, -1, 1.05)),
  lean(11, 250, stalk(262, 20, near, -125, 118) + twig(262, 111, near, -1, 1.15) + twig(282, 347, near, 1, 1.1) + twig(262, 701, near, -1, 1.2)),
];
// `moon` is the disc behind the Focus clock, `air` the buttons that sit straight on the bamboo, `fab` the big +, `rim` the pale edge of the panda's ears.
const THEMES = {
  morning: {
    name: 'Panda morning', dark: false, green: '#5f9d5b', bg: '#e8efe2', card: '#fbfdf8', sheet: '#fbfdf8', on: '#24335f1a', line: '#24335f24', track: '#24335f2e', text: '#16203f', dim: '#4b5670', blue: '#24335f', orange: '#f0a24a', fab: '#2b5f3f', air: '#ffffff', red: '#b23a1c', violet: '#8a4a12', onBlue: '#ffffff', onOrange: '#2a1200', gold: '#8a4a12', onMoon: '#16203f', moon: '#fdf8ec', moonDim: '#ddd6c4', glow: ['#e8efe2', '#e8efe2', '#e8efe2', '#e8efe2'], bar: '#fbfdf8', raise: '#e4e8f2', ring: '#b4532a',
    art: grove(['#d7e4d0', '#c6d7be'], ['#bdd6b0', '#a5c396', '#cfe3c4'], ['#9cc486', '#79a764', '#b7d8a4']), drift: '#8dba78',
  },
  night: {
    name: 'Panda night', dark: true, green: '#8fae7a', bg: '#1c2850', card: '#222f5a', on: '#f2dcae22', line: '#f2dcae1c', track: '#f2dcae30', text: '#fbf5e6', dim: '#bcc5e0', blue: '#f2dcae', orange: '#f0a35c', red: '#ff9f85', violet: '#a9cf9a', onBlue: '#16203f', onOrange: '#2a1200', gold: '#f2dcae', glow: ['#1c2850', '#1c2850', '#1c2850', '#1c2850'], bar: '#222f5a', sheet: '#222f5a', raise: '#35457a', moon: '#f2dcae', moonDim: '#cdb782', onMoon: '#16203f', ring: '#b4532a', rim: '#f2dcae',
    art: grove(['#22345f', '#1a284c'], ['#28495f', '#1e384b', '#31566d'], ['#315f58', '#234841', '#41776b']), drift: '#f2dcae',
  },
};
/** Goes 0 → 1 → 0 for ever, softly. Stands still with Reduce Motion or when `on` is false. */
function useSway(time, on) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on || still) return undefined;
    const go = (toValue) => Animated.timing(v, { toValue, duration: time, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const t = Animated.loop(Animated.sequence([go(1), go(0)]));
    t.start();
    return () => t.stop();
  }, [on]);
  return v;
}
function Layer({ xml, i, on }) {
  const v = useSway([7400, 6300, 8200, 9400][i], on), a = [0.5, 0.6, 0.55, 0.7][i];
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { top: -10, bottom: -10, transformOrigin: '50% 100%', transform: [{ scale: 1.07 }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: [-a + 'deg', a + 'deg'] }) }] }]}>
      <SvgXml width="100%" height="100%" xml={'<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' + xml + '</svg>'} />
    </Animated.View>
  );
}
/** One falling leaf by day, one firefly by night. Each trip starts somewhere else. */
function Drifter({ i, color, night }) {
  const { width, height } = useWindowDimensions(), v = useRef(new Animated.Value(0)).current;
  const [trip, setTrip] = useState(0);
  const at = useMemo(() => ({ x: Math.random(), y: Math.random(), way: Math.random() < 0.5 ? -1 : 1, size: 9 + Math.random() * 6 }), [trip]);
  useEffect(() => {
    v.setValue(0);
    const t = Animated.sequence([Animated.delay((trip ? 1500 : i * 3500 + 800) + Math.random() * 4000), Animated.timing(v, { toValue: 1, duration: night ? 7000 : 17000, easing: Easing.linear, useNativeDriver: true })]);
    t.start(({ finished }) => { if (finished) setTrip(trip + 1); });
    return () => t.stop();
  }, [trip]);
  const to = (...outputRange) => v.interpolate({ inputRange: outputRange.map((_, n) => n / (outputRange.length - 1)), outputRange }), w = at.way;
  if (night) return <Animated.View style={{ position: 'absolute', left: at.x * width, top: (0.1 + at.y * 0.75) * height, width: 4, height: 4, borderRadius: 2, backgroundColor: color, opacity: to(0, 0.9, 0.2, 0.85, 0), transform: [{ translateX: to(0, 14 * w, 8 * w, 30 * w, 26 * w) }, { translateY: to(0, -16, -30, -34, -52) }] }} />;
  return (
    <Animated.View style={{ position: 'absolute', left: at.x * width, top: -20, opacity: to(0, 0.9, 0.9, 0.9, 0.9, 0), transform: [{ translateY: to(0, height + 40) }, { translateX: to(0, 26 * w, -6 * w, 34 * w, 4 * w, 40 * w) }, { rotate: v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: ['0deg', 70 * w + 'deg', 20 * w + 'deg', 130 * w + 'deg', 90 * w + 'deg'] }) }] }}>
      <Svg width={at.size * 1.8} height={at.size} viewBox="0 0 18 10"><Path d="M0 5 C4 0 12 0 18 5 C12 9 4 10 0 5Z" fill={color} /></Svg>
    </Animated.View>
  );
}
/** `on` lets it move; `calm` (during focus) keeps only the slow sway, so nothing pulls the eye away. */
const Backdrop = React.memo(function Backdrop({ look, on, calm }) {
  const t = THEMES[look];
  if (!t) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {t.art.map((xml, i) => <Layer key={look + i} xml={xml} i={i} on={on} />)}
      {on && !calm && !still ? (t.dark ? [0, 1, 2, 3, 4, 5] : [0, 1, 2]).map((i) => <Drifter key={look + 'd' + i} i={i} color={t.drift} night={t.dark} />) : null}
    </View>
  );
});
// The look can change while the app runs: Main picks the colours before it draws anything else.
let C = DARK, s = null;
const KEY = 'myday-iphone-v1';
const NATIVE = Platform.OS !== 'web';
const MIN = 60e3;
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const XP = { reminder: 10, event: 20, routine: 5 };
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
    if (x.quiet) return undefined; // the panda was asked to stop reminding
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
const K = '#2b2830';
// Hats you unlock: [name, level, drawing]. The four in WEAR come and go by themselves.
const HATS = {
  sprout: ['Sprout', 1, '<path d="M50 18 Q49 8 51 -2" stroke="#5c8f52" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M51 -1 C40 -14 26 -12 22 -7 C28 4 42 6 51 -1Z" fill="#8dc277"/><path d="M51 -1 C58 -17 74 -18 80 -13 C76 0 62 5 51 -1Z" fill="#6fae5e"/><path d="M27 -6 Q40 -4 50 -1 M75 -11 Q62 -6 52 -1" stroke="#4f8250" stroke-width="1.2" fill="none"/>'],
  beanie: ['Beanie', 2, '<path d="M17 28 C15 -12 85 -12 83 28 Q50 14 17 28Z" fill="#d9692b"/><path d="M32 -1 Q28 10 28 22 M50 -5 V18 M68 -1 Q72 10 72 22" stroke="#b8501a" stroke-width="2.4" fill="none"/><path d="M13 27 Q50 9 87 27 L85 36 Q50 19 15 36Z" fill="#f2dcae" stroke="#f2dcae" stroke-width="4" stroke-linejoin="round"/><path d="M25 24 l-1 7 M37 20 l-.5 7 M50 18.5 v7 M63 20 l.5 7 M75 24 l1 7" stroke="#d3b67c" stroke-width="2"/><circle cx="50" cy="-10" r="9" fill="#f2dcae"/><path d="M45 -13 l3 3 M54 -15 l-2 4 M50 -6 l1 3" stroke="#d3b67c" stroke-width="1.6" stroke-linecap="round"/>'],
  flowers: ['Flower crown', 3, '<path d="M15 30 Q50 6 85 30" stroke="#5c8f52" stroke-width="4" fill="none"/><path d="M26 22 q-9 -4 -13 2 q7 5 13 -2z M41 15 q-2 -10 -9 -9 q0 8 9 9z M61 15 q3 -10 10 -8 q-1 8 -10 8z M76 23 q9 -5 13 1 q-7 6 -13 -1z" fill="#7fb36c"/><ellipse cx="20" cy="21" rx="4" ry="5.44" fill="#ff9cb5" transform="rotate(0 20 27)"/><ellipse cx="20" cy="21" rx="4" ry="5.44" fill="#ff9cb5" transform="rotate(72 20 27)"/><ellipse cx="20" cy="21" rx="4" ry="5.44" fill="#ff9cb5" transform="rotate(144 20 27)"/><ellipse cx="20" cy="21" rx="4" ry="5.44" fill="#ff9cb5" transform="rotate(216 20 27)"/><ellipse cx="20" cy="21" rx="4" ry="5.44" fill="#ff9cb5" transform="rotate(288 20 27)"/><circle cx="20" cy="27" r="3.04" fill="#f4b83f"/><ellipse cx="34" cy="11" rx="4" ry="5.44" fill="#ffffff" transform="rotate(0 34 17)"/><ellipse cx="34" cy="11" rx="4" ry="5.44" fill="#ffffff" transform="rotate(72 34 17)"/><ellipse cx="34" cy="11" rx="4" ry="5.44" fill="#ffffff" transform="rotate(144 34 17)"/><ellipse cx="34" cy="11" rx="4" ry="5.44" fill="#ffffff" transform="rotate(216 34 17)"/><ellipse cx="34" cy="11" rx="4" ry="5.44" fill="#ffffff" transform="rotate(288 34 17)"/><circle cx="34" cy="17" r="3.04" fill="#f4b83f"/><ellipse cx="50" cy="4.125" rx="5.25" ry="7.140000000000001" fill="#f0825a" transform="rotate(0 50 12)"/><ellipse cx="50" cy="4.125" rx="5.25" ry="7.140000000000001" fill="#f0825a" transform="rotate(72 50 12)"/><ellipse cx="50" cy="4.125" rx="5.25" ry="7.140000000000001" fill="#f0825a" transform="rotate(144 50 12)"/><ellipse cx="50" cy="4.125" rx="5.25" ry="7.140000000000001" fill="#f0825a" transform="rotate(216 50 12)"/><ellipse cx="50" cy="4.125" rx="5.25" ry="7.140000000000001" fill="#f0825a" transform="rotate(288 50 12)"/><circle cx="50" cy="12" r="3.99" fill="#f4b83f"/><ellipse cx="66" cy="11" rx="4" ry="5.44" fill="#ffffff" transform="rotate(0 66 17)"/><ellipse cx="66" cy="11" rx="4" ry="5.44" fill="#ffffff" transform="rotate(72 66 17)"/><ellipse cx="66" cy="11" rx="4" ry="5.44" fill="#ffffff" transform="rotate(144 66 17)"/><ellipse cx="66" cy="11" rx="4" ry="5.44" fill="#ffffff" transform="rotate(216 66 17)"/><ellipse cx="66" cy="11" rx="4" ry="5.44" fill="#ffffff" transform="rotate(288 66 17)"/><circle cx="66" cy="17" r="3.04" fill="#f4b83f"/><ellipse cx="80" cy="21" rx="4" ry="5.44" fill="#ff9cb5" transform="rotate(0 80 27)"/><ellipse cx="80" cy="21" rx="4" ry="5.44" fill="#ff9cb5" transform="rotate(72 80 27)"/><ellipse cx="80" cy="21" rx="4" ry="5.44" fill="#ff9cb5" transform="rotate(144 80 27)"/><ellipse cx="80" cy="21" rx="4" ry="5.44" fill="#ff9cb5" transform="rotate(216 80 27)"/><ellipse cx="80" cy="21" rx="4" ry="5.44" fill="#ff9cb5" transform="rotate(288 80 27)"/><circle cx="80" cy="27" r="3.04" fill="#f4b83f"/>'],
  straw: ['Straw hat', 4, '<path d="M50 -20 L104 28 Q50 44 -4 28Z" fill="#dfb768"/><path d="M50 -20 L104 28 Q78 36 50 37Z" fill="#cda04f"/><path d="M50 -20 L14 32 M50 -20 L32 35 M50 -20 V37 M50 -20 L68 35 M50 -20 L86 32 M30 -2 Q50 6 70 -2 M14 12 Q50 24 86 12" stroke="#a97f35" stroke-width="1.3" fill="none"/><path d="M-4 28 Q50 44 104 28" stroke="#8f6a29" stroke-width="3" fill="none" stroke-linecap="round"/>'],
  ninja: ['Ninja', 5, '<path d="M88 34 q14 -6 20 4 q-9 0 -11 4 q8 2 9 10 q-14 -2 -19 -13z" fill="#a52f28"/><path d="M12 36 Q50 16 88 36 L90 46 Q50 27 10 46Z" fill="#cf3f36"/><rect x="33" y="22" width="34" height="14" rx="3" fill="#c9ced8"/><rect x="33" y="22" width="34" height="5" rx="2.5" fill="#e8ebf1"/><path d="M50 24.5 C46 29 47 33 50 34 C53 33 54 29 50 24.5Z" fill="#5c8f52"/><circle cx="37" cy="29" r="1.3" fill="#7b8291"/><circle cx="63" cy="29" r="1.3" fill="#7b8291"/>'],
  chef: ['Chef', 6, '<path d="M26 22 L22 2 C8 0 10 -20 26 -18 C30 -32 48 -32 52 -24 C60 -34 78 -28 77 -17 C92 -18 94 1 79 3 L75 22 Q50 13 26 22Z" fill="#ffffff"/><path d="M36 0 L38 13 M50 -2 V12 M64 0 L62 13" stroke="#d5d8e2" stroke-width="2" stroke-linecap="round"/><path d="M25 14 Q50 5 76 14 L74 27 Q50 17 27 27Z" fill="#e4e7ef"/>'],
  frog: ['Frog', 7, '<path d="M9 42 C4 -2 96 -2 91 42 Q74 24 50 24 Q26 24 9 42Z" fill="#7fb86a"/><circle cx="28" cy="2" r="12" fill="#7fb86a"/><circle cx="72" cy="2" r="12" fill="#7fb86a"/><circle cx="28" cy="1" r="7.5" fill="#fff"/><circle cx="72" cy="1" r="7.5" fill="#fff"/><circle cx="29.5" cy="1.5" r="4" fill="#1f2b1c"/><circle cx="70.5" cy="1.5" r="4" fill="#1f2b1c"/><path d="M38 14 Q50 21 62 14" stroke="#4d8341" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="27" cy="16" r="3" fill="#ff9cb5" opacity=".8"/><circle cx="73" cy="16" r="3" fill="#ff9cb5" opacity=".8"/>'],
  graduate: ['Graduate', 9, '<path d="M24 12 V27 Q50 14 76 27 V12Z" fill="#1c2850"/><path d="M50 -16 L100 4 L50 24 L0 4Z" fill="#2c3b70"/><path d="M0 4 L50 24 L100 4 V8 L50 28 L0 8Z" fill="#16203f"/><path d="M50 4 L88 11 V32" stroke="#f4b83f" stroke-width="2.6" fill="none" stroke-linejoin="round"/><path d="M84 31 h8 l2 14 h-12z" fill="#f4b83f"/><circle cx="50" cy="4" r="3" fill="#f4b83f"/>'],
  cowboy: ['Cowboy', 11, '<path d="M-8 12 Q4 30 26 24 Q50 16 74 24 Q96 30 108 12 Q104 38 76 36 Q50 26 24 36 Q-4 38 -8 12Z" fill="#8d5a32"/><path d="M25 26 C22 4 27 -18 38 -17 Q45 -17 50 -9 Q55 -17 62 -17 C73 -18 78 4 75 26 Q50 15 25 26Z" fill="#a86e40"/><path d="M24.5 17 Q50 6 75.5 17 L75 26 Q50 15 25 26Z" fill="#5a3418"/><path d="M50 7 l1.9 4 4.3 .5 -3.2 3 .9 4.3 -3.9 -2.2 -3.9 2.2 .9 -4.3 -3.2 -3 4.3 -.5z" fill="#f4b83f"/>'],
  pirate: ['Pirate', 13, '<path d="M2 28 Q4 4 28 2 Q34 -16 50 -20 Q66 -16 72 2 Q96 4 98 28 Q50 8 2 28Z" fill="#26232c"/><path d="M2 28 Q50 8 98 28" stroke="#f2dcae" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M40 8 L60 -4 M40 -4 L60 8" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="-2" r="7.5" fill="#fff"/><circle cx="45" cy="-8" r="3" fill="#fff"/><circle cx="55" cy="-8" r="3" fill="#fff"/><circle cx="47.2" cy="-2" r="1.9" fill="#26232c"/><circle cx="52.8" cy="-2" r="1.9" fill="#26232c"/>'],
  wizard: ['Wizard', 15, '<path d="M24 24 C32 4 36 -18 60 -36 Q72 -34 78 -22 Q68 -24 64 -18 C66 -4 72 12 77 24 Q50 14 24 24Z" fill="#2f5b8a"/><path d="M2 32 Q50 2 98 32 Q50 22 2 32Z" fill="#234669" stroke="#234669" stroke-width="4" stroke-linejoin="round"/><path d="M29 14 Q50 5 72 13 L75 21 Q50 11 26 21Z" fill="#f4b83f"/><path d="M50 -14 l1.6 3.6 3.9 .4 -2.9 2.6 .8 3.9 -3.4 -2 -3.4 2 .8 -3.9 -2.9 -2.6 3.9 -.4z" fill="#f2dcae"/><circle cx="60" cy="0" r="1.7" fill="#f2dcae"/><circle cx="42" cy="0" r="1.5" fill="#f2dcae"/><circle cx="60" cy="-22" r="1.5" fill="#f2dcae"/>'],
  crown: ['Crown', 18, '<path d="M22 24 L15 -8 L33 6 L50 -18 L67 6 L85 -8 L78 24 Q50 13 22 24Z" fill="#f4b83f"/><path d="M50 -18 L67 6 L85 -8 L78 24 Q64 18 50 18Z" fill="#e2a02a"/><path d="M22 17 Q50 6 78 17 L77 26 Q50 15 23 26Z" fill="#c98516"/><circle cx="15" cy="-9" r="4" fill="#cf3f36"/><circle cx="50" cy="-19" r="5" fill="#cf3f36"/><circle cx="85" cy="-9" r="4" fill="#cf3f36"/><circle cx="50" cy="15.5" r="3" fill="#fff"/><circle cx="35" cy="17.5" r="2.3" fill="#8fd0c0"/><circle cx="65" cy="17.5" r="2.3" fill="#8fd0c0"/>'],
};
const WEAR = {
  phones: '<path d="M13 52 C10 4 90 4 87 52" fill="none" stroke="#e0703f" stroke-width="6" stroke-linecap="round"/><rect x="4" y="44" width="14" height="25" rx="7" fill="#e0703f"/><rect x="82" y="44" width="14" height="25" rx="7" fill="#e0703f"/><rect x="7" y="49" width="4" height="13" rx="2" fill="#f3a57f"/><rect x="85" y="49" width="4" height="13" rx="2" fill="#f3a57f"/>',
  cap: '<path d="M22 24 C30 -8 66 -14 88 12 C92 17 93 24 91 31 C84 20 78 17 74 25 Z" fill="#6f86c9"/><path d="M20 25 Q48 8 77 24" fill="none" stroke="#f6f1e4" stroke-width="8" stroke-linecap="round"/><circle cx="91" cy="34" r="6" fill="#f6f1e4"/><circle cx="52" cy="3" r="2.6" fill="#f2dcae"/><circle cx="68" cy="9" r="2" fill="#f2dcae"/>',
  party: '<path d="M34 20 L52 -26 L68 19 Q51 27 34 20Z" fill="#e0703f"/><path d="M40.5 4 Q50 9 60 -2 L63 7 Q50 18 37 12Z" fill="#f2dcae"/><circle cx="52" cy="-25" r="6" fill="#f4c542"/><circle cx="52" cy="-9" r="2.4" fill="#ffffff"/>',
  santa: '<path d="M24 19 C32 -14 64 -20 86 8 C90 14 90 20 88 26 C82 16 77 13 74 20Z" fill="#cf3f36"/><path d="M22 21 Q48 5 76 20" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round"/><circle cx="88" cy="29" r="7" fill="#ffffff"/>',
};
/** What the panda has on: the hat you picked. On 'auto' it dresses for the day, and it puts headphones on while you focus. */
function wears(now, focusing, hat) {
  if (HATS[hat]) return hat;
  const d = new Date(now), day = (d.getMonth() + 1) * 100 + d.getDate(), h = d.getHours();
  return focusing ? 'phones' : hat === 'none' ? '' : day === 1231 || day === 101 ? 'party' : day >= 1224 && day <= 1226 ? 'santa' : h >= 22 || h < 5 ? 'cap' : '';
}
const FACE = { hop: 'excited', party: 'excited', giggle: 'excited', pet: 'excited', look: 'happy', wave: 'proud', nod: 'proud', spin: 'excited', munch: 'happy', stretch: 'proud', roll: 'excited' };
const PUFF = {
  heart: '<path d="M10 17 C2 11 1 7 3 4.5 C5 2 8.5 3 10 6 C11.5 3 15 2 17 4.5 C19 7 18 11 10 17Z" fill="#ff7d9c"/>',
  star: '<path d="M10 1 L12.6 7.2 L19 7.8 L14 12 L15.6 18.5 L10 15 L4.4 18.5 L6 12 L1 7.8 L7.4 7.2Z" fill="#f4b83f"/>',
  leaf: '<path d="M2 14 C3 5 10 2 18 3 C18 11 12 17 2 14Z" fill="#7fb36c"/>',
};
/** Little hearts, stars or leaves that fly off the panda. */
function Puffs({ kind, size }) {
  const v = useRef(new Animated.Value(0)).current;
  const bits = useMemo(() => [-1, -0.5, 0, 0.55, 1].map((x) => ({ x: x * size * 0.75, y: -size * (0.55 + Math.random() * 0.45), r: Math.round(x * 50), s: 11 + Math.random() * 6 })), []);
  useEffect(() => { const t = slideTo(v, 1, 1150); t.start(); return () => t.stop(); }, []);
  if (still) return null;
  return bits.map((p, i) => (
    <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', left: size / 2 - p.s / 2, top: size * 0.25, opacity: v.interpolate({ inputRange: [0, 0.1, 0.6, 1], outputRange: [0, 1, 1, 0] }),
      transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, p.x] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, p.y] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', p.r + 'deg'] }) }] }}>
      <SvgXml width={p.s} height={p.s} xml={'<svg viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">' + PUFF[kind] + '</svg>'} />
    </Animated.View>
  ));
}
const plain = (mood) => panda(mood).replace(/ aria-hidden="true"/, '').replace('>', C.rim ? '><g fill="' + C.rim + '"><circle cx="22" cy="24" r="13.5"/><circle cx="78" cy="24" r="13.5"/></g>' : '>');
/** Eyes, mouth and little extras for a skin. `k` = nose and mouth, `e` = eyes, `on` = closed eyes, `one` = leave the right eye to the skin. */
function feats(m, { k = K, e = '#0b0b0f', on = '#ffffff', one } = {}) {
  const open = (x) => '<ellipse cx="' + x + '" cy="60" rx="5.6" ry="6.4" fill="' + e + '"/><circle cx="' + (x + 1.9) + '" cy="57.6" r="2.3" fill="#ffffff"/><circle cx="' + (x - 2) + '" cy="62.4" r="1.05" fill="#ffffff" fill-opacity="0.85"/>';
  const arc = (x, up) => '<path d="M' + (x - 5) + ' ' + (up ? 61.5 : 60) + ' q5 ' + (up ? -6.5 : 5) + ' 10 0" stroke="' + on + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
  const eye = (x, right) => (right && one ? '' : m === 'excited' || (m === 'proud' && right) ? arc(x, true) : m === 'sleepy' || m === 'shut' ? arc(x) : open(x));
  const line = (d, w) => '<path d="' + d + '" stroke="' + k + '" stroke-width="' + w + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  return eye(36) + eye(64, true) + '<ellipse cx="50" cy="67.6" rx="3.6" ry="2.6" fill="' + k + '"/>' +
    (m === 'excited' ? '<path d="M44.5 72.5 q5.5 8 11 0 z" fill="' + k + '"/>' : m === 'worried' ? line('M46.5 75 q3.5 -2.6 7 0', 2.1) + line('M30 46.5 q5 -3.2 9.5 -0.6 M60.5 45.9 q4.5 -2.6 9.5 0.6', 2.2) : m === 'sleepy' ? '<ellipse cx="50" cy="74.5" rx="2.2" ry="1.8" fill="' + k + '"/>' : m === 'proud' ? line('M44 71.5 q6 7 12 0', 2.4) : line('M45.5 72 q2.25 2.6 4.5 0 q2.25 2.6 4.5 0', 2)) + extras(m);
}
const extras = (m) => (m === 'worried' ? '<path d="M85 47 q3.6 5.4 0 8 q-3.6 -2.6 0 -8z" fill="#7fd8ff"/>' : m === 'excited' ? '<path d="M92 12 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" fill="#f4c542"/>' : m === 'sleepy' ? '<path d="M84 14 h6 l-6 7 h6 M93 4 h4 l-4 5 h4" stroke="#9fb0e6" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : '');
const PL = 'M43 52 C47 62 40 72 31 70 C24 68 26 56 32 51 C35 49 40 49 43 52z', PR = 'M57 52 C53 62 60 72 69 70 C76 68 74 56 68 51 C65 49 60 49 57 52z';
const at = (tag, fill, rest = '') => '<' + tag + ' fill="' + fill + '"' + rest + '/>';
const path = (d, fill, rest) => at('path d="' + d + '"', fill, rest), ball = (x, y, size, fill, rest) => at('circle cx="' + x + '" cy="' + y + '" r="' + size + '"', fill, rest);
const oval = (x, y, rx, ry, fill, rest) => at('ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"', fill, rest);
const draw = (d, color, w, rest = '') => '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + rest + '/>';
const patches = (c) => path(PL, c) + path(PR, c), blush = (c, a) => oval(24, 73, 6.5, 4, c, ' fill-opacity="' + a + '"') + oval(76, 73, 6.5, 4, c, ' fill-opacity="' + a + '"');
const asleep = (m) => m === 'sleepy' || m === 'shut';
const BLOCKS = ['..KKK...', '.KKKWWWW', '.KKWWWWW', '.WWWWWWW', 'WWWWWWWW', 'WWWKKKKW', 'WWKKLKKW', 'WWKBBKKW', 'WWKBBKWW', 'WWWKKWWK', 'WPPWWWWW', 'WPPWWWWK', '.WWWWWWW', '.GWWWWWW', '..GGWWWW', '....GGGG'];
/** Skins you unlock: [name, level, paw colour, drawing for a mood]. `rim` is the pale edge used on dark looks. */
const SKINS = {
  classic: ['Classic', 1, K, (m) => plain(m === 'shut' ? 'sleepy' : m).replace(m === 'shut' ? /<text.*?<\/text>/g : /$^/, '').replace(/<svg[^>]*>|<\/svg>/g, '')],
  red: ['Red panda', 2, '#7c2f17', (m) => path('M10 34 Q6 10 24 12 Q38 15 40 28Z M90 34 Q94 10 76 12 Q62 15 60 28Z', '#7c2f17') + path('M14 32 Q12 16 24 17 Q33 19 34 28Z M86 32 Q88 16 76 17 Q67 19 66 28Z', '#fff4e4') + ball(50, 56, 40, '#c8562b') +
    path('M50 16 Q58 32 50 46 Q42 32 50 16Z', '#a5431f') + oval(35, 45, 8, 5, '#fff4e4', ' transform="rotate(-18 35 45)"') + oval(65, 45, 8, 5, '#fff4e4', ' transform="rotate(18 65 45)"') +
    path('M10.5 61 Q22 60 27 70 Q30 82 26 88 Q12 78 10.5 61Z M89.5 61 Q78 60 73 70 Q70 82 74 88 Q88 78 89.5 61Z', '#fff4e4') + path('M33 66 Q31 82 36 92 L42 95 Q36 80 38 68Z M67 66 Q69 82 64 92 L58 95 Q64 80 62 68Z', '#7c2f17') + oval(50, 75, 15, 12, '#fff4e4') + feats(m, { on: '#2b0f06' })],
  dumpling: ['Dumpling', 4, K, (m, rim) => oval(50, 96, 44, 5, '#c08f59') + (rim ? ball(17, 42, 12, rim) + ball(83, 42, 12, rim) : '') + ball(17, 42, 9.5, K) + ball(83, 42, 9.5, K) + path('M8 78 C4 48 26 34 38 22 Q50 8 62 22 C74 34 96 48 92 78 C91 98 9 98 8 78Z', '#fbf1df') +
    draw('M50 14 Q48 30 50 42 M41 20 Q35 34 26 44 M59 20 Q65 34 74 44 M45.5 16 Q41 32 38 43 M54.5 16 Q59 32 62 43', '#dcc6a2', 2.4) + path('M44 15 Q50 5 56 15 Q50 21 44 15Z', '#dcc6a2') + patches(K) + feats(m) + blush('#ffa98f', 0.8)],
  cookie: ['Cookie', 6, '#4a2917', (m) => ball(22, 24, 12, '#b87839') + ball(22, 24, 8.5, '#4a2917') + path('M60.6 17.9 A8 8 0 0 0 69 30 A8 8 0 0 0 80 39 A6 6 0 0 0 89 44.8 A41 41 0 1 1 60.6 17.9Z', '#b87839') + path('M60.4 16.9 A8 8 0 0 0 69 30 A8 8 0 0 0 80 39 A6 6 0 0 0 88 43.1 A40 40 0 1 1 60.4 16.9Z', '#d79a56') +
    path('M50 21 Q55 21 58 23 A9 9 0 0 0 67 34 A9 9 0 0 0 78 43 Q83 48 83 58 Q82 66 78 70 Q74 64 71 74 Q67 86 60 80 Q54 76 50 86 Q45 90 41 81 Q36 76 30 84 Q24 82 23 72 Q16 70 17 56 C16 36 28 21 50 21Z', '#fff6e8') + draw('M23 35 l5 -3 M40 27 l5 2 M22 47 l1 5 M77 50 l2 4', '#e0703f', 2.6) + draw('M31 41 l4 2 M52 36 l5 -1 M66 42 l3 3', '#7fb36c', 2.6) +
    patches('#4a2917') + feats(m, { k: '#4a2917' }) + ball(84, 26, 2, '#d79a56') + ball(91, 32, 1.5, '#d79a56') + ball(92, 21, 1.2, '#b87839')],
  pixel: ['Pixel', 8, K, (m, rim) => {
    const color = { K, W: '#ffffff', P: '#ff9cb5', G: '#d5d6e0', B: '#0b0b0f', L: '#ffffff' }, shut = asleep(m) || m === 'excited';
    let under = '', out = '';
    BLOCKS.forEach((half, y) => [...half, ...[...half].reverse()].forEach((q, x) => {
      const c = shut && (q === 'L' || q === 'B') ? (y === (m === 'excited' ? 6 : 7) ? 'W' : 'K') : m === 'worried' && y === 11 && x > 6 && x < 9 ? 'W' : m === 'worried' && y === 12 && x > 5 && x < 10 ? 'K' : (m === 'excited' || m === 'proud') && y === 12 && x > 6 && x < 9 ? 'K' : (m === 'excited' || m === 'proud') && y === 11 && (x === 6 || x === 9) ? 'K' : q;
      if (color[c]) out += '<rect x="' + (10 + x * 5) + '" y="' + (16 + y * 5) + '" width="5.15" height="5.15" fill="' + color[c] + '"/>';
      if (rim && y < 3 && c === 'K') under += '<rect x="' + (8 + x * 5) + '" y="' + (14 + y * 5) + '" width="9" height="9" fill="' + rim + '"/>';
    }));
    return under + out + extras(m);
  }],
  origami: ['Origami', 10, K, (m, rim) => {
    const p = (d, c) => at('path d="' + d + '"', c, ' stroke="' + c + '" stroke-width="0.5" stroke-linejoin="round"');
    const eyes = asleep(m) ? draw('M32 60 L36.5 63 L41 60 M59 60 L63.5 63 L68 60', '#ffffff', 2) : m === 'excited' ? draw('M32 62 L36.5 58 L41 62 M59 62 L63.5 58 L68 62', '#ffffff', 2) : path('M32 61 l4.5 -4.5 l4.5 4.5 l-4.5 4.5z M59 61 l4.5 -4.5 l4.5 4.5 l-4.5 4.5z', '#ffffff') + path('M34 61 l3 -3 l3 3 l-3 3z M61 61 l3 -3 l3 3 l-3 3z', '#0b0b0f');
    return (rim ? draw('M8 32 L16 10 L34 22 L24 38Z M92 32 L84 10 L66 22 L76 38Z', rim, 5) : '') + p('M8 32 L16 10 L34 22Z', '#3a3642') + p('M8 32 L34 22 L24 38Z', '#1f1c24') + p('M92 32 L84 10 L66 22Z', '#2d2a34') + p('M92 32 L66 22 L76 38Z', '#17151b') + p('M50 14 L24 24 L50 44Z', '#ffffff') + p('M50 14 L76 24 L50 44Z', '#eceaf2') + p('M24 24 L10 50 L50 44Z', '#f4f2f8') + p('M76 24 L90 50 L50 44Z', '#dedbe8') +
      p('M10 50 L22 82 L50 66Z', '#ffffff') + p('M90 50 L78 82 L50 66Z', '#e6e3ee') + p('M10 50 L50 44 L50 66Z', '#e9e6f0') + p('M90 50 L50 44 L50 66Z', '#d2cedf') + p('M22 82 L50 96 L50 66Z', '#dedbe8') + p('M78 82 L50 96 L50 66Z', '#c4bfd3') + p('M24 62 L33 48 L45 54 L38 71Z', K) + p('M76 62 L67 48 L55 54 L62 71Z', '#1c1a20') + p('M24 62 L33 48 L36 60Z', '#46414f') + p('M55 54 L67 48 L64 60Z', '#3a3642') +
      eyes + p('M45 70 L55 70 L50 76Z', K) + (m === 'worried' ? draw('M46 82 L50 79 L54 82', K, 1.8) : m === 'excited' || m === 'proud' ? draw('M45 79 L50 83 L55 79', K, 1.8) : '') + p('M14 66 L25 70 L19 76Z', '#ff9cb5') + p('M86 66 L75 70 L81 76Z', '#f07f9c') + extras(m);
  }],
  ink: ['Ink brush', 13, '#1d1b20', (m, rim) => {
    const I = '#1d1b20', W = '#fffdf6', ears = 'M12 30 C6 18 17 9 27 13 C35 17 32 25 24 29 C20 32 15 35 12 30Z M88 30 C95 17 82 8 73 13 C65 18 69 26 77 29 C81 32 86 35 88 30Z';
    return (rim ? draw(ears, rim, 5) + ball(50, 56, 43.5, rim) : '') + oval(50, 56, 39, 39, W) + draw('M27 23 C38 13 63 12 76 25 C92 41 94 68 78 84 C62 98 36 98 21 83 C8 68 8 46 20 31', I, 4.5) + draw('M20 31 C17 36 14 42 13 47', I, 1.6) + path(ears, I) + path('M44 51 C49 61 41 74 31 71 C22 68 26 55 32 50 C36 47 41 47 44 51Z M56 51 C52 60 59 73 69 71 C78 68 75 55 68 50 C64 47 59 47 56 51Z', '#33313a') +
      (asleep(m) ? draw('M32 60 q5 4 10 0 M58 60 q5 4 10 0', W, 2.2) : m === 'excited' ? draw('M32 62 q5 -6 10 0 M58 62 q5 -6 10 0', W, 2.4) : ball(37, 59, 3, W) + (m === 'proud' ? draw('M58 61 q5 -5 10 0', W, 2.4) : ball(63, 59, 3, W))) +
      path('M45.5 67 Q50 64.5 54.5 67 Q51 72 50 72 Q48 72 45.5 67Z', I) + (m === 'worried' ? draw('M45 78 q5 -4 10 0 M29 45 l8 -3 M71 45 l-8 -3', I, 1.8) : m === 'excited' || m === 'proud' ? draw('M42 75 q8 8 16 0', I, 2) : draw('M50 72 q-1 5 -6 4 M50 72 q2 5 6 3.5', I, 1.7)) +
      '<g transform="rotate(5 79 85)"><rect x="72" y="78" width="15" height="15" rx="2" fill="#cf3f36"/></g>' + path('M75 90 C75 82 80 79 85 80 C85 87 81 91 75 90Z', W) + extras(m);
  }],
  night: ['Night sky', 16, '#f2dcae', (m) => {
    const N = '#1a2346', L = '#f2dcae';
    return ball(22, 24, 12, L) + ball(26.5, 21, 9.5, N) + ball(78, 24, 12, L) + ball(73.5, 21, 9.5, N) + ball(50, 56, 40, N, ' stroke="' + L + '" stroke-width="2"') + path('M16 74 Q32 64 50 78 T86 71 Q78 94 50 94 Q24 94 16 74Z', '#26335f') + draw('M28 36 L38 28 L50 33 L60 25 L70 34', L, 0.9, ' stroke-opacity="0.6"') +
      [[28, 36, 1.8], [38, 28, 1.4], [50, 33, 2.1], [60, 25, 1.4], [70, 34, 1.8], [50, 48, 1], [18, 52, 1], [82, 50, 1.2], [30, 86, 1], [68, 88, 1.3], [50, 90, 0.9]].map((q) => ball(q[0], q[1], q[2], L)).join('') + patches(L) + feats(m, { k: L, e: N, on: N }) +
      path('M24 69 l1.2 2.8 2.8 1.2 -2.8 1.2 -1.2 2.8 -1.2 -2.8 -2.8 -1.2 2.8 -1.2z M76 69 l1.2 2.8 2.8 1.2 -2.8 1.2 -1.2 2.8 -1.2 -2.8 -2.8 -1.2 2.8 -1.2z', '#ff9f85');
  }],
  patch: ['Patchwork', 20, '#5b4a63', (m) => {
    const F = '#f4ead8', B = '#5b4a63', dash = ' stroke-dasharray="3 2.6"', ring = (x, y, size, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + size + '" fill="none" stroke="' + c + '" stroke-width="1.3"' + dash + '/>';
    return ball(22, 24, 12, B) + ball(78, 24, 12, '#c96b4b') + ring(22, 24, 8.5, '#cbbbd2') + ring(78, 24, 8.5, '#f7d3c2') + ball(50, 56, 40, F) + path('M50 16 A40 40 0 0 1 88 44 L64 40 L50 34Z', '#a9c39a') + path('M12 68 L30 76 L34 92 A40 40 0 0 1 12 68Z', '#e8b25a') + ball(60, 25, 1.8, F) + ball(70, 31, 1.8, F) + ball(80, 38, 1.8, F) + ball(55, 31, 1.5, F) +
      draw('M50 18 L50 34 L64 40 L87 44 M13 68 L30 76 L34 91', '#7a5b45', 1.5, dash) + ring(50, 56, 37, '#cdb896') + patches(B) + feats(m, { k: B, one: true }) + ball(64, 60, 7, '#e8b25a', ' stroke="#a87424" stroke-width="1.3"') + draw('M61.8 57.8 L66.2 62.2 M66.2 57.8 L61.8 62.2', '#6d4a12', 1) + [[61.8, 57.8], [66.2, 57.8], [61.8, 62.2], [66.2, 62.2]].map((q) => ball(q[0], q[1], 1.2, '#6d4a12')).join('') + blush('#ef9a86', 0.65);
  }],
};
const face = (mood, skin) => '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' + (SKINS[skin] || SKINS.classic)[3](mood, C.rim) + '</svg>';
const hatArt = (id) => (HATS[id] ? HATS[id][2] : WEAR[id] || '');
const paw = (x, y, c) => '<circle cx="' + x + '" cy="' + y + '" r="10.5" fill="' + c + '" stroke="' + (C.rim || c) + '" stroke-width="' + (C.rim ? 2 : 0) + '"/><ellipse cx="' + x + '" cy="' + (y + 2.5) + '" rx="4" ry="3.2" fill="#ff9cb5"/><circle cx="' + (x - 4.5) + '" cy="' + (y - 3) + '" r="1.6" fill="#ff9cb5"/><circle cx="' + x + '" cy="' + (y - 5) + '" r="1.6" fill="#ff9cb5"/><circle cx="' + (x + 4.5) + '" cy="' + (y - 3) + '" r="1.6" fill="#ff9cb5"/>';
const over = (inner) => '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' + inner + '</svg>';
/** The mascot. It breathes, blinks and nibbles by itself; `act` = {name, key} makes it do something once. */
function Panda({ mood, size = 56, act, wear, skin = 'classic', awake = true, onPress, onLongPress, label = 'Panda' }) {
  const breath = useSway(1700, awake), y = useRef(new Animated.Value(0)).current, x = useRef(new Animated.Value(0)).current, turn = useRef(new Animated.Value(0)).current;
  const fat = useRef(new Animated.Value(1)).current, girth = useRef(new Animated.Value(1)).current, shut = useRef(new Animated.Value(0)).current, hand = useRef(new Animated.Value(0)).current;
  const [doing, setDoing] = useState(null);
  const later = useRef([]);
  const play = (name) => {
    later.current.forEach(clearTimeout);
    [y, x, turn].forEach((v) => { v.stopAnimation(); v.setValue(0); });
    [fat, girth].forEach((v) => { v.stopAnimation(); v.setValue(1); }); hand.stopAnimation(); hand.setValue(0);
    setDoing({ name, key: Date.now() });
    later.current = [setTimeout(() => setDoing(null), name === 'munch' ? 2900 : name === 'roll' || name === 'stretch' ? 2400 : 1700)];
    if (still) return;
    const to = (v, toValue, duration, easing = Easing.inOut(Easing.quad)) => Animated.timing(v, { toValue, duration, easing, useNativeDriver: true });
    const row = (v, list, t) => Animated.sequence(list.map((k) => to(v, k, t)));
    // squash and stretch: what it loses in height it gains in width, like something soft
    const squash = (h, time) => Animated.parallel([to(fat, h, time, Easing.out(Easing.quad)), to(girth, 1 + (1 - h) * 0.7, time, Easing.out(Easing.quad))]);
    const settle1 = () => Animated.parallel([fat, girth].map((v) => Animated.spring(v, { toValue: 1, speed: 14, bounciness: 14, useNativeDriver: true })));
    const jump = (h) => Animated.sequence([squash(0.84, 110), Animated.parallel([squash(1.1, 150), to(y, -h, 230, Easing.out(Easing.quad))]), Animated.parallel([squash(1, 150), to(y, 0, 210, Easing.in(Easing.quad))]), squash(0.88, 70)]);
    const moves = {
      hop: () => Animated.sequence([jump(size * 0.36), jump(size * 0.18), settle1()]),
      party: () => Animated.sequence([Animated.parallel([jump(size * 0.55), Animated.sequence([Animated.delay(110), to(turn, 360, 440)])]), jump(size * 0.25), settle1()]),
      giggle: () => Animated.sequence([squash(0.9, 90), squash(1.05, 110), squash(0.92, 100), squash(1.04, 110), settle1()]),
      pet: () => Animated.sequence([Animated.parallel([squash(0.9, 380), to(turn, 9, 380)]), Animated.delay(450), Animated.parallel([settle1(), to(turn, 0, 420)])]),
      look: () => Animated.sequence([to(turn, -12, 380), Animated.delay(620), to(turn, 0, 420)]),
      nod: () => Animated.sequence([squash(0.86, 130), squash(1.06, 170), settle1()]),
      spin: () => Animated.sequence([squash(0.88, 110), Animated.parallel([to(y, -size * 0.22, 260, Easing.out(Easing.quad)), to(girth, -1, 300)]), Animated.parallel([to(y, 0, 260, Easing.in(Easing.quad)), to(girth, 1, 300), to(fat, 1, 260)]), squash(0.9, 70), settle1()]),
      stretch: () => Animated.sequence([squash(0.8, 320), Animated.delay(120), squash(1.15, 520), Animated.delay(480), settle1()]),
      // rolls away and back again, turning exactly as far as a ball would
      roll: () => Animated.sequence([squash(0.9, 110), squash(1, 80), Animated.parallel([to(x, -size * 1.4, 680), to(turn, -160, 680)]), Animated.delay(60), Animated.parallel([to(x, 0, 760), to(turn, 0, 760)]), squash(0.9, 80), settle1()]),
      wave: () => Animated.sequence([Animated.parallel([to(turn, 7, 240), row(hand, [1, -1, 1, -1, 1, 0], 190)]), to(turn, 0, 260)]),
      munch: () => row(hand, [1, 0, 1, 0, 1, 0, 1, 0, 1, 0], 260),
    };
    (moves[name] || moves.nod)().start();
  };
  useEffect(() => { if (act && act.name) play(act.name); }, [act && act.key]);
  useEffect(() => () => later.current.forEach(clearTimeout), []);
  // left alone it blinks every few seconds and sometimes has a snack
  useEffect(() => {
    if (!awake || still) return undefined;
    let t, n = 0;
    const wink = () => {
      const close = Animated.sequence([slideTo(shut, 1, 50), Animated.delay(80), slideTo(shut, 0, 70)]);
      (Math.random() < 0.25 ? Animated.sequence([close, Animated.delay(90), slideTo(shut, 1, 50), Animated.delay(70), slideTo(shut, 0, 70)]) : close).start();
      n += 1;
      if (n % 6 === 0 && mood !== 'sleepy') play(['stretch', 'munch', 'roll', 'look'][(n / 6 - 1) % 4]);
      t = setTimeout(wink, 2600 + Math.random() * 3800);
    };
    t = setTimeout(wink, 1800);
    return () => clearTimeout(t);
  }, [awake, mood]);
  const name = doing && doing.name, look = FACE[name] || mood, fill = { position: 'absolute', left: 0, top: 0 };
  const art = useMemo(() => face(look, skin), [look, skin, C.rim]), closed = useMemo(() => face('shut', skin), [skin, C.rim]);
  const pads = (SKINS[skin] || SKINS.classic)[2], wide = hand.interpolate({ inputRange: [-1, 1], outputRange: ['-24deg', '18deg'] });
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress} onLongPress={onLongPress} disabled={!onPress} style={{ width: size, height: size }}>
      <Animated.View style={{ width: size, height: size, transform: [{ translateX: x }, { translateY: y }, { rotate: turn.interpolate({ inputRange: [-720, 720], outputRange: ['-720deg', '720deg'] }) }] }}>
       <Animated.View style={{ width: size, height: size, transformOrigin: '50% 100%', transform: [{ scaleX: breath.interpolate({ inputRange: [0, 1], outputRange: [1.015, 0.99] }) }, { scaleY: breath.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1.035] }) }, { scaleX: girth }, { scaleY: fat }] }}>
        <Pop on={look}>
          <SvgXml xml={art} width={size} height={size} />
          {look === 'excited' || look === 'sleepy' ? null : <Animated.View style={[fill, { opacity: shut }]}><SvgXml xml={closed} width={size} height={size} /></Animated.View>}
        </Pop>
        {wear ? <View pointerEvents="none" style={{ position: 'absolute', left: -size * 0.12, top: -size * 0.42 }}><SvgXml width={size * 1.24} height={size * 1.46} xml={'<svg viewBox="-12 -42 124 146" xmlns="http://www.w3.org/2000/svg">' + hatArt(wear) + '</svg>'} /></View> : null}
        {name === 'wave' ? <Animated.View pointerEvents="none" style={[fill, { transformOrigin: '80% 100%', transform: [{ rotate: wide }] }]}><SvgXml width={size} height={size} xml={over(paw(88, 66, pads))} /></Animated.View> : null}
        {name === 'munch' ? <Animated.View pointerEvents="none" style={[fill, { transform: [{ translateY: hand.interpolate({ inputRange: [0, 1], outputRange: [2, -3] }) }, { rotate: hand.interpolate({ inputRange: [0, 1], outputRange: ['-3deg', '3deg'] }) }] }]}><SvgXml width={size} height={size} xml={over('<g transform="rotate(-14 50 84)"><rect x="16" y="79" width="68" height="9" rx="4" fill="#7fb36c"/><rect x="36" y="77.5" width="3.5" height="12" rx="1.7" fill="#4f8250"/><rect x="60" y="77.5" width="3.5" height="12" rx="1.7" fill="#4f8250"/><path d="M83 82 C90 71 97 72 100 74 C97 83 90 87 83 82Z" fill="#7fb36c"/></g>' + paw(26, 88, pads) + paw(74, 84, pads))} /></Animated.View> : null}
       </Animated.View>
      </Animated.View>
      {doing && PUFFS[name] ? <Puffs key={doing.key} kind={PUFFS[name]} size={size} /> : null}
    </Pressable>
  );
}
const PUFFS = { hop: 'leaf', party: 'star', giggle: 'heart', pet: 'heart' };
/** The panda on Calendar, Focus and Notes: it leans over the tab bar at the bottom left. */
function Peek({ show, bottom, text, ...rest }) {
  const v = useRef(new Animated.Value(show ? 1 : 0)).current, [here, setHere] = useState(show);
  useEffect(() => { if (show) { setHere(true); springTo(v, 1).start(); } else slideTo(v, 0, 180).start(({ finished }) => { if (finished) setHere(false); }); }, [show]);
  if (!here) return null;
  return (
    <>
      <View pointerEvents="box-none" testID="peek" style={{ position: 'absolute', left: 0, width: 220, bottom: bottom - 25, height: 230, overflow: 'hidden' }}>
        <Animated.View style={{ position: 'absolute', left: 32, bottom: 25, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [122, 0] }) }] }}><Panda size={62} awake={show} {...rest} /></Animated.View>
      </View>
      {show && text ? <Appear key={text} style={[s.card, s.peekSay, { bottom: bottom + 16 }]}><Text style={s.sayT}>{text}</Text></Appear> : null}
    </>
  );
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
  const wake = wakeRings(db, now), room = 60 - wake.length; // an iPhone keeps 64 at most, and waking up goes first
  const out = [];
  expand(db.items, now, addDays(now, 30)).forEach((x) => {
    if (x.done) return;
    const extra = (id, at, title, body) => { if (at > now) out.push({ id: x.id + id, at, title, body }); }, rules = db.learn.rules, needs = x.type === 'routine' ? '' : needsOf(rules, x), first1 = rulesFor(rules, x, 'step')[0];
    if (needs) extra(':bring', new Date(addDays(x.at, -1)).setHours(19, 0, 0, 0), needs + ' ready?', x.title + ' tomorrow' + (x.allDay ? '.' : ' at ' + hm(x.at) + '.'));
    if (!x.allDay) rulesFor(rules, x, 'early').slice(0, 1).forEach((q) => { if (x.cal || x.type !== 'event' || q.min !== db.set.lead) extra(':early', x.at - q.min * MIN, 'Get ready for ' + x.title, 'It starts at ' + hm(x.at) + '.' + (needs ? ' Bring: ' + needs + '.' : '')); });
    if (x.allDay || x.cal) return; // the iPhone rings for its own events
    const at = x.type === 'event' ? x.at - db.set.lead * MIN : x.at, tied = notesFor(db.notes, x)[0];
    if (at > now) out.push({ id: x.id, at, kind: x.type, title: x.title, body: (x.type === 'event' ? 'Starts at ' + hm(x.at) : x.type === 'routine' ? 'Next in your morning routine · ' + Math.round((x.end - x.at) / MIN) + ' min' : 'Reminder · ' + hm(x.at)) + (needs ? '\nBring: ' + needs : '') + (first1 ? '\nFirst step: ' + first1.text : '') + (tied ? '\nYour note: ' + noteGist(tied) : '') });
  });
  out.push(...billRings(db, now), ...moodRings(db, now));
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
  if (!db.items.some((x) => x.repeat && !x.quiet) && !db.bills.some((b) => b.repeat) && out.length <= room) return [...wake, ...out];
  // repeating items never end but the iPhone's list does, so the last one asks to open the app, which refills it
  const first = out.slice(0, room - 1), end = first[first.length - 1];
  return end ? [...wake, ...first, { id: 'refill', at: end.at + MIN, title: 'Open My day', body: 'So your next reminders can keep ringing.' }] : wake;
}
if (NATIVE) {
  Notifications.setNotificationCategoryAsync('reminder', [
    { identifier: 'done', buttonTitle: 'Done', options: { opensAppToForeground: false } },
    { identifier: 'later', buttonTitle: 'Not now', options: { opensAppToForeground: false } },
    { identifier: 'early', buttonTitle: 'Already did it', options: { opensAppToForeground: false } },
  ]).catch(() => {});
  Notifications.setNotificationCategoryAsync('mood', [[4, 'Good'], [3, 'Okay'], [2, 'Bad']].map(([m, buttonTitle]) => ({ identifier: 'mood' + m, buttonTitle, options: { opensAppToForeground: false } }))).catch(() => {});
  Notifications.setNotificationCategoryAsync('routine', [
    { identifier: 'done', buttonTitle: 'Done', options: { opensAppToForeground: false } },
    { identifier: 'snooze', buttonTitle: 'In 15 min', options: { opensAppToForeground: false } },
  ]).catch(() => {});
  Notifications.setNotificationCategoryAsync('wake', [
    { identifier: 'up', buttonTitle: 'I’m up', options: { opensAppToForeground: true } },
    { identifier: 'nap', buttonTitle: 'Snooze', options: { opensAppToForeground: true } },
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
        content: { title: a.title, body: a.body, sound: true, data: { item: a.kind && a.kind !== 'wake' ? a.id : '', wake: a.kind === 'wake' }, ...(a.kind === 'wake' ? { categoryIdentifier: 'wake' } : a.kind && a.kind !== 'event' ? { categoryIdentifier: a.kind } : {}) },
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
function Btn({ label, air, onPress, kind = 'grey', flex, disabled }) {
  const bg = kind === 'blue' ? C.blue : kind === 'red' ? C.red + '22' : C.raise;
  return (
    <Press disabled={disabled} onPress={onPress} box={flex && { flex: 1 }} style={[s.btn, { backgroundColor: bg, opacity: disabled ? 0.4 : 1 }, air && s.air]}>
      <Text numberOfLines={1} style={[s.btnT, { color: kind === 'blue' ? C.onBlue : kind === 'red' ? C.red : C.text }]}>{label}</Text>
    </Press>
  );
}
function Chip({ label, on, air, onPress, color = C.blue }) {
  return (
    <Press accessibilityState={{ selected: !!on }} onPress={() => { buzz(); onPress(); }} style={[s.chip, air && s.air, on && { backgroundColor: color }]}>
      <Text style={[s.chipT, on && { color: color === C.orange ? C.onOrange : C.onBlue }]}>{label}</Text>
    </Press>
  );
}
function IconBtn({ name, label, onPress, color = C.blue }) {
  return <Press accessibilityLabel={label} hitSlop={6} onPress={onPress} style={s.icon}><Ionicons name={name} size={22} color={color} /></Press>;
}
function Head({ title, children }) {
  return <View style={s.head}><Text style={s.h1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{title}</Text>{children}</View>;
}
/** Slides up, follows the finger down. `onAction` returns what to do once it has closed, or nothing to stay open. */
/** `tall` fills the screen, `footer` stays above the keyboard, `fixed` does not scroll, `corner` replaces the action, `onLeft` goes back instead of closing. */
function Sheet({ title, onClose, action, onAction, left = 'Cancel', children, tall, footer, fixed, corner, onLeft, onOut, scroller, onSee, onGrow, tint }) {
  const inset = useSafeAreaInsets(), { height } = useWindowDimensions();
  const v = useRef(new Animated.Value(height)).current, leaving = useRef(false);
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (!tall || !NATIVE) return undefined;
    const a = Keyboard.addListener('keyboardWillShow', () => setTyping(true)), b = Keyboard.addListener('keyboardWillHide', () => setTyping(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  useEffect(() => { (still ? slideTo(v, 0) : Animated.spring(v, { toValue: 0, speed: 14, bounciness: 3, useNativeDriver: true })).start(); }, []);
  const out = (then) => {
    if (leaving.current) return;
    leaving.current = true;
    if (onOut) onOut();
    Keyboard.dismiss();
    slideTo(v, height, 230).start(() => { onClose(); if (then) then(); });
  };
  const latest = useRef(out);
  latest.current = out;
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (e, g) => g.dy > 4 && g.dy > Math.abs(g.dx),
    onMoveShouldSetPanResponderCapture: (e, g) => g.dy > 4 && g.dy > Math.abs(g.dx),
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (e, g) => v.setValue(Math.max(0, g.dy)),
    onPanResponderRelease: (e, g) => { if (g.dy > 80 || g.vy > 0.5) latest.current(); else springTo(v, 0).start(); },
    onPanResponderTerminate: () => springTo(v, 0).start(),
  })).current;
  return (
    <Modal transparent visible animationType="none" onRequestClose={() => out()}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000000a0', opacity: v.interpolate({ inputRange: [0, height], outputRange: [1, 0], extrapolate: 'clamp' }) }]}>
          <Pressable accessibilityLabel="Close" style={{ flex: 1 }} onPress={() => out()} />
        </Animated.View>
        <Animated.View style={[s.sheet, { paddingBottom: typing ? 8 : inset.bottom + (footer ? 6 : 16), transform: [{ translateY: v }] }, tall ? { flex: 1, marginTop: inset.top + 10 } : { maxHeight: '88%' }, tint && { backgroundColor: tint }]}>
          <View {...pan.panHandlers} collapsable={false} testID="sheet-top" style={{ marginTop: -16, paddingTop: 16, marginHorizontal: -18, paddingHorizontal: 18 }}>
            <View style={s.grab} />
            <View style={s.sheetHead}>
              <Pressable accessibilityRole="button" onPress={() => (onLeft ? onLeft() : out())} hitSlop={10} style={{ minWidth: 60 }}><Text style={[s.link, tint && { color: C.text }]}>{left}</Text></Pressable>
              <Text style={s.sheetT}>{title}</Text>
              {corner || <Pressable accessibilityRole="button" disabled={!action} onPress={() => { const then = onAction(); if (then) out(then); }} hitSlop={10} style={{ minWidth: 60, alignItems: 'flex-end' }}>
                <Text style={[s.link, { fontWeight: '700' }]}>{action || ''}</Text>
              </Pressable>}
            </View>
          </View>
          {fixed ? <View style={{ flex: 1 }}>{children(out)}</View> : (
            <ScrollView ref={scroller} style={tall && { flex: 1 }} contentContainerStyle={tall && { flexGrow: 1 }} keyboardShouldPersistTaps="handled" keyboardDismissMode={tall ? 'interactive' : 'none'} alwaysBounceVertical scrollEventThrottle={16} showsVerticalScrollIndicator={!tall}
              onScroll={onSee && ((e) => onSee({ y: e.nativeEvent.contentOffset.y }))} onLayout={onSee && ((e) => onSee({ h: e.nativeEvent.layout.height }))} onContentSizeChange={onGrow}
              onScrollEndDrag={(e) => { if (e.nativeEvent.contentOffset.y < -60) out(); }}>{children(out)}</ScrollView>
          )}
          {footer}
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
function ItemSheet({ item, notes, onNote, onAnswer, onRule, onClose, onSave, onDelete }) {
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
      {!isNew && item.type === 'reminder' && !item.done && item.at < addDays(Date.now(), 1).getTime() ? <View style={s.wrap}><Chip label="Not now" onPress={() => out(() => onAnswer(item, 'later'))} /></View> : null}
      <TextInput style={s.input} value={title} onChangeText={(t) => { setTitle(t); setError(''); }} autoFocus={isNew} placeholderTextColor={C.dim}
        placeholder={event ? 'Football practice Friday 16:00' : 'Call mum tomorrow at 17:00'} returnKeyType="done" keyboardAppearance={C.dark ? 'dark' : 'light'} onSubmitEditing={() => { const then = save(); if (then) out(then); }} maxLength={200} />
      {found ? <Text style={s.hint}>{found.at ? 'Time found: ' + dayLabel(found.at) + ' ' + hm(found.at) + '. ' : ''}Saved as “{found.title}”.</Text> : null}
      {!event ? <View style={s.wrap}>{quickTimes().map(([l, t]) => <Chip key={l} label={l} on={when === t} onPress={() => pick(t)} />)}</View> : null}
      {event ? (
        <View style={s.row}><Text style={s.rowT}>All day</Text><Switch accessibilityLabel="All day" value={allDay} onValueChange={setAllDay} trackColor={{ true: C.green, false: C.track }} /></View>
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
      {!isNew ? <AfterEvent x={item} onRule={(q, words) => out(() => onRule(q, words))} /> : null}
      {!isNew ? <Tied notes={notes} x={item} onNote={(n) => {
        if (title !== item.title || at !== item.at || place !== (item.place || '') || repeat !== (item.repeat || '') || allDay !== !!item.allDay) { setError('Save your changes first, then open the note.'); return; }
        out(() => onNote(n));
      }} /> : null}
      {!isNew ? <View style={{ marginTop: 10 }}><Btn label={'Delete ' + item.type} kind="red" onPress={() => { if (series) setAsk({ word: 'Delete', one: () => onDelete(item, false), all: () => onDelete(item, true) }); else out(() => onDelete(item)); }} /></View> : null}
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

// ---------- show the panda: plans from a photo ----------
const SERVER = 'https://myday-panda.mydaypanda.workers.dev'; // the photo reader in server/
const TYPES = [['event', 'Event'], ['reminder', 'Reminder'], ['note', 'Note']];
const localDay = (t) => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const PHOTO_ERRORS = {
  'limit-phone': 'That was the last photo for today. The panda can read more tomorrow.',
  'limit-all': 'The panda has read all the photos it can for today. Try again tomorrow.',
  'too-big': 'That photo is too big. Try a screenshot of it.',
  offline: 'The panda could not be reached. Check your internet and try again.',
};
/** What the photo reader found, turned into things My day can save. Anything filled in for the user gets a `guess` that says so. */
function fromPhoto(found, now, source = 'photo') {
  return found.map((f, i) => {
    const row = { key: i, type: f.type, title: f.title, place: f.place || '', repeat: '', allDay: false, guess: '' };
    const today = dayStart(now), [h, m] = (f.start || '9:00').split(':').map(Number);
    let d = null;
    if (f.weekday !== null && f.weekday !== undefined) { row.repeat = 'weekly'; d = addDays(today, (f.weekday - today.getDay() + 7) % 7); }
    else if (f.date) { const p = f.date.split('-').map(Number); d = new Date(p[0], p[1] - 1, p[2]); }
    const on = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate(), h, m).getTime();
    if (d) row.at = on(d);
    else {
      row.at = on(today) > now && f.start ? on(today) : on(addDays(today, 1));
      if (f.type !== 'note') row.guess = f.start ? 'No date in the ' + source + ', so I put ' + dayLabel(row.at).toLowerCase() + '.' : 'No date or time in the ' + source + ', so I put tomorrow at 9:00.';
    }
    if (d && !f.start) { if (f.type === 'event') row.allDay = true; else if (f.type === 'reminder') row.guess = 'No time in the ' + source + ', so I put 9:00.'; }
    let len = 60;
    if (f.start && f.end) { const [eh, em] = f.end.split(':').map(Number); len = (eh * 60 + em - h * 60 - m + 1440) % 1440 || 60; }
    row.len = len;
    return row;
  });
}
const rowEnd = (r) => (r.allDay ? addDays(r.at, 1).getTime() : r.at + r.len * MIN);
/** [word for the user, whether to leave it unticked] */
function checkRow(r, items, now) {
  if (r.type === 'note') return ['', false];
  if (!r.repeat && (r.type === 'event' ? rowEnd(r) : r.at) <= now) return ['This has already passed.', true];
  const same = onDate(items, r.at);
  if (same.some((x) => x.at === r.at && x.title.trim().toLowerCase() === r.title.trim().toLowerCase())) return ['Already in My day.', true];
  const clash = r.type === 'event' && !r.allDay && same.find((x) => x.type === 'event' && !x.allDay && !x.done && x.at < rowEnd(r) && x.end > r.at);
  return [clash ? 'Same time as “' + clash.title + '”.' : '', false];
}
const rowWhen = (r) => (r.type === 'note' ? 'Saved in Notes' : [r.repeat ? 'Every ' + dayLabelFull(r.at) : dayLabel(r.at), r.allDay ? 'all day' : r.type === 'event' ? hm(r.at) + ' to ' + hm(rowEnd(r)) : hm(r.at), r.type === 'event' && r.place].filter(Boolean).join(' · '));
const dayLabelFull = (t) => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(t).getDay()];
function rowItem(r) {
  const title = r.title.trim(), id = newId();
  if (r.type === 'note') return { id, text: title, at: Date.now() };
  const at = r.type === 'event' && r.allDay ? dayStart(r.at).getTime() : r.at, x = { id, type: r.type, title, repeat: r.repeat };
  if (r.type === 'reminder') return { ...x, at: r.repeat ? nextTime({ repeat: r.repeat, at }, Date.now()) : at };
  return { ...x, at, end: r.allDay ? addDays(at, 1).getTime() : at + r.len * MIN, allDay: r.allDay, place: r.place };
}
async function shrink(asset) {
  const job = ImageManipulator.manipulate(asset.uri), long = Math.max(asset.width, asset.height);
  if (long > 1600) job.resize(asset.width >= asset.height ? { width: 1600 } : { height: 1600 });
  const out = await (await job.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.65, base64: true });
  return { uri: out.uri, width: out.width, height: out.height, base64: out.base64.replace(/^data:[^,]*,/, '') };
}
async function ask(url, options, signal) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 75000), end = () => stop.abort();
  signal.addEventListener('abort', end);
  try { return await fetch(url, { ...options, signal: stop.signal }); }
  finally { clearTimeout(t); signal.removeEventListener('abort', end); }
}
/** Why the ticked rows cannot be saved yet: [row, words], or null. */
function badRow(picked) {
  const bad = picked.find((r) => !r.title.trim()) || picked.find((r) => r.type === 'reminder' && !r.repeat && r.at <= Date.now());
  return bad ? [bad.key, bad.title.trim() ? '“' + bad.title.trim() + '”: ' + PAST : 'One of them has no name.'] : null;
}
/** What the panda found, to tick and correct. */
function FoundRows({ rows, open, setOpen, change, items, kinds }) {
  return rows.map((r) => {
      const [word] = checkRow(r, items, Date.now()), isOpen = open === r.key;
      return (
        <View key={r.key} style={[s.card, { backgroundColor: C.raise, padding: 12, marginBottom: 10, opacity: r.on || isOpen ? 1 : 0.6 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: r.on }} accessibilityLabel={'Add ' + r.title} hitSlop={10} onPress={() => { buzz(); change(r.key, { on: !r.on }); }}
              style={[s.check, { borderColor: r.on ? C.blue : C.dim }, r.on && { backgroundColor: C.blue }]}>{r.on ? <Ionicons name="checkmark" size={18} color={C.onBlue} /> : null}</Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={'Change ' + r.title} accessibilityState={{ expanded: isOpen }} style={{ flex: 1 }} onPress={() => { buzz(); smooth(); Keyboard.dismiss(); setOpen(isOpen ? null : r.key); }}>
              <Text style={s.itemT}>{r.title || 'No name'}</Text>
              <Text style={[s.dim, { marginTop: 2 }]}>{rowWhen(r)}</Text>
              {word || (r.guess && r.type !== 'note') ? <Text style={{ color: C.gold, fontSize: 14, marginTop: 3 }}>{[r.type !== 'note' && r.guess, word].filter(Boolean).join(' ')}</Text> : null}
            </Pressable>
            <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={C.dim} />
          </View>
          {isOpen ? (
            <View style={{ marginTop: 12 }}>
              <TextInput accessibilityLabel="Name" style={[s.input, { backgroundColor: C.sheet, fontSize: 17 }]} value={r.title} onChangeText={(title) => change(r.key, { title })} keyboardAppearance={C.dark ? 'dark' : 'light'} maxLength={200} />
              <View style={[s.wrap, { marginBottom: r.type === 'note' ? 0 : 8 }]}>{kinds.map(([k, l]) => <Chip key={k} label={l} on={r.type === k} onPress={() => change(r.key, { type: k, allDay: k === 'event' && r.allDay })} />)}</View>
              {r.type === 'note' ? null : <View style={[s.row, { marginBottom: 0 }]}><Text style={s.rowT}>When</Text><When label="When" value={r.at} mode={r.allDay ? 'date' : 'datetime'} onPick={(at) => change(r.key, { at, guess: '' })} /></View>}
              {r.type === 'note' ? null : <View style={[s.row, { marginBottom: 0 }]}><Text style={s.rowT}>Every week</Text><Switch accessibilityLabel="Every week" value={r.repeat === 'weekly'} onValueChange={(w) => change(r.key, { repeat: w ? 'weekly' : '' })} trackColor={{ true: C.green, false: C.track }} /></View>}
            </View>
          ) : null}
        </View>
      );
    });
}
function PhotoSheet({ set, items, pal, onChange, onClose, onAdd }) {
  const [step, setStep] = useState('pick'); // pick, allow, reading, check
  const [wish, setWish] = useState(null); // what to do once photo reading is allowed
  const [photo, setPhoto] = useState('');
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const stop = useRef(null);
  if (!stop.current) stop.current = new AbortController();
  useEffect(() => () => stop.current.abort(), []);
  const gone = () => stop.current.signal.aborted;

  function show(found) {
    const now = Date.now(), list = fromPhoto(found, now).map((r) => ({ ...r, on: !checkRow(r, items, now)[1] }));
    setRows(list); setOpen(null); setError('');
    if (list.length) { cheer(); setStep('check'); } else { setStep('pick'); setError('I could not find any plans in that photo. Try again closer up, with more light.'); }
  }
  async function take(camera) {
    if (busy) return;
    setError(''); setBusy(true);
    try {
      if (camera && NATIVE && !(await ImagePicker.requestCameraPermissionsAsync()).granted) { setError('The camera is not allowed. Turn it on in the iPhone Settings, or choose a photo instead.'); return; }
      const r = await (camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({ mediaTypes: ['images'], quality: 1 });
      if (gone() || r.canceled || !r.assets || !r.assets.length) return;
      const small = await shrink(r.assets[0]);
      if (gone()) return;
      setPhoto(small.uri); setStep('reading');
      const [answer, bad] = await tellPanda('/read', { photo: small.base64 }, set, onChange, stop.current.signal);
      if (gone()) return;
      if (answer && Array.isArray(answer.items)) show(answer.items);
      else { setStep('pick'); setError(bad || 'The panda could not read it this time. Try once more.'); }
    } catch (e) { if (!gone()) { setStep('pick'); setError('That photo could not be opened. Try another one.'); } }
    finally { if (!gone()) setBusy(false); }
  }
  const want = (camera) => { if (set.photoOk) take(camera); else { setWish({ camera }); setError(''); setStep('allow'); } };
  const change = (key, p) => { setError(''); setRows((l) => l.map((r) => (r.key === key ? { ...r, ...p } : r))); };
  const picked = rows.filter((r) => r.on);
  function add() {
    const bad = badRow(picked);
    if (!picked.length) { setError('Tick at least one.'); return null; }
    if (bad) { setOpen(bad[0]); setError(bad[1]); return null; }
    return () => onAdd(picked.map((r) => [r.type === 'note' ? 'notes' : 'items', rowItem(r)]));
  }
  const oops = error ? <Text accessibilityRole="alert" style={[s.hint, { color: C.red }]}>{error}</Text> : null;
  const face = (mood, act) => <View style={{ alignItems: 'center', paddingTop: 34, paddingBottom: 12 }}><Panda label="Panda reading" size={92} mood={mood} skin={pal.skin} wear={pal.wear} act={act} /></View>;

  return (
    <Sheet title={step === 'check' ? 'I found ' + rows.length : 'Show the panda'} onClose={onClose} action={step === 'check' && picked.length ? 'Add ' + picked.length : ''} onAction={add}>{(out) => {
      if (step === 'allow') {
        return (
          <Appear>
            {face('happy')}
            <Text style={[s.body, { marginBottom: 10 }]}>To read a photo, My day sends it over the internet to an AI (Google’s Gemma, running on Cloudflare).</Text>
            <Text style={[s.body, { marginBottom: 10 }]}>The photo is used only to find your plans. My day’s server does not keep it. You see what was found first, and nothing is added until you say so.</Text>
            <Text style={s.hint}>Please do not show photos with passwords, bank details or health papers. You can turn this off again in Options.</Text>
            <Btn label="Allow and continue" kind="blue" onPress={() => { onChange({ photoOk: true }); setStep('pick'); take(wish.camera); }} />
            <View style={{ marginTop: 8 }}><Btn label="Not now" onPress={() => setStep('pick')} /></View>
          </Appear>
        );
      }
      if (step === 'reading') return <Reading photo={photo} face={face} />;
      if (step === 'check') {
        return (
          <Appear>
            <Text style={s.hint}>I can misread things, so please check. Tap one to change it.</Text>
            <FoundRows rows={rows} open={open} setOpen={setOpen} change={change} items={items} kinds={TYPES} />
            {oops}
            <Btn label={picked.length ? 'Add ' + picked.length + ' to My day' : 'Nothing ticked'} kind="blue" disabled={!picked.length} onPress={() => { const then = add(); if (then) out(then); }} />
            <View style={{ marginTop: 8 }}><Btn label="Another photo" onPress={() => { setRows([]); setError(''); setStep('pick'); }} /></View>
          </Appear>
        );
      }
      return (
        <Appear>
          {face(error ? 'worried' : 'happy')}
          <Text style={[s.body, { textAlign: 'center', marginBottom: 16 }]}>Show me a timetable, a letter, a poster or a chat. I will find the plans in it.</Text>
          {oops}
          <Btn label="Take a photo" kind="blue" disabled={busy} onPress={() => want(true)} />
          <View style={{ marginTop: 8 }}><Btn label="Choose a photo" disabled={busy} onPress={() => want(false)} /></View>
        </Appear>
      );
    }}</Sheet>
  );
}
const READING = ['Let me have a look…', 'Hmm, looking for dates…', 'Checking the times…', 'Almost there…'];
function Reading({ photo, face }) {
  const [n, setN] = useState(0);
  useEffect(() => { const t = setInterval(() => setN((x) => x + 1), 3200); return () => clearInterval(t); }, []);
  return (
    <Appear style={{ alignItems: 'center', paddingBottom: 10 }}>
      <Image accessibilityLabel="Your photo" source={{ uri: photo }} style={{ width: 190, height: 190, borderRadius: 18, backgroundColor: C.raise }} resizeMode="cover" />
      {face('happy', { name: n % 2 ? 'nod' : 'munch', key: n })}
      <Text accessibilityLiveRegion="polite" style={s.body}>{READING[Math.min(n, READING.length - 1)]}</Text>
    </Appear>
  );
}

// ---------- waking up: alarms and the morning routine ----------
// Expo Go cannot use Apple's real alarms (AlarmKit), so here an alarm is a row of notifications until "I'm up" is pressed.
const RING_EVERY = 30e3, HOUR = 60 * MIN;
const STEP_MINS = [1, 2, 3, 5, 10, 15, 20, 25, 30, 45, 60];
const minsAt = (day, mins) => new Date(day).setHours(Math.floor(mins / 60), mins % 60, 0, 0);
const firstRing = (a) => { const t = minsAt(a.from, a.at); return t > a.from ? t : minsAt(addDays(a.from, 1), a.at); };
/** When this alarm goes off between two moments. An alarm without days rings once. */
function ringsOf(a, from, to) {
  if (!a.on) return [];
  if (!a.days.length) { const t = firstRing(a); return t >= from && t <= to ? [t] : []; }
  const out = [];
  for (let d = dayStart(from); d.getTime() <= to; d = addDays(d, 1)) {
    const t = minsAt(d, a.at);
    if (a.days.includes(d.getDay()) && t > a.from && t >= from && t <= to) out.push(t);
  }
  return out;
}
const alarmLive = (a, now) => a.on && (a.days.length > 0 || firstRing(a) > now);
// up to an hour early counts as up; earlier than that the alarm still rings, to be safe
const slept = (db, t) => !(db.up.at && !db.up.test && db.up.at > t - HOUR);
/** The alarm that is going off right now, or 0. */
function ringing(db, now) {
  const z = db.snooze, all = db.alarms.flatMap((a) => ringsOf(a, now - 3 * HOUR, now)).filter((t) => slept(db, t) && z.set < t);
  if (z.at && z.at <= now && z.at > now - 3 * HOUR) all.push(z.at);
  return all.length ? Math.max(...all) : 0;
}
function nextAlarms(db, now) {
  const all = db.alarms.flatMap((a) => ringsOf(a, now + 1, addDays(now, 8).getTime())).filter((t) => slept(db, t));
  if (db.snooze.at > now) all.push(db.snooze.at);
  return [...new Set(all)].sort((a, b) => a - b);
}
/** The nearest alarm keeps ringing for 6 minutes. Later ones get two rings each, until opening the app fills them up. */
function wakeRings(db, now) {
  const current = ringing(db, now), out = [];
  [current].filter(Boolean).concat(nextAlarms(db, now).slice(0, 5)).forEach((t, i) => {
    for (let k = 0; k < (i ? 2 : 12); k++) {
      const at = t + k * RING_EVERY;
      if (at > now) out.push({ id: 'wake' + t + '-' + k, at, kind: 'wake', title: k ? 'Still in bed?' : 'Good morning!', body: 'It is ' + hm(at) + '. Tap when you are up.' });
    }
  });
  return out;
}
/** What changes when you get up: the alarm stops and the routine starts from this minute. */
function getUp(d, now) {
  const test = !!d.snooze.test, today = d.items.filter((x) => x.type === 'routine' && sameDay(x.at, now)), keep = today.some((x) => x.done);
  let at = now;
  const steps = keep ? [] : d.routine.filter((r) => r.title.trim()).map((r) => { const x = { id: newId(), type: 'routine', title: r.title.trim(), at, end: at + r.min * MIN }; at = x.end; return x; });
  return {
    ...d, up: { at: now, test }, snooze: { at: 0, set: 0 },
    alarms: test ? d.alarms : d.alarms.map((a) => (a.on && !a.days.length && firstRing(a) <= now + HOUR ? { ...a, on: false } : a)),
    items: d.items.filter((x) => x.type !== 'routine' || (keep && today.includes(x))).concat(steps),
  };
}
const alarmWords = (a, now) => {
  if (!alarmLive(a, now)) return 'Off';
  if (!a.days.length) return 'Once, ' + dayLabel(firstRing(a)).toLowerCase();
  const k = [...a.days].sort().join('');
  return k === '0123456' ? 'Every day' : k === '12345' ? 'Weekdays' : k === '06' ? 'Weekends' : [1, 2, 3, 4, 5, 6, 0].filter((x) => a.days.includes(x)).map((x) => DAY_NAMES[x]).join(', ');
};
function WakeSheet({ db, now, onChange, onTest, onClose }) {
  const [allowed, setAllowed] = useState(true);
  const [text, setText] = useState('');
  const look = () => { if (NATIVE) Notifications.getPermissionsAsync().then((p) => setAllowed(p.granted)).catch(() => {}); };
  useEffect(() => { look(); const a = AppState.addEventListener('change', (st) => { if (st === 'active') look(); }); return () => a.remove(); }, []);
  const allow = async () => { const ok = await askToNotify().catch(() => false); setAllowed(ok); return ok; };
  const setAlarm = (id, p) => { onChange((d) => ({ alarms: d.alarms.map((a) => (a.id === id ? { ...a, ...p, from: Date.now() } : a)) })); if (p.on) allow().then((ok) => { if (ok) onChange(() => ({})); }); };
  const addAlarm = () => { buzz(); smooth(); onChange((d) => ({ alarms: [...d.alarms, { id: newId(), at: 7 * 60, days: d.alarms.length ? [] : [1, 2, 3, 4, 5], on: true, from: Date.now() }] })); allow().then((ok) => { if (ok) onChange(() => ({})); }); };
  const setStep = (id, p) => onChange((d) => ({ routine: d.routine.map((r) => (r.id === id ? { ...r, ...p } : r)) }));
  const more = (r, way) => { buzz(); const i = STEP_MINS.indexOf(r.min); setStep(r.id, { min: STEP_MINS[Math.max(0, Math.min(STEP_MINS.length - 1, i + way))] }); };
  const lift = (i) => { buzz(); smooth(); onChange((d) => { const l = [...d.routine]; [l[i - 1], l[i]] = [l[i], l[i - 1]]; return { routine: l }; }); };
  const addStep = () => { if (!text.trim()) return; smooth(); const r = { id: newId(), title: text.trim(), min: 5 }; onChange((d) => ({ routine: [...d.routine, r] })); setText(''); };
  const total = db.routine.reduce((n, r) => n + r.min, 0), next = nextAlarms(db, now)[0], upToday = db.up.at && sameDay(db.up.at, now);
  return (
    <Sheet title="Wake up" left="Close" onClose={onClose}>{(out) => <>
      {!allowed ? <View style={{ marginBottom: 12 }}><Text style={[s.hint, { color: C.red }]}>Notifications are off, so no alarm can ring.</Text><Btn label="Turn on notifications" kind="blue" onPress={() => allow().then((ok) => { if (ok) onChange(() => ({})); else Linking.openSettings().catch(() => {}); })} /></View> : null}
      {upToday ? <Text style={s.hint}>You got up at {hm(db.up.at)} today.</Text> : null}
      <Text style={[s.sec, { marginTop: 0 }]}>Alarms</Text>
      {db.alarms.map((a) => {
        const live = alarmLive(a, now);
        return (
          <View key={a.id} style={[s.card, { backgroundColor: C.raise, padding: 14, marginBottom: 10 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}><Text style={[s.big, { fontSize: 30, marginVertical: 0, opacity: live ? 1 : 0.5 }]}>{hm(minsAt(now, a.at))}</Text><Text style={s.dim}>{alarmWords(a, now)}</Text></View>
              {NATIVE ? <When label="Alarm time" mode="time" value={minsAt(now, a.at)} onPick={(t) => { const d = new Date(t); setAlarm(a.id, { at: d.getHours() * 60 + d.getMinutes(), on: true }); }} /> : null}
              <Switch accessibilityLabel={'Alarm ' + hm(minsAt(now, a.at))} value={live} onValueChange={(on) => setAlarm(a.id, { on })} trackColor={{ true: C.green, false: C.track }} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 12 }}>
              {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                const on = a.days.includes(d);
                return <Press key={d} box={{ flex: 1 }} accessibilityLabel={dayLabelFull(addDays(monday(now), (d + 6) % 7))} accessibilityState={{ selected: on }} onPress={() => { buzz(); setAlarm(a.id, { days: on ? a.days.filter((x) => x !== d) : [...a.days, d], on: true }); }}
                  style={{ height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.blue : C.sheet }}><Text style={{ color: on ? C.onBlue : C.text, fontSize: 14, fontWeight: '600' }}>{DAY_NAMES[d][0]}</Text></Press>;
              })}
              <IconBtn name="trash-outline" label="Delete alarm" color={C.red} onPress={() => { buzz(); smooth(); onChange((d) => ({ alarms: d.alarms.filter((x) => x.id !== a.id) })); }} />
            </View>
          </View>
        );
      })}
      <Btn label="Add alarm" kind={db.alarms.length ? 'grey' : 'blue'} onPress={addAlarm} />
      <Text style={[s.hint, { marginTop: 10 }]}>In this test version an alarm is a row of notifications for 6 minutes. It stays quiet if the iPhone is on silent or in a Sleep Focus, so keep your Clock alarm too.</Text>
      <Btn label="Try it: ring in 1 minute" onPress={async () => { if (NATIVE && !(await allow())) return; out(onTest); }} />
      <Text style={[s.sec, { marginTop: 18 }]}>Snooze</Text>
      <View style={s.wrap}>{[5, 9, 15].map((m) => <Chip key={m} label={m + ' min'} on={db.nap === m} onPress={() => onChange(() => ({ nap: m }))} />)}</View>
      <Text style={[s.sec, { marginTop: 0 }]}>Morning routine</Text>
      <Text style={s.hint}>{db.routine.length ? 'Starts the minute you press “I’m up” and takes ' + total + ' min.' + (next ? ' Up at ' + hm(next) + ' means ready at ' + hm(next + total * MIN) + '.' : '') : 'Add the small things you do every morning.'}</Text>
      {db.routine.map((r, i) => (
        <View key={r.id} style={[s.card, { backgroundColor: C.raise, paddingLeft: 14, paddingRight: 4, paddingVertical: 4, marginBottom: 8 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TextInput accessibilityLabel={"Step " + (i + 1)} style={{ flex: 1, minWidth: 0, color: C.text, fontSize: 16, fontWeight: '600', paddingVertical: 8 }} value={r.title} onChangeText={(title) => setStep(r.id, { title })} keyboardAppearance={C.dark ? 'dark' : 'light'} maxLength={80} />
            {i ? <IconBtn name="arrow-up" label={'Move ' + r.title + ' up'} onPress={() => lift(i)} /> : null}
            <IconBtn name="close" label={'Remove ' + r.title} color={C.red} onPress={() => { buzz(); smooth(); onChange((d) => ({ routine: d.routine.filter((x) => x.id !== r.id) })); }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[s.dim, { flex: 1 }]}>{r.min} min</Text>
            <IconBtn name="remove" label={'Shorter ' + r.title} onPress={() => more(r, -1)} /><IconBtn name="add" label={'Longer ' + r.title} onPress={() => more(r, 1)} />
          </View>
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput accessibilityLabel="New step" style={[s.input, { flex: 1, minWidth: 0, fontSize: 16 }]} value={text} onChangeText={setText} onSubmitEditing={addStep} placeholder="Feed the cat" placeholderTextColor={C.dim} returnKeyType="done" keyboardAppearance={C.dark ? 'dark' : 'light'} maxLength={80} />
        <Btn label="Add step" onPress={addStep} disabled={!text.trim()} />
      </View>
    </>}</Sheet>
  );
}
/** Covers the app while an alarm is going off. */
function WakeScreen({ db, now, look, pal, onUp, onSnooze }) {
  const inset = useSafeAreaInsets(), today = onDate(db.items, now).filter((x) => !x.done && x.type !== 'routine'), first = today.filter((x) => !x.allDay && x.at > now).sort((a, b) => a.at - b.at)[0];
  return (
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { backgroundColor: C.bg }]}>
      <LinearGradient colors={C.glow} locations={[0, 0.4, 0.6, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Backdrop look={look} on={db.set.alive} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, paddingTop: inset.top, paddingBottom: inset.bottom + 24 }}>
        <Text style={[s.clock, { fontSize: 76 }]}>{hm(now)}</Text>
        <Text style={[s.body, { textAlign: 'center', marginBottom: 28 }]}>{db.set.name.trim() ? 'Good morning, ' + db.set.name.trim() + '!' : 'Good morning!'}{first ? <> First today: <Text style={s.hot}>{first.title}</Text> at {hm(first.at)}.</> : null}</Text>
        <Panda label="Sleepy panda" size={130} mood="sleepy" skin={pal.skin} wear={pal.wear} />
        <View style={{ alignSelf: 'stretch', maxWidth: 420, width: '100%', marginHorizontal: 'auto', marginTop: 40, gap: 10 }}>
          <Press accessibilityLabel="I'm up" onPress={onUp} style={[s.btn, { minHeight: 64, borderRadius: 32, backgroundColor: C.blue }]}><Text style={[s.btnT, { color: C.onBlue, fontSize: 20 }]}>I’m up</Text></Press>
          <Btn air label={'Snooze ' + db.nap + ' min'} onPress={onSnooze} />
        </View>
      </View>
    </View>
  );
}

// ---------- the iPhone's own calendar: shown next to My day's items, read only, never copied into the saved data ----------
// Spoken to directly because expo-calendar's own JavaScript refuses to run in Expo Go, although the native part is there.
const phoneCalendar = () => requireOptionalNativeModule('ExpoCalendar');
const allowedBy = (p) => !!p && (p.granted || p.status === 'granted');
const isPhone = (id) => String(id).startsWith('cal:');
async function readCalendar(ranges) {
  const cal = phoneCalendar(), lists = await cal.getCalendarsAsync('event');
  const calendars = lists.map((c) => ({ id: c.id, title: c.title || 'Calendar', color: c.color || '#8e8e93' })), by = {}, out = {};
  calendars.forEach((c) => { by[c.id] = c; });
  if (!calendars.length) return { calendars, events: [] };
  const found = await Promise.all(ranges.map(([a, b]) => cal.getEventsAsync(new Date(a).toISOString(), new Date(b).toISOString(), calendars.map((c) => c.id))));
  found.flat().forEach((e) => {
    const at = new Date(e.startDate).getTime(), end = new Date(e.endDate).getTime(), c = by[e.calendarId];
    if (!c || !(at > 0) || !(end >= at) || e.status === 'canceled') return;
    const id = ('cal:' + e.id + ':' + at).replace(/@/g, '_');
    // an all-day event ends one second before midnight there, at midnight here
    out[id] = { id, type: 'event', title: (e.title || '').trim() || 'No title', at: e.allDay ? dayStart(at).getTime() : at, end: e.allDay ? addDays(Math.max(at, end - 1), 1).getTime() : end, allDay: !!e.allDay, place: (e.location || '').replace(/\s*\n\s*/g, ', '), cal: c };
  });
  return { calendars, events: Object.values(out) };
}
/** Phone events that should be on screen: from calendars that are on, and not already in My day under the same name and time. */
function phoneItems(db, events) {
  if (!db.set.cal || !events.length) return [];
  const own = new Set(db.items.filter((x) => !x.repeat).map((x) => x.at + x.title.trim().toLowerCase()));
  return events.filter((x) => !db.set.calOff.includes(x.cal.id) && !own.has(x.at + x.title.toLowerCase())).map((x) => (db.calDone[x.id] ? { ...x, done: true } : x));
}
function CalendarOptions({ set, phone, onAllow, onChange }) {
  if (!phoneCalendar()) return <Text style={s.hint}>This version of Expo Go cannot read the iPhone’s calendar.</Text>;
  return (
    <>
      <Row label="Show my iPhone calendar"><Switch accessibilityLabel="Show my iPhone calendar" value={set.cal} trackColor={{ true: C.green, false: C.track }} onValueChange={(on) => { if (on) onAllow(); else onChange({ cal: false }); }} /></Row>
      {phone.problem ? <Text accessibilityRole="alert" style={[s.hint, { color: C.red }]}>{phone.problem}</Text> : null}
      {phone.denied ? <View style={{ marginBottom: 10 }}><Btn label="Open iPhone Settings" onPress={() => Linking.openSettings().catch(() => {})} /></View> : null}
      {set.cal ? phone.calendars.map((c) => {
        const on = !set.calOff.includes(c.id);
        return (
          <View key={c.id} style={[s.row, { marginBottom: 2 }]}><View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c.color, marginRight: 10 }} /><Text numberOfLines={1} style={[s.rowT, { flex: 1, fontSize: 16 }]}>{c.title}</Text>
            <Switch accessibilityLabel={'Show ' + c.title} value={on} trackColor={{ true: C.green, false: C.track }} onValueChange={() => onChange({ calOff: on ? [...set.calOff, c.id] : set.calOff.filter((x) => x !== c.id) })} /></View>
        );
      }) : null}
      <Text style={s.hint}>My day only looks at these events. It does not change them or send them anywhere, and keeps only how many there were, for your year. A Google calendar shows up too if it is added in the iPhone’s Settings.</Text>
    </>
  );
}
function PhoneEventSheet({ x, notes, onNote, onRule, onHide, onClose }) {
  const lastDay = x.allDay ? addDays(x.end, -1) : new Date(x.end), long = !sameDay(x.at, lastDay);
  return (
    <Sheet title="From your iPhone" left="Close" onClose={onClose}>{(out) => <>
      <Text style={s.big}>{x.title}</Text>
      <Text style={[s.body, { marginBottom: 4 }]}>{x.allDay ? dayLabel(x.at) + (long ? ' to ' + dayLabel(lastDay) : '') + ', all day' : dayLabel(x.at) + ' ' + hm(x.at) + ' to ' + (long ? dayLabel(x.end) + ' ' : '') + hm(x.end)}</Text>
      {x.place ? <Text style={[s.body, { marginBottom: 4 }]}>{x.place}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4, marginBottom: 16 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: x.cal.color }} /><Text style={s.dim}>{x.cal.title}</Text></View>
      <AfterEvent x={x} onRule={(q, words) => out(() => onRule(q, words))} />
      <Tied notes={notes} x={x} onNote={(n) => out(() => onNote(n))} />
      <Btn label="Change it in Calendar" kind="blue" onPress={() => out(() => Linking.openURL('calshow:' + Math.round(x.at / 1000 - 978307200)).catch(() => {}))} />
      <View style={{ marginTop: 8 }}><Btn label={'Hide “' + x.cal.title + '”'} onPress={() => out(() => onHide(x.cal))} /></View>
    </>}</Sheet>
  );
}

// ---------- notes: how they are built ----------
// A note is a list of blocks: text, h (heading), bullet, check, photo, voice and draw. `text` is a plain copy, for searching and for older versions.
const LISTY = ['h', 'bullet', 'check'], MEDIA = ['photo', 'voice', 'draw'];
const isMedia = (b) => MEDIA.includes(b.k);
const line = (k = 'text', t = '', more) => ({ id: newId(), k, t, ...more });
function textToBlocks(text) {
  const out = [];
  String(text || '').split('\n').forEach((row) => {
    const m = /^\s*(?:([-•*])|(☐|\[ ?\])|(☑|\[x\]))\s+(.*)$/i.exec(row), last = out[out.length - 1];
    if (m) out.push(line(m[1] ? 'bullet' : 'check', m[4], m[3] ? { done: true } : undefined));
    else if (last && last.k === 'text') last.t += '\n' + row;
    else out.push(line('text', row));
  });
  return out;
}
const blocksOf = (n) => (n.blocks && n.blocks.length ? n.blocks : textToBlocks(n.text));
const asText = (blocks) => blocks.filter((b) => !isMedia(b) && b.t.trim()).map((b) => (b.k === 'bullet' ? '• ' : b.k === 'check' ? (b.done ? '☑ ' : '☐ ') : '') + b.t.trim()).join('\n');
const isEmptyNote = (title, blocks) => !title.trim() && !blocks.some((b) => isMedia(b) || b.t.trim());
const clip = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);
function noteName(n) {
  if (n.title) return n.title;
  const bl = blocksOf(n), b = bl.find((x) => !isMedia(x) && x.t.trim()), m = bl.find(isMedia);
  return b ? clip(b.t.trim().split('\n')[0], 80) : m ? { photo: 'Photo', voice: 'Voice note', draw: 'Drawing' }[m.k] : 'Empty note';
}
/** The words of a note without the line already used as its name. */
function noteRest(n) {
  if (n.title) return blocksOf(n);
  const bl = blocksOf(n), i = bl.findIndex((x) => !isMedia(x) && x.t.trim());
  if (i < 0) return bl;
  const cut = bl[i].t.indexOf('\n');
  return [...bl.slice(0, i), ...(cut < 0 ? [] : [{ ...bl[i], t: bl[i].t.slice(cut + 1), b: cutBold(bl[i].b, cut + 1, bl[i].t.length) }]), ...bl.slice(i + 1)];
}
/** The part worth showing next to an event: what is written, not the title, and nothing already ticked. */
function noteGist(n) {
  const b = blocksOf(n).find((x) => !isMedia(x) && x.k !== 'h' && !x.done && x.t.trim());
  return b ? clip(b.t.trim().split('\n')[0], 90) : noteName(n);
}
// bold is kept as [from, to] pairs next to the text
const joinBold = (l) => l.filter(([a, z]) => z > a).sort((a, b) => a[0] - b[0]).reduce((o, [a, z]) => { const p = o[o.length - 1]; if (p && a <= p[1]) p[1] = Math.max(p[1], z); else o.push([a, z]); return o; }, []);
const cutBold = (l = [], from, to) => joinBold(l.map(([a, z]) => [Math.max(a, from) - from, Math.min(z, to) - from]));
const isBold = (l = [], s1, e) => (e > s1 ? l.some(([a, z]) => a <= s1 && z >= e) : l.some(([a, z]) => a < s1 && z >= s1));
function flipBold(l = [], s1, e) {
  if (!isBold(l, s1, e)) return joinBold([...l, [s1, e]].map((x) => [...x]));
  return joinBold(l.flatMap(([a, z]) => [[a, Math.min(z, s1)], [Math.max(a, e), z]]));
}
/** Keeps bold on the right letters after an edit. New letters follow the one before them, unless `want` says otherwise. */
function moveBold(l = [], was, now, want) {
  let p = 0, q = 0;
  while (p < was.length && p < now.length && was[p] === now[p]) p += 1;
  while (q < was.length - p && q < now.length - p && was[was.length - 1 - q] === now[now.length - 1 - q]) q += 1;
  const end = was.length - q, put = now.length - q - p, d = now.length - was.length;
  const out = l.flatMap(([a, z]) => [[a, Math.min(z, p)], [Math.max(a, end) + d, z + d]]);
  if (put > 0 && (want === null || want === undefined ? isBold(l, p, p) : want)) out.push([p, p + put]);
  return joinBold(out);
}
function boldParts(t, l) {
  const out = [];
  let i = 0;
  joinBold((l || []).map((x) => [...x])).forEach(([a, z]) => { if (a > i) out.push([t.slice(i, a), false]); if (z > a) out.push([t.slice(a, z), true]); i = z; });
  if (i < t.length) out.push([t.slice(i), false]);
  return out.filter((x) => x[0]);
}
/** A heading, bullet or tick line holds one line only: Enter or a paste with several lines makes new ones of the same kind. */
function breakLine(b) {
  let i = 0;
  const parts = b.t.split('\n').map((r) => { const from = i; i += r.length + 1; return line(b.k, r, { b: cutBold(b.b, from, from + r.length) }); });
  if (b.k === 'h') parts.slice(1).forEach((x) => { x.k = 'text'; });
  if (b.done) (parts.find((x) => x.t) || parts[0]).done = true;
  return parts;
}
function splitLine(b, s1, e) {
  const t = b.t.slice(0, s1) + '\n' + b.t.slice(e);
  return breakLine({ ...b, t, b: moveBold(b.b, b.t, t) });
}
/** Changes the lines touched by the cursor into `kind`, or back into plain text when they already are. */
function setLineKind(blocks, id, s1, e, kind) {
  const i = blocks.findIndex((x) => x.id === id), b = blocks[i];
  if (!b || isMedia(b)) return { blocks };
  if (b.k !== 'text' || !b.t.includes('\n')) {
    const next = { ...b, k: b.k === kind ? 'text' : kind };
    return { blocks: blocks.map((x) => (x === b ? next : x)), focus: { id, at: s1 } };
  }
  const from = b.t.lastIndexOf('\n', s1 - 1) + 1, stop = b.t.indexOf('\n', e), to = stop < 0 ? b.t.length : stop, out = [];
  if (from > 0) out.push({ ...b, id: newId(), t: b.t.slice(0, from - 1), b: cutBold(b.b, 0, from - 1) });
  let at = from, focus = null;
  b.t.slice(from, to).split('\n').forEach((r) => { const x = line(kind, r, { b: cutBold(b.b, at, at + r.length) }); if (!focus || e >= at) focus = { id: x.id, at: Math.max(0, Math.min(r.length, e - at)) }; out.push(x); at += r.length + 1; });
  const mine = out.find((x) => x.id === focus.id);
  mine.id = id; focus.id = id;
  if (to < b.t.length) out.push(line('text', b.t.slice(to + 1), { b: cutBold(b.b, to + 1, b.t.length) }));
  return { blocks: [...blocks.slice(0, i), ...out, ...blocks.slice(i + 1)], focus };
}
const withEnd = (blocks) => (!blocks.length || isMedia(blocks[blocks.length - 1]) ? [...blocks, line()] : blocks);
// The line with the cursor always keeps its id: the same field stays in use, so the keyboard never closes and opens again.
/** Backspace at the very start of a line: a list line becomes plain text, a plain one joins the line above. */
function joinUp(blocks, id) {
  const i = blocks.findIndex((x) => x.id === id), b = blocks[i], up = blocks[i - 1];
  if (!b) return null;
  if (b.k !== 'text') return { blocks: blocks.map((x) => (x === b ? { ...b, k: 'text', done: false } : x)), focus: { id, at: 0 } };
  if (!up || (isMedia(up) && (b.t || i === blocks.length - 1))) return null;
  if (isMedia(up)) return { blocks: blocks.filter((x) => x !== b) };
  const n = up.t.length, one = { ...up, id: b.id, t: up.t + b.t, b: joinBold([...(up.b || []).map((x) => [...x]), ...(b.b || []).map(([a, z]) => [a + n, z + n])]) };
  return { blocks: blocks.flatMap((x) => (x === up ? [one] : x === b ? [] : [x])), focus: { id: one.id, at: n } };
}
/** Puts photos, recordings, drawings or lines after the line with the cursor, or at the end. */
function insertAt(blocks, sel, add) {
  let i = sel ? blocks.findIndex((x) => x.id === sel.id) : -1;
  if (i < 0) { i = blocks.length - 1; while (i > 0 && !isMedia(blocks[i]) && !blocks[i].t) i -= 1; }
  const b = blocks[i], before = blocks.slice(0, i), after = blocks.slice(i + 1);
  if (!b) return withEnd([...add]);
  if (isMedia(b) || b.t) {
    const cut = b.k === 'text' && sel && sel.id === b.id ? b.t.indexOf('\n', sel.e) : -1;
    if (cut < 0) before.push(b);
    else { before.push({ ...b, id: newId(), t: b.t.slice(0, cut), b: cutBold(b.b, 0, cut) }); after.unshift(line('text', b.t.slice(cut + 1), { b: cutBold(b.b, cut + 1, b.t.length) })); }
  }
  return withEnd([...before, ...add, ...after]);
}
/** Lines from the AI: plain ones next to each other become one piece of text. */
const linesToBlocks = (lines) => lines.reduce((o, l) => { const p = o[o.length - 1]; if (l.k === 'text' && p && p.k === 'text') p.t += '\n' + l.t; else o.push(line(l.k, l.t)); return o; }, []);
/** Lines with a day or time in them that is still to come. */
const MONEY = /[$€£]|\b(costs?|price|ft|huf|eur|usd|ára?|fizet\w*)\b/i;
function plansIn(b, now) {
  if (isMedia(b) || b.k === 'h' || b.done) return [];
  return b.t.split('\n').map((t) => t.trim()).filter((t) => t.length > 3 && t.length <= 160).flatMap((t) => {
    if (MONEY.test(t) && !/:\d\d/.test(t)) return [];
    const f = readTime(t);
    return f && f.at > now && f.title ? [{ ...f, line: t }] : [];
  }).slice(0, 4);
}

// colours that sit well in the day and night themes: [name, day, night]
const TINTS = { rose: ['Rose', '#fbe4e6', '#54304d'], sand: ['Sand', '#faecd0', '#4c4233'], mint: ['Mint', '#dcefdc', '#25493f'], sky: ['Sky', '#dbe8fa', '#1f4468'], lilac: ['Lilac', '#e9e2f8', '#423a78'], clay: ['Clay', '#f3dccb', '#553a33'] };
const tintOf = (id) => (TINTS[id] ? TINTS[id][C.dark ? 2 : 1] : undefined);
const softOn = (id) => (TINTS[id] ? C.text + 'c8' : C.dim); // small text on a coloured note

// notes tied to something in the calendar; every day of a repeating event shares them
const keyOf = (x) => (x.cal ? x.id.slice(0, x.id.lastIndexOf(':')) : String(x.id).split('@')[0]);
const notesFor = (notes, x) => (notes || []).filter((n) => n.on && n.on.key === keyOf(x));

// photos and recordings live as files next to the app's data; only the file's name is kept in the note, because the folder can move after an update
// The iPhone's file part is used directly: expo-file-system itself cannot be loaded by Expo's Snack website.
const files = () => requireOptionalNativeModule('FileSystem');
const noteDir = () => files().documentDirectory.replace(/\/*$/, '/') + 'notes/';
const fileOf = (f) => { if (!f || /^[a-z]+:/i.test(f)) return f; const fs = files(); return fs ? noteDir() + f : ''; };
async function keepFile(uri, ext) {
  if (!NATIVE) {
    const blob = await (await fetch(uri)).blob();
    return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
  }
  const fs = files(), dir = new fs.FileSystemDirectory(noteDir()), name = newId() + '.' + ext;
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  await new fs.FileSystemFile(uri).copy(new fs.FileSystemFile(noteDir() + name), {});
  return name;
}
/** Removes files no note uses any more. Only ones older than a day, so an undo or an open note never loses anything. */
function sweepFiles(notes, all) {
  const fs = NATIVE && files();
  if (!fs) return;
  try {
    const dir = new fs.FileSystemDirectory(noteDir()), used = new Set(notes.flatMap((n) => (n.blocks || []).map((b) => b.f).filter(Boolean)));
    if (!dir.exists) return;
    dir.listAsRecords().forEach((r) => {
      const name = r.uri.split('/').pop(), made = parseInt(name.slice(0, 8), 36);
      if (!r.isDirectory && !used.has(name) && (all || (made > 0 && made < Date.now() - 24 * 60 * MIN))) new fs.FileSystemFile(r.uri).delete();
    });
  } catch (e) { /* tidying up can wait */ }
}
const mmss = (ms) => { const n = Math.max(0, Math.round(ms / 1000)); return Math.floor(n / 60) + ':' + pad(n % 60); };

// ---------- notes: writing one ----------
function Tool({ name, label, on, onPress, letter }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }} onPress={onPress} hitSlop={{ top: 6, bottom: 6 }}
      style={({ pressed }) => [s.tool, on && { backgroundColor: C.blue }, pressed && !on && { backgroundColor: C.on }]}>
      {letter ? <Text style={{ color: on ? C.onBlue : C.text, fontSize: 20, fontWeight: '800' }}>{letter}</Text> : <Ionicons name={name} size={22} color={on ? C.onBlue : C.text} />}
    </Pressable>
  );
}
const Bold = ({ t, b }) => boldParts(t, b).map(([x, on], i) => (on ? <Text key={i} style={{ fontWeight: '700' }}>{x}</Text> : x));
const DOTS = { minHeight: 28, justifyContent: 'center' };

/** One line (or piece of text) of a note. */
function WriteLine({ b, soft, first, box, hint, onType, onEnter, onKey, onSel, onFocus, onTick }) {
  const big = b.k === 'h', extra = NATIVE ? {} : { rows: Math.max(1, b.t.split('\n').length) };
  const input = (
    <TextInput ref={box} autoFocus={first} multiline scrollEnabled={false} accessibilityLabel={{ h: 'Heading', bullet: 'List point', check: 'To do', text: 'Text' }[b.k]} selectionColor={C.blue}
      style={[s.write, big && { fontSize: 21, fontWeight: '700' }, b.k !== 'text' && !big && { flex: 1, minWidth: 0 }, b.done && { textDecorationLine: 'line-through', color: soft }]}
      {...(NATIVE ? {} : { value: b.t })} {...extra} onChangeText={onType} submitBehavior={b.k === 'text' ? 'newline' : 'submit'} onSubmitEditing={b.k === 'text' ? undefined : onEnter}
      onKeyPress={onKey} onSelectionChange={(e) => onSel(e.nativeEvent.selection)} onFocus={onFocus} placeholder={hint} placeholderTextColor={soft} keyboardAppearance={C.dark ? 'dark' : 'light'}>
      {NATIVE && b.t ? <Text><Bold t={b.t} b={b.b} /></Text> : null}
    </TextInput>
  );
  return (
    <View style={b.k === 'text' || big ? null : { flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
      {b.k === 'bullet' ? <View style={DOTS}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.gold, marginHorizontal: 9 }} /></View> : null}
      {b.k === 'check' ? (
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!b.done }} accessibilityLabel={(b.done ? 'Untick ' : 'Tick ') + (b.t || 'empty line')} hitSlop={{ top: 6, bottom: 6, left: 12, right: 6 }} onPress={onTick} style={{ paddingTop: 3 }}>
          <Pop on={!!b.done} style={[s.tick, { borderColor: b.done ? C.green : soft }, b.done && { backgroundColor: C.green }]}>{b.done ? <Ionicons name="checkmark" size={15} color={C.dark ? '#000000' : '#ffffff'} /> : null}</Pop>
        </Pressable>
      ) : null}
      {input}
    </View>
  );
}

// ---------- drawing ----------
const INKS = [['ink', 'Ink'], ['#e5534b', 'Red'], ['#e08a2c', 'Orange'], ['#3c9d5d', 'Green'], ['#3f86ee', 'Blue'], ['#a266dd', 'Purple']];
const PENS = [[3, 'Thin'], [7, 'Medium'], [15, 'Thick']];
const inkOf = (c) => (c === 'ink' ? C.text : c);
const strokePath = (p) => {
  if (p.length < 3) return 'M' + p[0] + ' ' + p[1] + 'l0.1 0.1';
  let d = 'M' + p[0] + ' ' + p[1];
  for (let i = 2; i < p.length - 2; i += 2) d += 'Q' + p[i] + ' ' + p[i + 1] + ' ' + (p[i] + p[i + 2]) / 2 + ' ' + (p[i + 1] + p[i + 3]) / 2;
  return d + 'L' + p[p.length - 2] + ' ' + p[p.length - 1];
};
const Stroke = React.memo(function Stroke({ x, color }) { return <Path d={strokePath(x.p)} stroke={color} strokeWidth={x.w} strokeLinecap="round" strokeLinejoin="round" fill="none" />; });
/** The part of the page that was drawn on, so a small sketch does not leave a big empty space in the note. */
function sketchView(b) {
  const xs = b.strokes.flatMap((x) => x.p.filter((v, i) => i % 2)), wide = Math.max(...b.strokes.map((x) => x.w));
  const top = Math.max(0, Math.min(...xs) - wide - 12), end = Math.min(b.h, Math.max(...xs) + wide + 12), h = Math.min(b.h, Math.max(end - top, b.w * 0.3));
  return [Math.min(top, b.h - h), h];
}
function Sketch({ b, style }) {
  const [y, h] = useMemo(() => sketchView(b), [b]);
  return <View pointerEvents="none" style={[{ width: '100%', aspectRatio: b.w / h, backgroundColor: C.dark ? C.bg : '#ffffff' }, style]}><Svg width="100%" height="100%" viewBox={'0 ' + y + ' ' + b.w + ' ' + h}>{b.strokes.map((x, i) => <Stroke key={i} x={x} color={inkOf(x.c)} />)}</Svg></View>;
}
const near = (p, x, y, r) => {
  if (p.length === 2) return Math.hypot(p[0] - x, p[1] - y) < r;
  for (let i = 0; i < p.length - 2; i += 2) {
    const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], k = Math.max(0, Math.min(1, ((x - p[i]) * dx + (y - p[i + 1]) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(p[i] + k * dx - x, p[i + 1] + k * dy - y) < r) return true;
  }
  return false;
};
function DrawView({ block, onChange }) {
  const [strokes, setStrokes] = useState(block ? block.strokes : []), [past, setPast] = useState([]);
  const [size, setSize] = useState(block ? { w: block.w, h: block.h } : null), [room, setRoom] = useState(null);
  const [color, setColor] = useState('ink'), [pen, setPen] = useState(3), [rub, setRub] = useState(false), [live, setLive] = useState(null);
  const at = useRef({}).current;
  Object.assign(at, { strokes, color, pen, rub });
  const paper = size || room, fit = room && paper ? Math.min(room.w / paper.w, room.h / paper.h) : 1;
  at.fit = fit; at.paper = paper;
  const keep = (next, was = at.strokes) => { at.strokes = next; setPast((l) => [...l.slice(-39), was]); setStrokes(next); if (!size && at.paper) setSize(at.paper); onChange({ ...at.paper, strokes: next }); };
  at.keep = keep;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onStartShouldSetPanResponderCapture: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      const t = e.nativeEvent;
      at.from = { x: t.locationX, y: t.locationY, px: t.pageX, py: t.pageY, id: t.identifier }; at.before = at.strokes; at.line = null;
      point(t);
    },
    onPanResponderMove: (e) => { const t = e.nativeEvent.changedTouches && e.nativeEvent.changedTouches.length ? e.nativeEvent.changedTouches.find((x) => x.identifier === at.from.id) : e.nativeEvent; if (t) point(t); },
    onPanResponderRelease: () => lift(), onPanResponderTerminate: () => lift(),
  })).current;
  function point(t) {
    if (!at.paper || !at.from) return;
    const put1 = (v, max) => Math.round(Math.max(0, Math.min(max, v / at.fit)) * 10) / 10;
    const x = put1(at.from.x + t.pageX - at.from.px, at.paper.w), y = put1(at.from.y + t.pageY - at.from.py, at.paper.h);
    if (at.rub) { const left = at.strokes.filter((k) => !near(k.p, x, y, k.w / 2 + 12)); if (left.length !== at.strokes.length) { buzz(); at.strokes = left; setStrokes(left); } return; }
    if (!at.line) at.line = { c: at.color, w: at.pen, p: [x, y] };
    else { const p = at.line.p; if (Math.hypot(p[p.length - 2] - x, p[p.length - 1] - y) < 2) return; at.line = { ...at.line, p: [...p, x, y] }; }
    setLive(at.line);
  }
  function lift() {
    if (at.rub) { if (at.strokes !== at.before) at.keep(at.strokes, at.before); } else if (at.line) at.keep([...at.strokes, at.line]);
    at.line = null; at.from = null; setLive(null);
  }
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} onLayout={(e) => { const l = e.nativeEvent.layout; if (l.width > 0 && l.height > 0) setRoom({ w: Math.round(l.width), h: Math.round(l.height) }); }}>
        {paper ? (
          <View {...pan.panHandlers} accessible accessibilityLabel="Drawing page" testID="page" style={{ width: paper.w * fit, height: paper.h * fit, borderRadius: 18, overflow: 'hidden', backgroundColor: C.dark ? C.bg : '#ffffff', borderWidth: 1, borderColor: C.line }}>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}><Svg width="100%" height="100%" viewBox={'0 0 ' + paper.w + ' ' + paper.h}>{strokes.map((x, i) => <Stroke key={i} x={x} color={inkOf(x.c)} />)}{live ? <Stroke x={live} color={inkOf(live.c)} /> : null}</Svg></View>
            {!strokes.length && !live ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><Text style={s.dim}>Draw here with your finger</Text></View> : null}
          </View>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
        {INKS.map(([c, l]) => (
          <Pressable key={c} accessibilityRole="button" accessibilityLabel={l} accessibilityState={{ selected: !rub && color === c }} hitSlop={6} onPress={() => { buzz(); setColor(c); setRub(false); }}
            style={[s.ink, { borderColor: !rub && color === c ? C.blue : 'transparent' }]}><View style={{ flex: 1, borderRadius: 20, backgroundColor: inkOf(c) }} /></Pressable>
        ))}
      </View>
      <View style={[s.tools, { marginTop: 10 }]}>
        {PENS.map(([w, l]) => <Pressable key={w} accessibilityRole="button" accessibilityLabel={l + ' pen'} accessibilityState={{ selected: !rub && pen === w }} onPress={() => { buzz(); setPen(w); setRub(false); }} style={[s.tool, !rub && pen === w && { backgroundColor: C.blue }]}><View style={{ width: w + 4, height: w + 4, borderRadius: 12, backgroundColor: !rub && pen === w ? C.onBlue : C.text }} /></Pressable>)}
        <Tool name="backspace-outline" label="Eraser" on={rub} onPress={() => { buzz(); setRub(!rub); }} />
        <Tool name="arrow-undo-outline" label="Undo line" onPress={() => { if (!past.length) return; buzz(); const last = past[past.length - 1]; setPast(past.slice(0, -1)); setStrokes(last); onChange({ ...at.paper, strokes: last }); }} />
        <Tool name="trash-outline" label="Clear page" onPress={() => { if (strokes.length) { buzz(); keep([]); } }} />
      </View>
    </View>
  );
}

// ---------- voice ----------
const BARS = 40, MAX_TALK = 10 * MIN;
const Bars = ({ levels, part = 1, color }) => <View style={s.bars}>{levels.map((l, i) => <View key={i} style={{ flex: 1, height: 3 + l * 2.6, borderRadius: 2, backgroundColor: i / levels.length < part ? color || C.blue : C.track }} />)}</View>;
/** Any number of loudness values squeezed or stretched to `BARS`. */
const toBars = (l) => Array.from({ length: BARS }, (_, i) => { const part = l.slice(Math.floor((i * l.length) / BARS), Math.max(Math.floor((i * l.length) / BARS) + 1, Math.floor(((i + 1) * l.length) / BARS))); return part.length ? Math.max(...part) : 0; });
const SOUND = { ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, bitRate: 64000, isMeteringEnabled: true };
function Recorder({ stopper, onDone, onClose }) {
  const rec = useAudioRecorder(SOUND), st = useAudioRecorderState(rec, 120);
  const [step, setStep] = useState('wait'), [error, setError] = useState(''), levels = useRef([]), went = useRef(0), over = useRef(false), live = useRef(true);
  const quiet = () => setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
  useEffect(() => {
    (async () => {
      const p = await requestRecordingPermissionsAsync();
      if (!live.current) return;
      if (!p.granted) { setError('The microphone is not allowed. Turn it on for this app in the iPhone’s Settings.'); return; }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await rec.prepareToRecordAsync();
      if (!live.current) return;
      rec.record(); buzz(); setStep('on');
    })().catch(() => { if (live.current) setError('Recording could not start. Close other apps that use the microphone and try again.'); });
    return () => { live.current = false; if (!over.current) quiet(); };
  }, []);
  useEffect(() => {
    if (step !== 'on') return;
    if (st.isRecording) { went.current = st.durationMillis; levels.current.push(Math.max(0, Math.min(9, Math.round(((st.metering === undefined ? -30 : st.metering) + 50) / 5)))); if (st.durationMillis >= MAX_TALK) finish(); }
    else if (went.current > 1500) finish(); // a call or another app stopped it
  }, [st.durationMillis, st.isRecording]);
  async function finish() {
    if (over.current || step !== 'on') return;
    over.current = true;
    const time = Math.max(went.current, st.durationMillis || 0), first = rec.uri;
    try {
      await rec.stop();
      quiet(); buzz();
      let uri = first;
      try { uri = rec.uri || first; } catch (e) { /* already let go: the first address is still right */ }
      if (time < 500 || !uri) { onClose(); return; }
      const f = await keepFile(uri, 'm4a');
      onDone({ id: newId(), k: 'voice', f, ms: Math.round(time), levels: toBars(levels.current) });
    } catch (e) { over.current = false; quiet(); if (live.current) { setStep('wait'); setError('That recording could not be saved.'); } }
  }
  stopper.current = step === 'on' ? finish : null;
  useEffect(() => () => { stopper.current = null; }, []);
  if (error) return <Appear><Text accessibilityRole="alert" style={[s.hint, { color: C.red }]}>{error}</Text><View style={s.acts}><Btn flex label="Close" onPress={onClose} />{NATIVE && /Settings/.test(error) ? <Btn flex label="Open Settings" kind="blue" onPress={() => Linking.openSettings().catch(() => {})} /> : null}</View></Appear>;
  const last = levels.current.slice(-BARS);
  return (
    <Appear style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: step === 'on' ? C.red : C.track }} />
      <Text accessibilityLabel="Recording time" style={[s.itemT, { fontVariant: ['tabular-nums'] }]}>{mmss(st.durationMillis || 0)}</Text>
      <Bars levels={[...Array(BARS - last.length).fill(0), ...last]} color={C.red} />
      <Press accessibilityLabel="Stop recording" onPress={finish} disabled={step !== 'on'} style={[s.playB, { backgroundColor: C.red }]}><Ionicons name="stop" size={20} color={C.dark ? '#000000' : '#ffffff'} /></Press>
    </Appear>
  );
}
function Voice({ b, onMore }) {
  const player = useAudioPlayer(fileOf(b.f)), st = useAudioPlayerStatus(player), [bad, setBad] = useState(false);
  useEffect(() => { if (st.didJustFinish) { player.pause(); player.seekTo(0).catch(() => {}); } }, [st.didJustFinish]);
  const on = st.playing && !st.didJustFinish, at = st.didJustFinish ? 0 : (st.currentTime || 0) * 1000;
  async function press() {
    buzz(); setBad(false);
    try {
      if (on) { player.pause(); return; }
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (at >= b.ms - 80) await player.seekTo(0);
      player.play();
    } catch (e) { setBad(true); }
  }
  return (
    <View style={[s.media, { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, backgroundColor: C.on }]}>
      <Press accessibilityLabel={on ? 'Pause voice note' : 'Play voice note'} onPress={press} style={[s.playB, { backgroundColor: C.blue }]}><Ionicons name={on ? 'pause' : 'play'} size={20} color={C.onBlue} /></Press>
      <Bars levels={b.levels} part={at > 0 ? Math.min(1, at / b.ms) : 1} />
      <Text style={[s.dim, { color: bad ? C.red : C.text, fontVariant: ['tabular-nums'] }]}>{bad ? 'Cannot play' : mmss(at > 0 ? at : b.ms)}</Text>
      <Dots label="Voice note options" onPress={onMore} />
    </View>
  );
}
/** A small menu that grows out of the corner it was opened from: [icon, label, what it does, red?]. */
function PopMenu({ items, style, from = 'top right' }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { (still ? slideTo(v, 1) : Animated.spring(v, { toValue: 1, speed: 22, bounciness: 6, useNativeDriver: true })).start(); }, []);
  return (
    <Animated.View style={[s.pop, style, { transformOrigin: from, opacity: v.interpolate({ inputRange: [0, 0.6], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]}>
      {items.filter(Boolean).map(([icon, label, act, red], i) => (
        <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} onPress={act} style={({ pressed }) => [s.popRow, i > 0 && { borderTopWidth: 1, borderColor: C.line }, pressed && { backgroundColor: C.on }]}>
          <Ionicons name={icon} size={19} color={red ? C.red : C.text} /><Text style={{ color: red ? C.red : C.text, fontSize: 16, fontWeight: '600' }}>{label}</Text>
        </Pressable>
      ))}
    </Animated.View>
  );
}
const Dots = ({ label, onPress, float }) => <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPress={onPress} style={[s.dots3, float && { position: 'absolute', top: 8, right: 8, backgroundColor: C.sheet + 'dd' }]}><Ionicons name="ellipsis-horizontal" size={18} color={C.text} /></Pressable>;

// ---------- what the panda does with a note ----------
/** Sends something to the panda's server. Gives back [answer, error for the user]. */
async function tellPanda(path1, body, set, onSet, signal, words) {
  const phone = set.device || newId() + newId();
  if (!set.device) onSet({ device: phone });
  let answer, status = 0;
  try {
    const res = await ask(SERVER + path1, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, phone, today: localDay(Date.now()) }) }, signal);
    status = res.status; answer = await res.json();
  } catch (e) { answer = { error: status ? 'ai' : 'offline' }; }
  return status === 200 ? [answer, ''] : [null, { ...PHOTO_ERRORS, ...words }[answer.error] || (words ? 'The panda could not do it this time. Try once more.' : 'The panda could not read it this time. Try once more.')];
}
const TIDY_ERRORS = { 'limit-phone': 'That was the last one for today. The panda can help again tomorrow.', 'limit-all': 'The panda has done all it can for today. Try again tomorrow.', 'too-long': 'This note is too long for the panda. Try a shorter one.' };
const ALLOW = {
  photo: ['To read a photo, My day sends it over the internet to an AI (Google’s Gemma, running on Cloudflare).', 'The photo is used only to copy its words or find your plans. My day’s server does not keep it.', 'Please do not show photos with passwords, bank details or health papers. You can turn this off again in Options.'],
  text: ['To tidy a note, My day sends its words over the internet to an AI (Google’s Gemma, running on Cloudflare).', 'They are used only to tidy this note, and My day’s server does not keep them. Photos, recordings and drawings stay on your iPhone.', 'Please do not send passwords, bank details or health information. You can turn this off again in Options.'],
};
const Face = ({ pal, mood = 'happy', size = 84 }) => <View style={{ alignItems: 'center', paddingTop: 26, paddingBottom: 12 }}><Panda label="Panda helping" size={size} mood={mood} skin={pal.skin} wear={pal.wear} /></View>;
const Allow = ({ kind, pal, onYes, onNo }) => (
  <Appear><Face pal={pal} />{ALLOW[kind].slice(0, 2).map((t) => <Text key={t} style={[s.body, { marginBottom: 10 }]}>{t}</Text>)}<Text style={s.hint}>{ALLOW[kind][2]}</Text>
    <Btn label="Allow and continue" kind="blue" onPress={onYes} /><View style={{ marginTop: 8 }}><Btn label="Not now" onPress={onNo} /></View></Appear>
);
const TIDYING = ['Let me see…', 'Sorting your thoughts…', 'Looking for dates…', 'Almost there…'];
function Waiting({ pal, words }) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((n) => Math.min(n + 1, words.length - 1)), 2600); return () => clearInterval(t); }, []);
  return <Appear><Face pal={pal} size={100} /><Text accessibilityLiveRegion="polite" style={[s.body, { textAlign: 'center', marginVertical: 14 }]}>{words[i]}</Text><ActivityIndicator color={C.blue} /></Appear>;
}
/** "Tidy my mess": the note goes in, plans to tick and a clean note come out. Nothing changes until the user says so. */
function TidyView({ text, set, items, pal, onSet, onUse, onBack }) {
  const [step, setStep] = useState(set.textOk ? 'work' : 'allow'), [error, setError] = useState(''), [got, setGot] = useState(null), [rows, setRows] = useState([]), [open, setOpen] = useState(null);
  const stop = useRef(null);
  if (!stop.current) stop.current = new AbortController();
  useEffect(() => { if (set.textOk) run(); return () => stop.current.abort(); }, []);
  async function run() {
    setStep('work'); setError('');
    const [answer, bad] = text.length > 6000 ? [null, TIDY_ERRORS['too-long']] : await tellPanda('/tidy', { note: text }, set, onSet, stop.current.signal, TIDY_ERRORS);
    if (stop.current.signal.aborted) return;
    const found = answer && Array.isArray(answer.items) ? answer.items : [], lines = answer && Array.isArray(answer.lines) ? answer.lines : [];
    if (bad || (!found.length && !lines.length)) { setError(bad || 'I could not make sense of this one. Try once more.'); setStep('sorry'); return; }
    const now = Date.now(), plans = found.filter((x) => x.type !== 'note'), extra = found.filter((x) => x.type === 'note').map((x) => ({ k: 'bullet', t: x.title }));
    setRows(fromPhoto(plans, now, 'note').map((r) => ({ ...r, on: !checkRow(r, items, now)[1] })));
    setGot({ name: answer.name || '', blocks: linesToBlocks([...lines, ...extra]) });
    cheer(); setStep('check');
  }
  const picked = rows.filter((r) => r.on), change = (key, p) => { setError(''); setRows((l) => l.map((r) => (r.key === key ? { ...r, ...p } : r))); };
  function use(all) {
    const bad = badRow(picked);
    if (bad) { setOpen(bad[0]); setError(bad[1]); return; }
    onUse(all ? got : null, picked.map(rowItem));
  }
  if (step === 'allow') return <Allow kind="text" pal={pal} onYes={() => { onSet({ textOk: true }); run(); }} onNo={onBack} />;
  if (step === 'work') return <Waiting pal={pal} words={TIDYING} />;
  if (step === 'sorry') return <Appear><Face pal={pal} mood="worried" /><Text accessibilityRole="alert" style={[s.body, { textAlign: 'center', marginBottom: 16 }]}>{error}</Text><Btn label="Try again" kind="blue" onPress={run} /><View style={{ marginTop: 8 }}><Btn label="Back to my note" onPress={onBack} /></View></Appear>;
  return (
    <Appear>
      <Text style={s.hint}>I can get things wrong, so please check. Your note stays as it is until you say so.</Text>
      {rows.length ? <><Text style={[s.sec, { marginTop: 0 }]}>For your day</Text><FoundRows rows={rows} open={open} setOpen={setOpen} change={change} items={items} kinds={TYPES.slice(0, 2)} /></> : null}
      {got.blocks.length ? <><Text style={[s.sec, { marginTop: 4 }]}>Your note, tidied</Text><View style={[s.card, { backgroundColor: C.raise, padding: 14, marginBottom: 14, gap: 4 }]}>{got.name ? <Text style={[s.itemT, { marginBottom: 4 }]}>{got.name}</Text> : null}<Lines blocks={got.blocks} /></View></> : null}
      {error ? <Text accessibilityRole="alert" style={[s.hint, { color: C.red }]}>{error}</Text> : null}
      <Btn label={!got.blocks.length ? 'Add ' + picked.length + ' to My day' : picked.length ? 'Tidy my note and add ' + picked.length : 'Tidy my note'} kind="blue" disabled={!got.blocks.length && !picked.length} onPress={() => use(got.blocks.length > 0)} />
      {got.blocks.length && picked.length ? <View style={{ marginTop: 8 }}><Btn label={'Only add ' + picked.length + ' to My day'} onPress={() => use(false)} /></View> : null}
      <View style={{ marginTop: 8 }}><Btn label="Keep it as it was" onPress={onBack} /></View>
    </Appear>
  );
}
/** Note lines, only to look at. `max` stops after that many. */
function Lines({ blocks, max = 200, size = 16, soft }) {
  const out = [];
  blocks.filter((b) => !isMedia(b) && b.t.trim()).forEach((b) => {
    let i = 0;
    b.t.split('\n').forEach((t, n) => { const from = i; i += t.length + 1; if (t.trim()) out.push({ key: b.id + n, k: b.k, t, b: cutBold(b.b, from, from + t.length), done: b.done }); });
  });
  return out.slice(0, max).map((x) => (
    <View key={x.key} style={{ flexDirection: 'row', gap: 7 }}>
      {x.k === 'bullet' ? <Text style={{ color: C.gold, fontSize: size, lineHeight: size * 1.35 }}>•</Text> : null}
      {x.k === 'check' ? <Ionicons name={x.done ? 'checkmark-circle' : 'ellipse-outline'} size={size} color={x.done ? C.green : soft || C.dim} style={{ marginTop: size * 0.18 }} /> : null}
      <Text numberOfLines={max < 50 ? 2 : undefined} style={[{ flex: 1, color: x.done ? soft || C.dim : C.text, fontSize: size, lineHeight: size * 1.35 }, x.k === 'h' && { fontWeight: '700' }, x.done && { textDecorationLine: 'line-through' }]}><Bold t={x.t} b={x.b} /></Text>
    </View>
  ));
}
function PhotoView({ b, start, set, pal, onSet, onWords, onDelete }) {
  const [step, setStep] = useState('look'), [error, setError] = useState(''), stop = useRef(null), { width, height } = useWindowDimensions();
  if (!stop.current) stop.current = new AbortController();
  useEffect(() => { if (start) words(); return () => stop.current.abort(); }, []);
  const words = () => (set.photoOk ? read() : setStep('allow'));
  async function read() {
    setStep('work'); setError('');
    try {
      const small = await shrink({ uri: fileOf(b.f), width: b.w, height: b.h }), [answer, bad] = await tellPanda('/text', { photo: small.base64 }, set, onSet, stop.current.signal, TIDY_ERRORS);
      if (stop.current.signal.aborted) return;
      if (answer && Array.isArray(answer.lines) && answer.lines.length) { cheer(); onWords(answer.lines); return; }
      setError(bad || 'I could not find any words in this photo.');
    } catch (e) { setError('This photo could not be opened.'); }
    setStep('look');
  }
  if (step === 'allow') return <Allow kind="photo" pal={pal} onYes={() => { onSet({ photoOk: true }); read(); }} onNo={() => setStep('look')} />;
  if (step === 'work') return <Waiting pal={pal} words={['Let me read it…', 'Copying the words…', 'Nearly done…']} />;
  const w = Math.min(width, 640) - 36, h = Math.min((w * b.h) / b.w, height * 0.56);
  return (
    <Appear>
      <ScrollView style={{ height: h, borderRadius: 18, marginBottom: 14 }} maximumZoomScale={5} minimumZoomScale={1} centerContent showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false}>
        <Image accessibilityLabel="Photo" source={{ uri: fileOf(b.f) }} style={{ width: w, height: h }} resizeMode="contain" />
      </ScrollView>
      {error ? <Text accessibilityRole="alert" style={[s.hint, { color: C.red }]}>{error}</Text> : null}
      <Btn label="Copy its words into the note" kind="blue" onPress={words} />
      <Text style={[s.hint, { marginTop: 8 }]}>For a whiteboard, a page or a screenshot. Pinch the photo to look closer.</Text>
      <Btn label="Delete photo" kind="red" onPress={onDelete} />
    </Appear>
  );
}
/** Something in the note that can go into the day with one tap. */
function Offer({ f, added, onAdd, onNo }) {
  if (added) return <View style={s.offer}><Ionicons name="checkmark-circle" size={18} color={C.green} /><Text style={[s.dim, { flex: 1 }]}>“{f.title}” is in My day</Text></View>;
  return (
    <Appear style={s.offer}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Ionicons name="alarm-outline" size={18} color={C.gold} />
        <Text style={[s.dim, { flex: 1, color: C.text }]}><Text style={{ fontWeight: '700' }}>{f.title}</Text>{' · '}{dayLabel(f.at)} {hm(f.at)}{f.repeat ? ', ' + REPEATS.find((r) => r[0] === f.repeat)[1].toLowerCase() : ''}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={'No plan for ' + f.title} hitSlop={12} onPress={onNo}><Ionicons name="close" size={18} color={C.dim} /></Pressable></View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}><Chip air label="Remind me" onPress={() => onAdd('reminder')} /><Chip air label="Make it an event" onPress={() => onAdd('event')} /></View>
    </Appear>
  );
}
const MetaChip = ({ icon, label, text, on, onPress, dot }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: !!on }} hitSlop={6} onPress={onPress} style={[s.meta, on && { borderColor: C.blue }]}>
    {dot ? <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: dot, borderWidth: 1, borderColor: C.dim }} /> : <Ionicons name={icon} size={16} color={C.text} />}
    {text ? <Text numberOfLines={1} style={{ color: C.text, fontSize: 14, fontWeight: '600', flexShrink: 1 }}>{text}</Text> : null}
  </Pressable>
);
function NoteSheet({ note, db, now, pal, onKeep, onClose, onDelete, onPlan, onUnplan, onSet, onFolder }) {
  const cur = useRef(null), dirty = useRef(false), kept = useRef(!!note.id), timer = useRef(null), sel = useRef(null), want = useRef(null), boxes = useRef({}).current, places = useRef({}).current;
  if (!cur.current) cur.current = { id: note.id || newId(), at: note.at || Date.now(), title: note.title || '', blocks: withEnd(blocksOf(note)), pin: !!note.pin, color: note.color || '', folder: note.folder || '', on: note.on || null, seen: note.seen || {} };
  const n = cur.current, { blocks } = n;
  useEffect(() => { begun.current = true; }, []); // the keyboard opens by itself only once
  const [, again] = useState(0), [panel, setPanel] = useState(''), [view, setView] = useState(null), [tip, setTip] = useState(null), [won, setWon] = useState(0), [busy, setBusy] = useState(false), [bar, setBar] = useState({ k: 'text', bold: false }), [calm, setCalm] = useState(0), [mess, setMess] = useState(!!note.mess), [name, setName] = useState('');
  const old = useRef(null), stopper = useRef(null), go1 = useRef(null), scroll = useRef(null), go2 = useRef(null), fresh = useRef(''), begun = useRef(false), seen = useRef({ y: 0, h: 0 }).current;
  // "tomorrow" in a note from last week is not about tomorrow, so only lines written today are offered as plans
  if (!old.current) old.current = new Set(note.id && !sameDay(note.at, Date.now()) ? blocks.filter((b) => !isMedia(b)).flatMap((b) => b.t.split('\n').map((t) => t.trim())) : []);

  const latest = useRef({});
  latest.current = { onKeep, onDelete };
  function save() {
    clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    const c = cur.current, bl = [...c.blocks];
    while (bl.length > 1 && !isMedia(bl[bl.length - 1]) && bl[bl.length - 1].k === 'text' && !bl[bl.length - 1].t.trim()) bl.pop();
    if (isEmptyNote(c.title, bl) && !kept.current) return;
    kept.current = true;
    latest.current.onKeep({ ...c, title: c.title.trim(), blocks: bl, text: [c.title.trim(), asText(bl)].filter(Boolean).join('\n') });
  }
  function change(p, words = true) {
    cur.current = { ...cur.current, ...p, ...(words ? { at: Date.now() } : {}) };
    dirty.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 400);
    again((x) => x + 1);
  }
  useEffect(() => {
    const a = AppState.addEventListener('change', (st) => { if (st !== 'active') save(); });
    return () => { a.remove(); save(); };
  }, []);
  useEffect(() => { const t = setTimeout(() => setCalm((x) => x + 1), 700); return () => clearTimeout(t); }, [blocks]);
  useEffect(() => { if (!tip) return undefined; const t = setTimeout(() => setTip(null), 7000); return () => clearTimeout(t); }, [tip]);
  useEffect(() => { if (!won) return undefined; const t = setTimeout(() => setWon(0), 3600); return () => clearTimeout(t); }, [won]);
  function closed() {
    save();
    const c = cur.current, empty = isEmptyNote(c.title, c.blocks);
    onClose(!note.id && !empty);
    if (empty && kept.current) { if (note.id) onDelete(note); else onDelete({ id: c.id }, true); }
  }

  // ----- the cursor -----
  const setCursor = (id, at, end = at) => { const el = boxes[id]; if (!el) return; el.focus(); if (el.setSelection) el.setSelection(at, end); else if (el.setSelectionRange) el.setSelectionRange(at, end); };
  useEffect(() => { const f = go1.current; if (!f) return; go1.current = null; sel.current = { id: f.id, s: f.at, e: f.end || f.at }; setCursor(f.id, f.at, f.end); look(); });
  const toText = () => { const b = cur.current.blocks.find((x) => !isMedia(x)); if (b) { sel.current = { id: b.id, s: 0, e: 0 }; setCursor(b.id, 0); } };
  const inView = (id, part = 1) => {
    const p = places[id];
    if (!p || !scroll.current || !seen.h) return;
    const y = p.y + p.height * part;
    if (y + 16 > seen.y + seen.h) scroll.current.scrollTo({ y: y + 24 - seen.h, animated: true });
  };
  const placed = (b, e) => { places[b.id] = e.nativeEvent.layout; if (fresh.current === b.id) { fresh.current = ''; setTimeout(() => inView(b.id), 80); } };
  const block = () => cur.current.blocks.find((b) => sel.current && b.id === sel.current.id);
  function look() { const b = block(), c = sel.current, k = b ? b.k : 'text', bold = !!b && (want.current !== null ? want.current : isBold(b.b, c.s, c.e)); setBar((x) => (x.k === k && x.bold === bold ? x : { k, bold })); }
  const put1 = (r) => { if (!r) return; if (r.focus) go1.current = r.focus; change({ blocks: withEnd(r.blocks) }); };
  function typed(b, t) {
    if (b.k !== 'text' && !b.t && t === '\n') { enter(b); return; }
    const next = { ...b, t, b: moveBold(b.b, b.t, t, want.current) };
    want.current = null;
    if (b.k !== 'text' && t.includes('\n')) { const parts = breakLine(next), one = t.length === b.t.length + 1, last = parts[parts.length - 1]; if (one) last.id = b.id; put1({ blocks: blocks.flatMap((x) => (x.id === b.id ? parts : [x])), focus: { id: last.id, at: one ? 0 : last.t.length } }); return; }
    change({ blocks: cur.current.blocks.map((x) => (x.id === b.id ? next : x)) });
  }
  function enter(b0) {
    const b = cur.current.blocks.find((x) => x.id === b0.id), c = sel.current && sel.current.id === b.id ? sel.current : { s: b.t.length, e: b.t.length };
    if (!b.t) { put1({ blocks: cur.current.blocks.map((x) => (x === b ? { ...b, k: 'text', done: false } : x)), focus: { id: b.id, at: 0 } }); return; }
    const parts = splitLine(b, c.s, c.e);
    parts[1].id = b.id; // what is above moves to a new field, the cursor stays in this one
    put1({ blocks: cur.current.blocks.flatMap((x) => (x === b ? parts : [x])), focus: { id: parts[1].id, at: 0 } });
  }
  function key(b, e) { const c = sel.current; if (e.nativeEvent.key === 'Backspace' && c && c.id === b.id && !c.s && !c.e) { const r = joinUp(cur.current.blocks, b.id); if (r) { if (e.preventDefault) e.preventDefault(); put1(r); } } }
  const target = () => { const l = cur.current.blocks, b = block() || [...l].reverse().find((x) => !isMedia(x)), c = sel.current && b && sel.current.id === b.id ? sel.current : { id: b.id, s: b.t.length, e: b.t.length }; return [b, c]; };
  function kind(k) { const [b, c] = target(); buzz(); smooth(); shut(); put1(setLineKind(cur.current.blocks, b.id, c.s, c.e, k)); }
  function bold() {
    const [b, c] = target();
    buzz();
    if (c.s === c.e) { want.current = !(want.current !== null ? want.current : isBold(b.b, c.s, c.e)); sel.current = c; setCursor(b.id, c.s, c.e); look(); return; }
    go1.current = { id: b.id, at: c.s, end: c.e };
    change({ blocks: cur.current.blocks.map((x) => (x.id === b.id ? { ...b, b: flipBold(b.b, c.s, c.e) } : x)) });
  }
  function tick(b) {
    const next = blocks.map((x) => (x.id === b.id ? { ...x, done: !x.done } : x)), all = next.filter((x) => x.k === 'check' && x.t.trim());
    if (!b.done && all.length > 1 && all.every((x) => x.done)) { cheer(); setWon((x) => x + 1); } else buzz();
    change({ blocks: next });
  }

  // ----- photos, voice, drawings -----
  const insert = (add) => { fresh.current = add[add.length - 1].id; change({ blocks: insertAt(cur.current.blocks, sel.current, add) }); sel.current = { id: add[add.length - 1].id, s: 0, e: 0 }; };
  function undoable(text, p, more) { const was = { title: cur.current.title, blocks: cur.current.blocks }; change(p); setTip({ text, undo: () => { smooth(); change(was); if (more) more(); } }); }
  const drop = (b) => { setPanel(''); setView(null); smooth(); undoable({ photo: 'Photo', voice: 'Voice note', draw: 'Drawing' }[b.k] + ' deleted', { blocks: withEnd(cur.current.blocks.filter((x) => x.id !== b.id)) }); };
  function move(b, by) { const l = [...cur.current.blocks], i = l.findIndex((x) => x.id === b.id), j = i + by; if (j < 0 || j >= l.length) return; buzz(); smooth(); [l[i], l[j]] = [l[j], l[i]]; change({ blocks: withEnd(l) }); }
  async function photo(camera) {
    if (busy) return;
    setBusy(true);
    try {
      if (camera && NATIVE && !(await ImagePicker.requestCameraPermissionsAsync()).granted) { setTip({ text: 'The camera is not allowed. Turn it on in the iPhone’s Settings.' }); return; }
      const r = await (camera ? ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 }) : ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, allowsMultipleSelection: true, selectionLimit: 6 }));
      if (r.canceled || !r.assets) return;
      const add = [];
      for (const a of r.assets) { const x = await shrink(a); add.push({ id: newId(), k: 'photo', f: await keepFile(x.uri, 'jpg'), w: x.width, h: x.height }); }
      if (add.length) { smooth(); insert(add); setPanel(''); }
    } catch (e) { setTip({ text: 'That photo could not be added. Try another one.' }); } finally { setBusy(false); }
  }
  const shut = () => { if (panel !== 'voice') setPanel(''); }; // writing goes on while the microphone is on
  async function open(p, next) { buzz(); Keyboard.dismiss(); const was = panel; if (stopper.current) await stopper.current(); setPanel(was === p ? '' : p); if (next) setView(next); }
  function sketch(b, p) {
    const has = cur.current.blocks.some((x) => x.id === b.id);
    if (has) change({ blocks: cur.current.blocks.map((x) => (x.id === b.id ? { ...x, ...p } : x)) }); else if (p.strokes.length) insert([{ ...b, ...p }]);
  }
  function leave(keep) {
    if (view && view.b) { fresh.current = view.b.id; seen.y = 0; }
    const now1 = view && view.kind === 'draw' && !keep && cur.current.blocks.find((x) => x.id === view.b.id), was = now1 && (view.b.strokes ? view.b : null);
    if (now1 && now1.strokes !== (was || {}).strokes) undoable(was ? 'Drawing put back as it was' : 'Drawing not added', { blocks: withEnd(cur.current.blocks.flatMap((x) => (x !== now1 ? [x] : was ? [was] : []))) });
    if (view && view.kind === 'draw') { const b = cur.current.blocks.find((x) => x.id === view.b.id); if (b && !b.strokes.length) change({ blocks: withEnd(cur.current.blocks.filter((x) => x !== b)) }); }
    setView(null);
  }
  function words(b, lines) {
    const add = linesToBlocks(lines), i = blocks.findIndex((x) => x.id === b.id);
    setView(null);
    undoable('The words are under the photo', { blocks: withEnd([...blocks.slice(0, i + 1), ...add, ...blocks.slice(i + 1)]) });
  }
  function tidied(got, items) {
    const ids = items.map((x) => x.id);
    setView(null);
    if (items.length) onPlan(items);
    if (got) { setMess(false); undoable('All tidy' + (items.length ? ', and ' + items.length + ' added to My day' : ''), { title: n.title || got.name, blocks: withEnd([...got.blocks, ...blocks.filter(isMedia)]), seen: { ...n.seen, ...Object.fromEntries(items.map((x) => [x.id, { id: x.id, at: x.at }])) } }, () => { setMess(!!note.mess); if (ids.length) onUnplan(ids); }); }
    else setTip({ text: 'Added ' + items.length + ' to My day', undo: () => onUnplan(ids) });
  }

  // ----- plans -----
  const have = (id) => db.items.some((x) => x.id === id);
  const plans = useMemo(() => {
    const did = Object.values(n.seen).filter((x) => x.id && have(x.id));
    return Object.fromEntries(blocks.map((b) => [b.id, plansIn(b, now).filter((f) => !old.current.has(f.line)).map((f) => ({ ...f, in: did.some((x) => x.at === f.at) })).filter((f) => f.in || !n.seen[f.line] || (n.seen[f.line].id && !have(n.seen[f.line].id)))]));
  }, [calm, n.seen, db.items]);
  function plan(f, type) {
    const at = f.repeat ? nextTime({ repeat: f.repeat, at: f.at }, f.at - 1) : f.at, x = { id: newId(), type, title: f.title, at, repeat: f.repeat || '', ...(type === 'event' ? { end: at + 60 * MIN, allDay: false, place: '' } : {}) };
    cheer(); smooth(); onPlan([x]);
    change({ seen: { ...n.seen, [f.line]: { id: x.id, at: f.at } } }, false);
  }

  const soft = softOn(n.color), sign = n.color ? C.text : C.blue;
  const checks = blocks.filter((b) => b.k === 'check' && b.t.trim()), ticked = checks.filter((b) => b.done).length, folder = db.folders.find((f) => f.id === n.folder);
  const near1 = panel !== 'event' ? [] : expand(db.items, now, addDays(now, 14)).filter((x) => x.type !== 'routine' && !x.done && (x.type !== 'event' || x.end > now)).sort((a, b) => a.at - b.at).filter((x, i, l) => l.findIndex((y) => keyOf(y) === keyOf(x)) === i).slice(0, 12);
  const menuOf = (b) => { if (panel !== 'b:' + b.id) return null; const i = blocks.indexOf(b); return <PopMenu style={{ position: 'absolute', right: 8, top: b.k === 'voice' ? 54 : 52 }} items={[b.k === 'photo' && ['text-outline', 'Copy its words', () => open('', { kind: 'photo', b, words: true })], i > 0 && ['arrow-up', 'Move up', () => move(b, -1)], i < blocks.length - 1 && ['arrow-down', 'Move down', () => move(b, 1)], ['trash-outline', 'Delete', () => drop(b), true]]} />; };
  const empty = isEmptyNote(n.title, blocks);
  const [naming, setNaming] = [panel === 'folder+', (on) => setPanel(on ? 'folder+' : 'folder')];
  const addFolder = () => { const t = name.trim(); if (!t) return; const had = db.folders.find((f) => f.name.toLowerCase() === t.toLowerCase()), id = had ? had.id : newId(); if (!had) onFolder({ id, name: t }); change({ folder: id }, false); setName(''); setPanel(''); };
  const tidyNow = () => { save(); if (![n.title, asText(blocks)].join('').trim()) { setTip({ text: 'Write or say something first.' }); return; } open('', { kind: 'tidy' }); };
  const head = !view ? 'Note' : { draw: 'Drawing', photo: 'Photo', tidy: 'Tidy my mess' }[view.kind];

  const footer = view ? null : (
    <View style={{ paddingTop: 10 }}>
      {won ? <View pointerEvents="none" style={{ position: 'absolute', bottom: '100%', left: 0, right: 0, alignItems: 'center', paddingBottom: 8 }}><Appear key={won} style={[s.card, s.item, { backgroundColor: C.raise, paddingVertical: 8 }]}><Panda label="Happy panda" size={54} mood="excited" skin={pal.skin} wear={pal.wear} act={{ name: 'party', key: won }} /><Text style={s.itemT}>All ticked! Well done.</Text></Appear></View> : null}
      {tip ? <Appear key={tip.text} style={s.tip}><Text accessibilityRole="alert" style={[s.body, { flex: 1, fontSize: 15 }]}>{tip.text}</Text>{tip.undo ? <Pressable accessibilityRole="button" hitSlop={12} onPress={() => { const u = tip.undo; setTip(null); u(); }}><Text style={[s.undo, { color: C.text }]}>Undo</Text></Pressable> : null}</Appear> : null}
      {panel === 'photo' ? <Appear style={s.acts}><Btn flex label="Take a photo" kind="blue" disabled={busy} onPress={() => photo(true)} /><Btn flex label="Choose" disabled={busy} onPress={() => photo(false)} /></Appear> : null}
      {panel === 'voice' ? <Recorder stopper={stopper} onClose={() => setPanel('')} onDone={(b) => { setPanel(''); insert([b]); save(); }} /> : null}
      {panel === 'color' ? <Appear style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>{['', ...Object.keys(TINTS)].map((k) => <Pressable key={k} accessibilityRole="button" accessibilityLabel={k ? TINTS[k][0] : 'No colour'} accessibilityState={{ selected: n.color === k }} hitSlop={4} onPress={() => { buzz(); change({ color: k }, false); }} style={[s.ink, { width: 42, height: 42, borderColor: n.color === k ? C.blue : 'transparent' }]}><View style={{ flex: 1, borderRadius: 20, borderWidth: 1, borderColor: C.dim, backgroundColor: k ? tintOf(k) : C.sheet, alignItems: 'center', justifyContent: 'center' }}>{k ? null : <Ionicons name="close" size={16} color={C.dim} />}</View></Pressable>)}</Appear> : null}
      {panel === 'folder' || naming ? <Appear>
        <View style={[s.wrap, { marginBottom: 10 }]}>{[{ id: '', name: 'None' }, ...db.folders].map((f) => <Chip key={f.id} label={f.name} on={n.folder === f.id} onPress={() => { change({ folder: f.id }, false); setPanel(''); }} />)}
          {naming ? null : <Press accessibilityLabel="New folder" onPress={() => { buzz(); setNaming(true); }} style={[s.chip, { width: 36, paddingHorizontal: 0, alignItems: 'center' }]}><Ionicons name="add" size={22} color={C.blue} /></Press>}</View>
        {naming ? <Appear style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}><TextInput accessibilityLabel="Folder name" autoFocus style={[s.input, { flex: 1, minWidth: 0, fontSize: 16, marginBottom: 0 }]} value={name} onChangeText={setName} placeholder="Name of the folder" placeholderTextColor={C.dim} maxLength={24} returnKeyType="done" onSubmitEditing={addFolder} keyboardAppearance={C.dark ? 'dark' : 'light'} /><Btn label="Add" kind="blue" disabled={!name.trim()} onPress={addFolder} /></Appear> : null}
      </Appear> : null}
      {panel === 'event' ? <Appear><Text style={s.hint}>The note shows up with it on Home. For the next two weeks:</Text><ScrollView style={{ maxHeight: 210, marginBottom: 10 }} keyboardShouldPersistTaps="handled">
        {n.on ? <Pressable accessibilityRole="button" onPress={() => { buzz(); change({ on: null }, false); setPanel(''); }} style={s.pickRow}><Ionicons name="close-circle-outline" size={18} color={C.red} /><Text style={[s.body, { flex: 1 }]}>Not for anything</Text></Pressable> : null}
        {near1.map((x) => { const on = n.on && n.on.key === keyOf(x); return <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={'For ' + x.title} accessibilityState={{ selected: !!on }} onPress={() => { buzz(); change({ on: { key: keyOf(x), title: x.title } }, false); setPanel(''); }} style={s.pickRow}><Ionicons name={on ? 'checkmark-circle' : x.type === 'event' ? 'calendar-outline' : 'alarm-outline'} size={18} color={on ? C.green : C.gold} /><Text numberOfLines={1} style={[s.body, { flex: 1 }]}>{x.title}</Text><Text style={s.dim}>{dayLabel(x.at)}{x.allDay ? '' : ' ' + hm(x.at)}</Text></Pressable>; })}
        {!near1.length ? <Text style={s.dim}>Nothing planned yet.</Text> : null}
      </ScrollView></Appear> : null}
      {panel === 'more' ? <Appear style={{ gap: 8, marginBottom: 10 }}>
        {ticked ? <><Btn label="Untick everything" onPress={() => { setPanel(''); undoable('Unticked', { blocks: blocks.map((b) => (b.done ? { ...b, done: false } : b)) }); }} /><Btn label={'Clear ' + ticked + ' ticked'} onPress={() => { setPanel(''); undoable('Cleared', { blocks: withEnd(blocks.filter((b) => !b.done)) }); }} /></> : null}
        <Btn label="Delete note" kind="red" onPress={() => go2.current(() => { dirty.current = false; clearTimeout(timer.current); if (kept.current) onDelete({ ...cur.current, text: asText(cur.current.blocks) }); })} />
      </Appear> : null}
      <View style={s.tools}>
        <Tool name="text" label="Heading" on={bar.k === 'h'} onPress={() => kind('h')} /><Tool letter="B" label="Bold" on={bar.bold} onPress={bold} /><Tool name="list" label="List" on={bar.k === 'bullet'} onPress={() => kind('bullet')} /><Tool name="checkbox-outline" label="Checklist" on={bar.k === 'check'} onPress={() => kind('check')} />
        <Tool name="image-outline" label="Add a photo" on={panel === 'photo'} onPress={() => open('photo')} /><Tool name="mic-outline" label="Record a voice note" on={panel === 'voice'} onPress={() => open('voice')} />
        <Tool name="brush-outline" label="Draw" onPress={() => open('', { kind: 'draw', b: { id: newId(), k: 'draw' } })} /><Tool name="sparkles-outline" label="Tidy my mess" onPress={tidyNow} />
      </View>
    </View>
  );
  return (
    <Sheet tall tint={view ? undefined : tintOf(n.color)} title={head} left={!view ? 'Done' : view.kind === 'draw' ? 'Cancel' : 'Back'} onLeft={view ? () => leave() : null} onOut={() => { if (stopper.current) stopper.current(); }} onClose={closed} footer={footer} fixed={!!view && view.kind === 'draw'} scroller={scroll} onSee={(p) => { Object.assign(seen, p); if (p.h !== undefined && sel.current) inView(sel.current.id, sel.current.s / Math.max(1, ((block() || {}).t || '').length)); }} onGrow={() => { const b = block(); if (b && !isMedia(b) && sel.current.s >= b.t.length) inView(b.id); }}
      corner={view && view.kind === 'draw' ? <Press accessibilityLabel="Drawing done" hitSlop={10} onPress={() => { cheer(); leave(true); }} style={s.okB}><Ionicons name="checkmark" size={24} color={C.onBlue} /></Press> : view ? null : <View style={{ flexDirection: 'row', gap: 16 }}><Pressable accessibilityRole="button" accessibilityLabel={n.pin ? 'Unpin note' : 'Pin note'} hitSlop={8} onPress={() => { buzz(); change({ pin: !n.pin }, false); }}><Ionicons name={n.pin ? 'pin' : 'pin-outline'} size={22} color={sign} /></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Note options" hitSlop={8} onPress={() => open('more')}><Ionicons name="ellipsis-horizontal-circle-outline" size={23} color={sign} /></Pressable></View>}>{(out) => {
      go2.current = out;
      if (view && view.kind === 'draw') return <DrawView block={view.b.strokes ? view.b : null} onChange={(p) => sketch(view.b, p)} />;
      if (view && view.kind === 'photo') return <PhotoView b={view.b} start={view.words} set={db.set} pal={pal} onSet={onSet} onWords={(l) => words(view.b, l)} onDelete={() => drop(view.b)} />;
      if (view) return <TidyView text={[n.title, asText(blocks)].filter(Boolean).join('\n')} set={db.set} items={db.items} pal={pal} onSet={onSet} onBack={() => setView(null)} onUse={tidied} />;
      return (
        <>
          <TextInput accessibilityLabel="Title" autoFocus={!begun.current && !note.id && !note.mess && !note.on} style={s.noteTitle} value={n.title} multiline {...(NATIVE ? {} : { rows: 1 })} scrollEnabled={false} onChangeText={(t) => { if (/^[^\n]*\n$/.test(t)) toText(); else change({ title: t.replace(/\s*\n\s*/g, ' ') }); }} placeholder={note.mess ? 'Tidy my mess' : 'Title'} placeholderTextColor={soft} maxLength={80} submitBehavior="submit" onFocus={() => { sel.current = null; shut(); }}
            onSubmitEditing={toText} keyboardAppearance={C.dark ? 'dark' : 'light'} />
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <MetaChip icon="folder-outline" label="Folder" text={folder ? folder.name : 'Folder'} on={panel === 'folder' || naming} onPress={() => open('folder')} />
            <MetaChip icon="calendar-outline" label="For an event" text={n.on ? n.on.title : 'For an event'} on={panel === 'event'} onPress={() => open('event')} />
            <MetaChip dot={n.color ? tintOf(n.color) : C.raise} label="Colour" text="Colour" on={panel === 'color'} onPress={() => open('color')} />
          </View>
          {checks.length > 1 ? <View accessibilityLabel={ticked + ' of ' + checks.length + ' ticked'} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}><View style={{ flex: 1, height: 6 }}><Bar part={ticked / checks.length} /></View><Text style={[s.dim, { color: soft }]}>{ticked}/{checks.length}</Text></View> : null}
          {panel.startsWith('b:') ? <Pressable accessibilityRole="button" accessibilityLabel="Close options" onPress={() => setPanel('')} style={[StyleSheet.absoluteFill, { zIndex: 9 }]} /> : null}
          {blocks.map((b, i) => (b.k === 'photo' ? (
            <View key={b.id} onLayout={(e) => placed(b, e)} style={panel === 'b:' + b.id && { zIndex: 10 }}><View style={s.media}><Pressable accessibilityRole="imagebutton" accessibilityLabel="Open photo" onPress={() => open('', { kind: 'photo', b })}><Image source={{ uri: fileOf(b.f) }} style={{ width: '100%', aspectRatio: Math.max(0.75, b.w / b.h), backgroundColor: C.on }} resizeMode="cover" /></Pressable><Dots float label="Photo options" onPress={() => open('b:' + b.id)} /></View>{menuOf(b)}</View>
          ) : b.k === 'draw' ? (
            <View key={b.id} onLayout={(e) => placed(b, e)} style={panel === 'b:' + b.id && { zIndex: 10 }}><View style={[s.media, { borderWidth: 1, borderColor: C.line }]}><Pressable accessibilityRole="imagebutton" accessibilityLabel="Open drawing" onPress={() => open('', { kind: 'draw', b })}>{b.strokes.length ? <Sketch b={b} /> : <View style={{ height: 80 }} />}</Pressable><Dots float label="Drawing options" onPress={() => open('b:' + b.id)} /></View>{menuOf(b)}</View>
          ) : b.k === 'voice' ? <View key={b.id} onLayout={(e) => placed(b, e)} style={panel === 'b:' + b.id && { zIndex: 10 }}><Voice b={b} onMore={() => open('b:' + b.id)} />{menuOf(b)}</View> : (
            <View key={b.id} onLayout={(e) => placed(b, e)}>
              <WriteLine b={b} soft={soft} first={!begun.current && i === 0 && !note.id && !!(note.mess || note.on)} box={(el) => { if (el) boxes[b.id] = el; else delete boxes[b.id]; }} hint={empty && i === 0 ? (note.mess ? 'Write or say everything in your head, in any order. Then tap “Tidy it up”.' : 'Write anything') : b.k === 'h' ? 'Heading' : undefined}
                onType={(t) => typed(b, t)} onEnter={() => enter(b)} onKey={(e) => key(b, e)}
                onSel={(x) => { const c = sel.current; if (!c || c.id !== b.id || c.s !== x.start || c.e !== x.end) { if (c && c.id !== b.id) want.current = null; sel.current = { id: b.id, s: x.start, e: x.end }; } look(); }} onFocus={() => { if (!sel.current || sel.current.id !== b.id) { want.current = null; sel.current = { id: b.id, s: b.t.length, e: b.t.length }; } shut(); look(); }} onTick={() => tick(b)} />
              {(plans[b.id] || []).map((f) => <Offer key={f.line} f={f} added={f.in} onAdd={(type) => plan(f, type)} onNo={() => { buzz(); smooth(); change({ seen: { ...n.seen, [f.line]: { no: 1 } } }, false); }} />)}
            </View>
          )))}
          {mess && !empty ? <View style={{ marginTop: 14 }}><Btn label="Tidy it up" kind="blue" onPress={tidyNow} /></View> : null}
          <Pressable accessibilityLabel="Keep writing" accessibilityRole="button" style={{ minHeight: 160, flexGrow: 1 }} onPress={() => { const b = blocks[blocks.length - 1]; go1.current = { id: b.id, at: b.t.length }; again((x) => x + 1); }} />
        </>
      );
    }}</Sheet>
  );
}

// ---------- notes: the list ----------
function NoteCard({ n, folder, onOpen, onHold }) {
  const media = blocksOf(n), pic = media.find((b) => b.k === 'photo'), art = !pic && media.find((b) => b.k === 'draw' && b.strokes.length), voice = media.find((b) => b.k === 'voice'), checks = media.filter((b) => b.k === 'check' && b.t.trim()), soft = softOn(n.color);
  return (
    <Press accessibilityLabel={noteName(n)} accessibilityHint="Hold to pin or delete" onPress={() => onOpen(n)} onLongPress={(e) => onHold(n, e.nativeEvent)} style={[s.card, { overflow: 'hidden', marginBottom: 10 }, n.color && { backgroundColor: tintOf(n.color) }]}>
      {pic ? <Image source={{ uri: fileOf(pic.f) }} style={{ width: '100%', height: 104, backgroundColor: C.on }} resizeMode="cover" /> : null}
      {art ? <Sketch b={art} style={{ maxHeight: 130 }} /> : null}
      <View style={{ padding: 13, gap: 3 }}>
        <View style={{ flexDirection: 'row', gap: 6 }}><Text numberOfLines={3} style={[s.itemT, { fontSize: 16, flex: 1 }]}>{noteName(n)}</Text>{n.pin ? <Ionicons name="pin" size={15} color={soft} style={{ marginTop: 3 }} /> : null}</View>
        <Lines blocks={noteRest(n)} max={6} size={14} soft={soft} />
        {voice ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}><Ionicons name="mic" size={15} color={soft} /><Text style={{ color: soft, fontSize: 13 }}>{mmss(voice.ms)}</Text></View> : null}
        {n.on ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}><Ionicons name="calendar-outline" size={14} color={soft} /><Text numberOfLines={1} style={{ color: soft, fontSize: 13, flex: 1 }}>{n.on.title}</Text></View> : null}
        <Text style={{ color: soft, fontSize: 13, marginTop: 4 }}>{[checks.length > 1 && checks.filter((b) => b.done).length + '/' + checks.length, folder && folder.name, dayLabel(n.at)].filter(Boolean).join(' · ')}</Text>
      </View>
    </Press>
  );
}
/** Rough height of a card, to keep the columns about equally long. */
const cardSize = (n) => 70 + (blocksOf(n).some((b) => b.k === 'photo' || b.k === 'draw') ? 104 : 0) + Math.min(6, noteRest(n).filter((b) => !isMedia(b)).reduce((h, b) => h + b.t.split('\n').length, 0)) * 21 + (n.on ? 18 : 0);
function Cards({ list, cols, folders, ...rest }) {
  const rows = Array.from({ length: cols }, () => ({ h: 0, l: [] }));
  list.forEach((n) => { const c = rows.reduce((a, b) => (b.h < a.h ? b : a)); c.l.push(n); c.h += cardSize(n); });
  return <View style={{ flexDirection: 'row', gap: 10 }}>{rows.map((c, i) => <View key={i} style={{ flex: 1, minWidth: 0 }}>{c.l.map((n, j) => <Appear key={n.id} i={i + j}><NoteCard n={n} folder={folders.find((f) => f.id === n.folder)} {...rest} /></Appear>)}</View>)}</View>;
}
function Notes({ db, folder, setFolder, open, onHold, onMess, onFolders }) {
  const [q, setQ] = useState(''), { width } = useWindowDimensions(), cols = width >= 700 ? 3 : 2, want = q.trim().toLowerCase();
  const list = db.notes.filter((n) => (!folder || n.folder === folder) && (n.text || '').toLowerCase().includes(want)).sort((a, b) => b.at - a.at), pins = list.filter((n) => n.pin), others = list.filter((n) => !n.pin), card = { cols, folders: folder ? [] : db.folders, onOpen: open, onHold };
  return (
    <>
      <Head title="Notes"><Press accessibilityLabel="Tidy my mess" onPress={onMess} style={s.pillBtn}><Ionicons name="sparkles" size={16} color={C.blue} /><Text style={s.pillBtnT}>Tidy my mess</Text></Press></Head>
      <TextInput style={[s.input, s.air, { fontSize: 16 }]} value={q} onChangeText={setQ} placeholder="Search notes" placeholderTextColor={C.dim} clearButtonMode="while-editing" keyboardAppearance={C.dark ? 'dark' : 'light'} />
      <View style={s.wrap}>{[{ id: '', name: 'All' }, ...db.folders].map((f) => <Chip air key={f.id} label={f.name} on={folder === f.id} onPress={() => { smooth(); setFolder(f.id); }} />)}
        <Press accessibilityLabel="Edit folders" onPress={onFolders} style={[s.chip, s.air]}><Ionicons name="create-outline" size={18} color={C.blue} /></Press></View>
      {pins.length ? <><Text style={s.h2}>Pinned</Text><Cards list={pins} {...card} />{others.length ? <Text style={[s.h2, { marginTop: 8 }]}>Others</Text> : null}</> : null}
      <Cards list={others} {...card} />
      {!list.length ? <Text style={s.empty}>{q ? 'No notes match that.' : folder ? 'Nothing in this folder yet. Tap + or double-tap here to write one.' : 'No notes yet. Tap + or double-tap here to write one.'}</Text> : null}
    </>
  );
}
function FoldersSheet({ folders, notes, onChange, onClose }) {
  const [list, setList] = useState(folders), [name, setName] = useState('');
  const add = () => { const t = name.trim(); if (!t || list.some((f) => f.name.trim().toLowerCase() === t.toLowerCase())) return; smooth(); setList([...list, { id: newId(), name: t }]); setName(''); };
  const save = () => () => onChange([...list, ...(name.trim() ? [{ id: newId(), name }] : [])].map((f) => ({ ...f, name: f.name.trim() || (folders.find((x) => x.id === f.id) || { name: 'Folder' }).name })));
  return (
    <Sheet title="Folders" action="Save" onAction={save} onClose={onClose}>{(out) => <>
      {list.map((f) => { const c = notes.filter((n) => n.folder === f.id).length; return (
        <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}><TextInput accessibilityLabel={'Folder ' + f.name} style={[s.input, { flex: 1, minWidth: 0, marginBottom: 0 }]} value={f.name} onChangeText={(t) => setList(list.map((x) => (x.id === f.id ? { ...x, name: t } : x)))} maxLength={24} keyboardAppearance={C.dark ? 'dark' : 'light'} /><Text style={s.dim}>{c}</Text>
          <IconBtn name="trash-outline" label={'Delete folder ' + f.name} color={C.red} onPress={() => { buzz(); smooth(); setList(list.filter((x) => x.id !== f.id)); }} /></View>); })}
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}><TextInput accessibilityLabel="New folder" style={[s.input, { flex: 1, minWidth: 0, marginBottom: 0 }]} value={name} onChangeText={setName} placeholder="New folder" placeholderTextColor={C.dim} maxLength={24} returnKeyType="done" onSubmitEditing={add} keyboardAppearance={C.dark ? 'dark' : 'light'} /><Btn label="Add" disabled={!name.trim()} onPress={add} /></View>
      <Text style={s.hint}>Deleting a folder keeps its notes. They move back to All.</Text>
      <Btn label="Save" kind="blue" onPress={() => out(save())} />
    </>}</Sheet>
  );
}
/** The notes that belong to something in the calendar, inside its own page. */
const Tied = ({ notes, x, onNote }) => (
  <View style={{ marginTop: 6, marginBottom: 12 }}>
    {notesFor(notes, x).map((n) => <Pressable key={n.id} accessibilityRole="button" accessibilityLabel={'Open note ' + noteName(n)} onPress={() => onNote(n)} style={[s.pickRow, { backgroundColor: C.raise, borderRadius: 14, paddingHorizontal: 12, marginBottom: 8 }]}><Ionicons name="document-text-outline" size={18} color={C.gold} /><Text numberOfLines={2} style={[s.body, { flex: 1 }]}>{noteName(n)}</Text><Ionicons name="chevron-forward" size={16} color={C.dim} /></Pressable>)}
    <Btn label="Add a note" onPress={() => onNote({ on: { key: keyOf(x), title: x.title } })} />
  </View>
);

// ---------- options ----------
function Row({ label, children }) { return <View style={s.row}><Text style={[s.rowT, { flex: 1 }]}>{label}</Text>{children}</View>; }
const levelOf = (xp) => Math.floor(xp / PER_LEVEL) + 1;
/** Opens when you tap the panda. A tap on something locked only tries it on up here. */
function WardrobeSheet({ set, xp, mood, now, onChange, onClose }) {
  const [part, setPart] = useState('skin'), [pick, setPick] = useState(null), [act, setAct] = useState(null);
  const level = levelOf(xp), all = part === 'skin' ? SKINS : HATS, open = (l) => set.all || level >= l;
  const skin = pick && pick.skin ? pick.skin : set.skin, hat = pick && pick.hat ? pick.hat : set.hat, need = pick && all[pick.id] ? all[pick.id][1] : 0;
  const wearing = wears(now, false, hat), left = Object.values(SKINS).concat(Object.values(HATS)).map((x) => x[1]).filter((l) => l > level).sort((a, b) => a - b)[0];
  const choose = (id) => {
    buzz();
    const ok = !all[id] || open(all[id][1]);
    setPick(ok ? null : { id, [part]: id });
    if (ok) onChange({ [part]: id });
    setAct({ name: ok ? 'giggle' : 'nod', key: Date.now() });
  };
  const tiles = (part === 'hat' ? [['auto', 'Surprise me', 1], ['none', 'No hat', 1]] : []).concat(Object.keys(all).map((id) => [id, all[id][0], all[id][1]]));
  return (
    <Sheet title="Panda" left="Close" onClose={onClose}>{() => <>
      <View style={s.stage}><Panda size={104} mood={mood === 'worried' ? 'happy' : mood} skin={skin} wear={wearing} act={act} label="Panda preview" onPress={() => setAct({ name: 'hop', key: Date.now() })} /></View>
      <Text style={[s.hint, { textAlign: 'center' }]}>{need ? all[pick.id][0] + ' unlocks at level ' + need + '. You are at level ' + level + '.' : left && !set.all ? 'Level ' + level + '. ' + (PER_LEVEL - (xp % PER_LEVEL)) + ' XP to level ' + (level + 1) + (left === level + 1 ? ' and something new.' : '.') : 'Everything is unlocked.'}</Text>
      <View style={[s.wrap, { justifyContent: 'center' }]}>{[['skin', 'Skins'], ['hat', 'Hats']].map(([k, l]) => <Chip key={k} label={l} on={part === k} onPress={() => { setPart(k); setPick(null); }} />)}</View>
      <View style={s.closet}>{tiles.map(([id, name, l]) => {
        const locked = !open(l), on = set[part] === id;
        return (
          <Press key={part + id} accessibilityLabel={name + (locked ? ', locked until level ' + l : '')} accessibilityState={{ selected: on }} box={{ width: '31.5%' }} onPress={() => choose(id)} style={[s.peg, on && { borderColor: C.blue }]}>
            <View style={locked && { opacity: 0.45 }}><SvgXml width={74} height={part === 'skin' ? 66 : 87} xml={'<svg viewBox="' + (part === 'skin' ? '-6 4 112 100' : '-12 -42 124 146') + '" xmlns="http://www.w3.org/2000/svg">' + SKINS[part === 'skin' ? id : set.skin][3]('happy', C.rim) + (part === 'hat' ? hatArt(id === 'auto' ? wears(now, false, 'auto') || 'party' : id) : '') + '</svg>'} /></View>
            <Text numberOfLines={1} style={s.pegT}>{name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, height: 17 }}>{locked ? <Ionicons name="lock-closed" size={11} color={C.dim} /> : on ? <Ionicons name="checkmark-circle" size={14} color={C.blue} /> : null}{locked ? <Text style={s.pegL}>Level {l}</Text> : null}</View>
          </Press>
        );
      })}</View>
    </>}</Sheet>
  );
}
const LEADS = [[0, 'At the time'], [5, '5 min'], [10, '10 min'], [30, '30 min'], [60, '1 h']];
const Door = ({ icon, label, sub, onPress }) => <Press accessibilityLabel={label} onPress={onPress} style={[s.card, s.item, { backgroundColor: C.raise, marginBottom: 8 }]}><Ionicons name={icon} size={20} color={C.gold} /><View style={{ flex: 1 }}><Text style={s.itemT}>{label}</Text>{sub ? <Text style={s.dim}>{sub}</Text> : null}</View><Ionicons name="chevron-forward" size={18} color={C.dim} /></Press>;
function OptionsSheet({ set, db, onRestore, bills, phone, onOpen, onCalendar, onChange, onClose, onErase }) {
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
      <Switch accessibilityLabel={label} value={set[k]} trackColor={{ true: C.green, false: C.track }} onValueChange={(on) => { onChange({ [k]: on }); if (on) allow().then((ok) => { if (ok) onChange({}); }).catch(() => {}); }} style={{ marginLeft: 10 }} />
    </Row>
  );
  return (
    <Sheet title="Options" left="Close" onClose={onClose}>{(out) => <>
      <Door icon="card-outline" label="Bills and subscriptions" sub={totals(bills).length ? totalWord(bills) + ' a month' : ''} onPress={() => out(() => onOpen({ bills: true }))} />
      <Door icon="bulb-outline" label="What the panda knows" onPress={() => out(() => onOpen({ knows: true }))} />
      <Door icon="color-palette-outline" label="How your days were" onPress={() => out(() => onOpen({ month: Date.now() }))} />
      <Text style={s.sec}>Your name</Text>
      <TextInput style={[s.input, { fontSize: 17 }]} value={set.name} onChangeText={(name) => onChange({ name })} placeholder="For the greeting" placeholderTextColor={C.dim} keyboardAppearance={C.dark ? 'dark' : 'light'} maxLength={30} autoCorrect={false} />
      <Text style={s.sec}>Look</Text>
      <View style={s.themes}>{Object.keys(THEMES).map((k) => {
        const t = THEMES[k], on = set.theme === k;
        return (
          <Press key={k} accessibilityLabel={t.name + ' theme'} accessibilityState={{ selected: on }} box={{ width: '48.5%' }} onPress={() => { buzz(); onChange({ theme: k }); }} style={[s.theme, { backgroundColor: t.bg }, on && { borderColor: C.blue }]}>
            <View style={{ flexDirection: 'row', gap: 5 }}>{[t.blue, t.orange, t.fab || t.card].map((c) => <View key={c} style={[s.swatch, { backgroundColor: c, borderColor: t.line }]} />)}</View>
            <Text numberOfLines={1} style={{ color: t.text, fontSize: 14, fontWeight: '600' }}>{t.name}</Text>
          </Press>
        );
      })}</View>
      <View style={s.wrap}>{[['panda', 'Day and night'], ['dark', 'Plain dark'], ['light', 'Plain light']].map(([k, l]) => <Chip key={k} label={l} on={set.theme === k} onPress={() => onChange({ theme: k })} />)}</View>
      <Text style={s.sec}>Notify me before events</Text>
      <View style={s.wrap}>{LEADS.map(([m, l]) => <Chip key={m} label={l} on={set.lead === m} onPress={() => onChange({ lead: m })} />)}</View>
      <Text style={s.sec}>Notifications</Text>
      {allowed === false ? <View style={{ marginBottom: 10 }}><Btn label="Turn on notifications" kind="blue" onPress={turnOn} /></View> : null}
      {daily('brief', 'Morning briefing')}
      {daily('wrap', 'Evening wrap-up')}
      {daily('mood', 'Ask how my day was')}
      <Btn label="Send a test" onPress={test} />
      {msg ? <Text style={[s.hint, { marginTop: 10, marginBottom: 0 }]}>{msg}</Text> : null}
      <Text style={s.sec}>Wake-up alarm</Text>
      <Row label="Show it on Home from"><When label="Show the alarm on Home from" mode="time" value={minsAt(Date.now(), set.wakeFrom)} onPick={(at1) => onChange({ wakeFrom: minuteOf(at1) })} /></Row>
      <Text style={s.sec}>iPhone calendar</Text>
      <CalendarOptions set={set} phone={phone} onAllow={onCalendar} onChange={onChange} />
      <Text style={s.sec}>Touch</Text>
      <Row label="Unlock all skins and hats"><Switch accessibilityLabel="Unlock all skins and hats" value={set.all} trackColor={{ true: C.green, false: C.track }} onValueChange={(all) => onChange({ all })} /></Row>
      <Row label="Moving background"><Switch accessibilityLabel="Moving background" value={set.alive} trackColor={{ true: C.green, false: C.track }} onValueChange={(alive) => onChange({ alive })} /></Row>
      <Row label="Vibrate on taps"><Switch accessibilityLabel="Vibrate on taps" value={set.haptics} trackColor={{ true: C.green, false: C.track }} onValueChange={(haptics) => onChange({ haptics })} /></Row>
      <Text style={s.sec}>Your data</Text>
      <Text style={s.hint}>Everything is stored only on this device.{set.photoOk ? ' Photos you show the panda are sent to be read, and My day’s server does not keep them.' : ''}{set.textOk ? ' Notes you ask the panda to tidy are sent to be sorted, and are not kept there either.' : ''}</Text>
      {set.textOk ? <Row label="Allow tidying notes"><Switch accessibilityLabel="Allow tidying notes" value trackColor={{ true: C.green, false: C.track }} onValueChange={() => onChange({ textOk: false })} /></Row> : null}
      {set.photoOk ? <Row label="Allow photo reading"><Switch accessibilityLabel="Allow photo reading" value trackColor={{ true: C.green, false: C.track }} onValueChange={() => onChange({ photoOk: false })} /></Row> : null}
      <CopyPart db={db} onRestore={(d) => out(() => onRestore(d))} />
      <Btn label="Erase everything" kind="red" onPress={() => Alert.alert('Erase everything?', 'This deletes all reminders, events, notes, payments, your days and XP on this device. It cannot be undone.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Erase', style: 'destructive', onPress: () => out(onErase) }])} />
    </>}</Sheet>
  );
}

// ---------- what the panda learns ----------
// Everything here comes from taps the user makes anyway, and stays on the phone.
// learn: { since, taps: [{ k, m, w, g }] (which reminder, minute of the day, weekend?, good time?), early: { item: { n, at } }, clear: { topic: time }, answered: day, rules: [...] }
const LEARN = { since: 0, taps: [], early: {}, clear: {}, answered: '', rules: [] };
const DAY_MS = 24 * 60 * MIN, AGAIN = 3; // "Already did it" this many times in a row
const topicOf = (title) => String(title).trim().toLowerCase();
const COMMON = new Set('the and for with from about take make call buy get test exam class lesson practice practise training match game meeting homework study read check clean bring feed water wash give send write finish every today tomorrow edzés óra meccs gyakorlás lecke teszt dolgozat vizsga házi hívd hívni venni vegyél írni csinálni find lány megbeszélés találkozó próba'.split(' '));
/** The word that says what a plan is about: "Football practice" and "Football match" are both about football. */
const mainWord = (title) => topicOf(title).split(/[^\p{L}\p{N}]+/u).find((w) => w.length > 2 && !COMMON.has(w)) || '';
const ruleFits = (r, title) => (r.word ? topicOf(title).split(/[^\p{L}\p{N}]+/u).includes(r.word) : topicOf(title) === r.topic);
const rulesFor = (rules, x, kind) => (rules || []).filter((r) => r.kind === kind && ruleFits(r, x.title));
const needsOf = (rules, x) => rulesFor(rules, x, 'bring').map((r) => r.text).join(', ');
const minuteOf = (t) => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
const isWeekend = (t) => new Date(t).getDay() % 6 === 0;
const minuteWord = (m) => pad(Math.floor(m / 60)) + ':' + pad(m % 60);

/** How well a time has worked before, from about -2 to 2. The same reminder counts three times as much as the others. */
function habit(taps, topic, t) {
  const m = minuteOf(t), w = isWeekend(t);
  const sum = taps.reduce((n, p) => { const far = Math.abs(p.m - m); return far > 150 ? n : n + Math.exp(-((far / 45) ** 2)) * (p.w === w ? 1 : 0.4) * (p.k === topic ? 3 : 1) * (p.g ? 1 : -1.3); }, 0);
  return 2 * Math.tanh(sum / 4);
}
const openHours = (t) => { const m = minuteOf(t); return m >= (isWeekend(t) ? 540 : 450) && m <= 1290; };
/** Is this moment free, and did something just end? */
function momentAt(busy, t) {
  if (busy.some((y) => t > y.at - 10 * MIN && t < y.end)) return null;
  const just = busy.find((y) => y.end <= t && t - y.end <= 20 * MIN);
  return { after: just ? just.title : '' };
}
const busyIn = (items, from, to) => expand(items, from, to).filter((y) => y.type !== 'reminder' && !y.allDay && y.end > y.at);
const whyOf = (best, busyNow) => (best.after ? 'right after ' + best.after : best.h > 0.6 ? 'a time that usually works for you' : busyNow ? 'when you are free' : '');
/** The next good moment for something put off `n` times already, or null if there is none before `until`. */
function betterTime(taps, title, now, items, n = 0, until = now + 36 * HOUR) {
  const busy = busyIn(items, now, until), rings = expand(items, now, until).filter((y) => y.type === 'reminder' && !y.done).map((y) => y.at), topic = topicOf(title), step = 15 * MIN;
  let best = null;
  for (let t = Math.ceil((now + Math.min(180, 30 * (n + 1)) * MIN) / step) * step; t < until; t += step) {
    const spot = openHours(t) && momentAt(busy, t);
    if (!spot) continue;
    const h = habit(taps, topic, t), hr = new Date(t).getHours();
    const score = h + (spot.after ? 0.5 : 0) + (hr >= 16 && hr < 20 ? 0.25 : 0) - ((t - now) / HOUR) * 0.12 - (rings.some((r) => Math.abs(r - t) < 10 * MIN) ? 0.2 : 0);
    if (!best || score > best.score + 1e-9) best = { at: t, score, h, after: spot.after };
  }
  return best && { at: best.at, why: whyOf(best, busy.some((y) => y.at <= now && y.end > now)) };
}
/** A better regular time of day for a reminder that keeps being forgotten. */
function betterMinute(taps, x, now, items) {
  const day = dayStart(x.repeat ? nextTime(x, Math.max(now, x.at - 1)) : addDays(now, 1)), busy = busyIn(items, day, addDays(day, 1)).filter((y) => y.id.split('@')[0] !== x.id), old = minuteOf(x.at);
  let best = null;
  for (let m = 450; m <= 1290; m += 15) {
    const t = new Date(day).setHours(Math.floor(m / 60), m % 60, 0, 0), spot = Math.abs(m - old) >= 45 && openHours(t) && momentAt(busy, t);
    if (!spot) continue;
    const h = habit(taps, topicOf(x.title), t), score = h + (spot.after ? 0.5 : 0) + (m >= 960 && m < 1200 ? 0.25 : 0) - Math.abs(m - old) / 1200;
    if (!best || score > best.score + 1e-9) best = { m, score, h, after: spot.after };
  }
  return best && whyOf(best) ? { m: best.m, why: whyOf(best) } : { m: old, why: '' }; // without a reason it does not guess
}
const keyDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
/** One occurrence of a saved reminder, found by its id. */
function findItem(items, id) {
  const [base, k] = id.split('@'), x = items.find((y) => y.id === base);
  return !x ? null : k ? single(x, k, (x.moved && x.moved[k]) || atTimeOf(keyDay(k), x.at)) : x;
}
/** Reminders that were not done: every missed day of a repeating one, or a single one that is late after being put off. */
function missesOf(x, from, now) {
  const late = now - 4 * HOUR;
  if (x.type !== 'reminder' || x.quiet || from >= late) return [];
  if (x.repeat) return expand([x], from, late).filter((y) => !y.done && y.at > from && y.at < late);
  return !x.done && x.at > from && x.at < late ? [x] : [];
}
/** What a tap teaches. `how`: done, later (not now) or early (already did it). */
function learnTap(d, x, how, t) {
  const learn = d.learn, base = x.id.split('@')[0], tap = (g) => [...learn.taps.slice(-299), { k: topicOf(x.title), m: minuteOf(t), w: isWeekend(t), g }];
  if (x.type !== 'reminder') return learn;
  const early = { ...learn.early };
  if (how === 'early') {
    const was = early[base], item = d.items.find((y) => y.id === base);
    early[base] = { n: was && item && !missesOf(item, was.at, t).length ? was.n + 1 : 1, at: Math.max(x.at, t) };
    return { ...learn, early };
  }
  delete early[base];
  // ticking everything off at bedtime says nothing about a good time, so only a quick "Done" counts
  const fresh = t > x.at - 5 * MIN && t < x.at + 90 * MIN;
  return { ...learn, early, taps: how === 'later' ? (t > x.at - 5 * MIN ? tap(false) : learn.taps) : fresh ? tap(true) : learn.taps };
}
/** "Not now": finds a better moment by itself. A daily one is left for tomorrow when today has no good moment any more. */
function notNow(d, id, now, items) {
  const x = findItem(d.items, id), [base, k] = id.split('@');
  if (!x || x.done) return { db: d };
  const learn = learnTap(d, x, 'later', now), own = d.items.find((y) => y.id === base), n = (own.put && own.put[k || '_']) || 0;
  const until = x.repeat ? Math.min(now + 36 * HOUR, x.repeat === 'daily' || x.repeat === 'weekdays' ? addDays(now, 1).getTime() : nextTime(own, Math.max(now, x.at)) - HOUR) : now + 36 * HOUR;
  const gone = (x.repeat === 'daily' || x.repeat === 'weekdays') && k !== dayKey(now);
  const best = gone ? null : betterTime(learn.taps, x.title, now, items.filter((y) => y.id !== id && y.id !== base), n, until);
  const put = (list) => list.map((y) => (y.id === base ? { ...y, put: { ...(k ? { [k]: n + 1 } : { _: n + 1 }) } } : y));
  return { db: { ...addTo(d, now, { p: 1 }), learn, items: put(best ? moveTo(d.items, id, best.at) : skipDay(d.items, id)) }, at: best ? best.at : 0, why: best ? best.why : '', x };
}

// ---------- the one question a day ----------
/** What the panda would like to ask now, or null. At most one a day. It waits in the mail. */
function questionFor(db, now) {
  const learn = db.learn;
  if (learn.answered === dayKey(now) || !learn.since) return null;
  const own = db.items.filter((x) => !x.cal && x.type === 'reminder');
  const free = own.find((x) => x.repeat && !x.quiet && learn.early[x.id] && learn.early[x.id].n >= AGAIN);
  if (free) return { kind: 'letgo', x: free, n: learn.early[free.id].n };
  const topics = {};
  own.forEach((x) => {
    const k = topicOf(x.title), list = missesOf(x, Math.max(learn.since, learn.clear[k] || 0, now - 14 * DAY_MS), now);
    if (!list.length) return;
    const t = topics[k] || (topics[k] = { kind: 'slip', k, x, n: 0, ids: [] });
    t.n += list.length + (!x.repeat && x.put ? 1 : 0); t.ids.push(...list.map((y) => y.id));
    if (x.repeat) t.x = x;
  });
  const slip = Object.values(topics).filter((t) => t.n > 1).sort((a, b) => b.n - a.n)[0];
  if (slip) return slip;
  const bill = db.bills.find((b) => (b.late || 0) > 1);
  return bill ? { kind: 'late', b: bill } : null;
}
const settle = (d, now, topic, more = {}) => ({ ...d, learn: { ...d.learn, answered: dayKey(now), ...(topic ? { clear: { ...d.learn.clear, [topic]: now } } : {}), ...more } });
const addRule = (d, r) => ({ ...d, learn: { ...d.learn, rules: [...d.learn.rules.filter((o) => !(o.kind === r.kind && o.word === r.word && o.topic === r.topic && (r.kind !== 'bring' || topicOf(o.text) === topicOf(r.text)))), { id: newId(), ...r }] } });
/** Moves a repeating reminder to another time of day. Today's one keeps its time if it has not rung yet. */
function setMinute(items, id, m, now) {
  return items.map((x) => {
    if (x.id !== id) return x;
    const at = (t) => new Date(t).setHours(Math.floor(m / 60), m % 60, 0, 0);
    if (!x.repeat) return { ...x, at: at(now) > now ? at(now) : at(addDays(now, 1)) };
    const k = dayKey(now), today = atTimeOf(new Date(now), x.at), keep = fallsOn(x, dayStart(now)) && !(x.doneOn && x.doneOn[k]) && !(x.moved && x.moved[k]) && at(now) <= now && today > now;
    return { ...x, at: at(x.at), moved: keep ? { ...x.moved, [k]: today } : x.moved || {} };
  });
}
const KINDS = {
  bring: { icon: 'bag-handle-outline', ask: 'What was missing?', hint: 'Shin guards', save: 'Remind me to bring it', done: 'I will ask about it the evening before.', say: (r) => 'Asks the evening before: “' + r.text + ' ready?”' },
  early: { icon: 'walk-outline', ask: 'How much earlier should I tell you to get ready?', save: 'Tell me earlier', done: 'I will tell you when to get ready.', say: (r) => 'Tells you to get ready ' + leadWord(r.min) + ' before' },
  step: { icon: 'footsteps-outline', ask: 'What is a two-minute way to start?', hint: 'Open the book', save: 'Show me this step', done: 'I will only ask for the first step.', say: (r) => 'First step: “' + r.text + '”' },
};
const leadWord = (m) => (m % 60 ? m + ' min' : m / 60 + (m === 60 ? ' hour' : ' hours'));
const aboutRule = (r) => (r.word ? 'Everything with “' + r.word.charAt(0).toUpperCase() + r.word.slice(1) + '”' : '“' + r.title + '”');
/** The small form behind each fix. */
function FixForm({ kind, title, onSave, onBack }) {
  const K1 = KINDS[kind], word = mainWord(title), wide1 = word && topicOf(title) !== word;
  const [text, setText] = useState(kind === 'step' ? stepsFor(title)[0] : ''), [min, setMin] = useState(20), [wide, setWide] = useState(!!word), [error, setError] = useState('');
  function save() {
    const t = text.trim();
    if (kind !== 'early' && !t) { setError('Write one thing first.'); return; }
    onSave({ kind, title, topic: topicOf(title), word: wide ? word : '', ...(kind === 'early' ? { min } : { text: t.charAt(0).toUpperCase() + t.slice(1) }) }, K1.done);
  }
  return (
    <Appear>
      <Text style={[s.itemT, { marginBottom: 10 }]}>{K1.ask}</Text>
      {kind === 'early' ? <View style={s.wrap}>{[10, 20, 30, 45, 60].map((m) => <Chip key={m} label={leadWord(m)} on={min === m} onPress={() => setMin(m)} />)}</View>
        : <TextInput accessibilityLabel={K1.ask} autoFocus={kind === 'bring'} style={[s.input, { fontSize: 17 }]} value={text} onChangeText={(t) => { setText(t); setError(''); }} placeholder={K1.hint} placeholderTextColor={C.dim} maxLength={80} returnKeyType="done" onSubmitEditing={save} keyboardAppearance={C.dark ? 'dark' : 'light'} />}
      {wide1 ? <View style={s.wrap}><Chip label={'Everything with “' + word.charAt(0).toUpperCase() + word.slice(1) + '”'} on={wide} onPress={() => setWide(true)} /><Chip label={'Only “' + clip(title, 24) + '”'} on={!wide} onPress={() => setWide(false)} /></View> : null}
      {error ? <Text accessibilityRole="alert" style={[s.hint, { color: C.red }]}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}><Btn flex label="Back" onPress={onBack} /><Btn flex label="Save" kind="blue" onPress={save} /></View>
    </Appear>
  );
}
const WHAT = [['did', 'I did it'], ['forgot', 'I forgot'], ['early', 'I started too late'], ['bring', 'I didn’t have something'], ['step', 'I couldn’t get started'], ['changed', 'Plans changed']];
/** The panda's question, in the mail. `change` gets a function from the saved data to the new saved data, and words for the message. */
function PandaAsks({ q, db, now, pal, change }) {
  const [step, setStep] = useState('ask'), [min, setMin] = useState(null);
  const title = q.kind === 'late' ? q.b.name : q.x.title, near1 = useMemo(() => (q.kind === 'slip' ? betterMinute(db.learn.taps, q.x, now, db.items) : null), [q.k]);
  const finish = (fn, words) => { cheer(); smooth(); change((d) => settle(fn ? fn(d) : d, Date.now(), q.k), words); };
  const pick = (k) => {
    buzz();
    if (k === 'did') finish((d) => { const left = q.ids.filter((id) => !isDone(d.items, id)); return { ...left.reduce((l, id) => countTick(l, findItem(d.items, id)), d), xp: d.xp + left.length * XP.reminder, items: left.reduce((l, id) => setDone(l, id, true), d.items) }; }, 'Ticked. Well done!');
    else if (k === 'changed') finish(null, 'No problem.');
    else { smooth(); setStep(k); }
  };
  const at = min !== null ? min : near1 && near1.m;
  return (
    <Appear style={[s.card, { padding: 15, marginBottom: 16, backgroundColor: 'transparent', borderColor: C.gold, borderWidth: 1.5 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <Panda label="Panda asking" size={46} mood={q.kind === 'slip' ? 'happy' : 'proud'} skin={pal.skin} wear={pal.wear} />
        <Text style={[s.body, { flex: 1 }]}>{q.kind === 'letgo' ? <>You did <Text style={s.hot}>{title}</Text> {q.n} times without me. Shall I stop reminding you?</>
          : q.kind === 'late' ? <>You paid <Text style={s.hot}>{title}</Text> late twice. Shall I remind you earlier?</> : <><Text style={s.hot}>{title}</Text> slipped {q.n === 2 ? 'twice' : q.n + ' times'} lately. What happened?</>}</Text>
        {step === 'ask' ? <Pressable accessibilityRole="button" accessibilityLabel="Not today" hitSlop={12} onPress={() => { buzz(); smooth(); change((d) => settle(d, Date.now()), ''); }}><Ionicons name="close" size={20} color={C.dim} /></Pressable> : null}
      </View>
      {q.kind === 'letgo' ? <View style={{ flexDirection: 'row', gap: 8 }}><Btn flex label="Keep it" onPress={() => finish((d) => ({ ...d, learn: { ...d.learn, early: { ...d.learn.early, [q.x.id]: { n: -AGAIN, at: now } } } }), 'I will keep reminding you.')} />
        <Btn flex label="Yes, stop" kind="blue" onPress={() => finish((d) => ({ ...d, items: d.items.map((x) => (x.id === q.x.id ? { ...x, quiet: now } : x)) }), 'You don’t need me for that. So proud!')} /></View> : null}
      {q.kind === 'late' ? <View style={{ flexDirection: 'row', gap: 8 }}><Btn flex label="It was on time" onPress={() => finish((d) => ({ ...d, bills: d.bills.map((b) => (b.id === q.b.id ? { ...b, late: 0 } : b)) }), 'Good to know.')} />
        <Btn flex label={q.b.before < 7 ? 'Yes, a week before' : 'Yes, two weeks'} kind="blue" onPress={() => finish((d) => ({ ...d, bills: d.bills.map((b) => (b.id === q.b.id ? { ...b, late: 0, before: b.before < 7 ? 7 : 14 } : b)) }), 'I will tell you earlier.')} /></View> : null}
      {q.kind === 'slip' && step === 'ask' ? <View style={[s.wrap, { marginBottom: 0 }]}>{WHAT.map(([k, l]) => <Chip key={k} label={l} on={k === 'did'} onPress={() => pick(k)} />)}</View> : null}
      {KINDS[step] ? <FixForm kind={step} title={title} onBack={() => setStep('ask')} onSave={(r, words) => finish((d) => addRule(d, r), words)} /> : null}
      {step === 'forgot' ? (
        <Appear>
          <Text style={[s.body, { marginBottom: 10 }]}>{at === minuteOf(q.x.at) ? 'Pick a time that suits you better.' : <>How about <Text style={s.hot}>{minuteWord(at)}</Text> instead of {hm(q.x.at)}{min === null && near1.why ? ', ' + near1.why : ''}?</>}</Text>
          <View style={[s.row, { marginBottom: 6 }]}><Text style={s.rowT}>Time</Text><When label="Time" mode="time" value={new Date(now).setHours(Math.floor(at / 60), at % 60, 0, 0)} onPick={(t) => setMin(minuteOf(t))} /></View>
          <View style={{ flexDirection: 'row', gap: 8 }}><Btn flex label="Back" onPress={() => setStep('ask')} /><Btn flex disabled={at === minuteOf(q.x.at)} label={at === minuteOf(q.x.at) ? 'Move it' : 'Move to ' + minuteWord(at)} kind="blue" onPress={() => finish((d) => ({ ...d, items: setMinute(d.items, q.x.id, at, Date.now()) }), 'Moved to ' + minuteWord(at) + '.')} /></View>
        </Appear>
      ) : null}
    </Appear>
  );
}
/** What waits in the mail: the question of the day, payments that are close and news. `key` is how the red dot knows what was seen. */
function mailOf(db, now) {
  const q = questionFor(db, now), due = dueSoon(db.bills, now), news = newsOf(db, now), name = q && q.kind + (q.k || (q.x || q.b).id);
  return { q, name, due, news, keys: [...news.map((n) => n.key), ...(q ? ['q' + name + db.learn.answered] : []), ...due.map((p) => 'p' + p.b.id + p.k + (p.days < 0 ? 'late' : '')), ...db.mail.log.filter((l) => l.fresh).map((l) => 'n' + l.id)] };
}
const logged = (d, text, more) => ({ ...d, mail: { ...d.mail, log: [{ id: newId(), at: Date.now(), text, ...more }, ...d.mail.log].slice(0, 20) } });
function MailButton({ db, now, onPress }) {
  const mail = useMemo(() => mailOf(db, now), [db, now]), fresh = mail.keys.some((k) => !db.mail.seen.includes(k));
  return <Press accessibilityLabel={fresh ? 'Mail, something new' : 'Mail'} onPress={onPress} style={s.round}><Ionicons name="mail-outline" size={21} color={C.blue} />{fresh ? <View style={{ position: 'absolute', top: 8, right: 8, width: 11, height: 11, borderRadius: 6, backgroundColor: '#ff3b30', borderWidth: 1.5, borderColor: C.card }} /> : null}</Press>;
}
function MailSheet({ db, now, pal, change, onSeen, onBills, onOpen, onClose }) {
  const mail = mailOf(db, now), [undo, setUndo] = useState(null), { log } = db.mail;
  useEffect(() => { if (mail.keys.some((k) => !db.mail.seen.includes(k))) onSeen(mail.keys); }, [mail.keys.join()]);
  const answer = (fn, words) => { const back = change((d) => (words ? logged(fn(d), (mail.q.kind === 'late' ? mail.q.b.name : mail.q.x.title) + ': ' + words) : fn(d)), words); setUndo(() => back); };
  return (
    <Sheet title="Mail" left="Close" onClose={onClose}>{(out) => <>
      {mail.q ? <PandaAsks key={mail.name} q={mail.q} db={db} now={now} pal={pal} change={answer} /> : null}
      {undo && !mail.q ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 }}><Text style={s.body}>{log[0] && now - log[0].at < 2 * MIN ? 'Got it.' : 'I will ask another day.'}</Text><Pressable accessibilityRole="button" hitSlop={12} onPress={() => { undo(); setUndo(null); }}><Text style={[s.link, { fontWeight: '700' }]}>Undo</Text></Pressable></View> : null}
      {mail.news.map((n) => <Door key={n.key} icon={n.icon} label={n.title} onPress={() => out(() => onOpen(n.sheet))} />)}
      {mail.due.map((p) => <Door key={p.b.id + p.k} icon="card-outline" label={p.b.name + ', ' + money(p.b.cost, p.b.cur)} sub={(p.b.trial && p.k === dayKey(p.b.at) ? 'Free trial ends ' + dayWord(p.days).toLowerCase() : dayWord(p.days))} onPress={() => out(onBills)} />)}
      {log.length ? <Text style={s.sec}>Earlier</Text> : null}
      {log.map((l) => <View key={l.id} style={{ flexDirection: 'row', gap: 10, paddingVertical: 8 }}><Ionicons name={l.icon || 'checkmark-circle-outline'} size={18} color={C.gold} /><Text style={[s.body, { flex: 1 }]}>{l.text}</Text><Text style={s.dim}>{dayLabel(l.at)}</Text></View>)}
      {!mail.q && !undo && !mail.news.length && !mail.due.length && !log.length ? <View style={{ alignItems: 'center', paddingVertical: 24 }}><Panda label="Panda resting" size={72} mood="happy" skin={pal.skin} wear={pal.wear} /><Text style={[s.dim, { marginTop: 14, textAlign: 'center' }]}>No mail. I write to you here when I notice something.</Text></View> : null}
    </>}</Sheet>
  );
}
/** "Forgot something" and "I was late", on an event that has begun. */
function AfterEvent({ x, onRule }) {
  const [kind, setKind] = useState('');
  if (x.at > Date.now() || x.type !== 'event') return null;
  if (kind) return <View style={[s.card, { backgroundColor: 'transparent', padding: 14, marginBottom: 12 }]}><FixForm kind={kind} title={x.title} onBack={() => setKind('')} onSave={onRule} /></View>;
  return <View style={{ marginBottom: 4 }}><Text style={s.sec}>Did something go wrong?</Text><View style={s.wrap}><Chip label="Forgot something" onPress={() => setKind('bring')} />{x.allDay ? null : <Chip label="I was late" onPress={() => setKind('early')} />}</View></View>;
}
/** "What the panda knows about you": every line can be changed or deleted. */
function KnowsSheet({ db, change, onClose }) {
  const { taps, rules } = db.learn, good = taps.filter((t) => t.g), gone = db.items.filter((x) => x.quiet), [edit, setEdit] = useState(null), words = useRef('');
  const hours = {};
  good.forEach((t) => { const h = Math.floor(t.m / 60); hours[h] = (hours[h] || 0) + 1; });
  const top = Object.entries(hours).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([h]) => Number(h)).sort((a, b) => a - b), topics = [...new Set(good.map((t) => t.k))].map((k) => { const l = good.filter((t) => t.k === k).map((t) => t.m).sort((a, b) => a - b); return [k, l.length, l[Math.floor(l.length / 2)]]; }).filter((t) => t[1] > 2).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const Line = ({ icon, head, text, onDelete, label, children }) => (
    <View style={[s.card, s.item, { backgroundColor: C.raise, marginBottom: 8 }]}><Ionicons name={icon} size={20} color={C.gold} /><View style={{ flex: 1 }}><Text style={[s.itemT, { fontSize: 16 }]}>{head}</Text>{text ? <Text style={[s.dim, { marginTop: 2 }]}>{text}</Text> : null}{children}</View>
      {onDelete ? <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={10} onPress={() => { buzz(); smooth(); onDelete(); }}><Ionicons name="trash-outline" size={20} color={C.red} /></Pressable> : null}</View>
  );
  return (
    <Sheet title="What the panda knows" left="Close" onClose={onClose}>{() => <>
      <Text style={s.hint}>The panda learns from when you tick reminders or tap “Not now”. It stays on your iPhone, and you can change any of it.</Text>
      <Text style={[s.sec, { marginTop: 0 }]}>Your good times</Text>
      {good.length < 8 ? Line({ icon: 'time-outline', head: 'Still getting to know you', text: good.length + ' of 8. Tick a reminder soon after it rings, when you do it.' }) : Line({ icon: 'time-outline', head: 'You get most done around ' + top.map((h) => minuteWord(h * 60)).join(' and '), text: '“Not now” brings things back around then.' })}
      {topics.map(([k, n, m]) => <View key={k}>{Line({ icon: 'checkmark-circle-outline', head: k.charAt(0).toUpperCase() + k.slice(1), text: 'Works best around ' + minuteWord(Math.round(m / 5) * 5), label: 'Forget the time for ' + k, onDelete: () => change((d) => ({ ...d, learn: { ...d.learn, taps: d.learn.taps.filter((t) => t.k !== k) } })) })}</View>)}
      <Text style={s.sec}>What it does for you</Text>
      {rules.length ? null : <Text style={s.hint}>Nothing yet. When the same thing goes wrong twice, the panda asks what happened and remembers the fix here. You can also tap an event after it starts and choose “Forgot something”.</Text>}
      {rules.map((r) => <View key={r.id}>{Line({ icon: KINDS[r.kind].icon, head: aboutRule(r), text: edit === r.id ? '' : KINDS[r.kind].say(r), label: 'Delete ' + aboutRule(r), onDelete: () => change((d) => ({ ...d, learn: { ...d.learn, rules: d.learn.rules.filter((o) => o.id !== r.id) } })),
        children: edit !== r.id ? <Pressable accessibilityRole="button" accessibilityLabel={'Change ' + aboutRule(r)} hitSlop={8} onPress={() => { buzz(); words.current = r.text || ''; setEdit(r.id); }} style={{ paddingTop: 6 }}><Text style={{ color: C.blue, fontSize: 15, fontWeight: '600' }}>Change</Text></Pressable>
          : r.kind === 'early' ? <View style={[s.wrap, { marginTop: 8, marginBottom: 0 }]}>{[10, 20, 30, 45, 60].map((m) => <Chip key={m} air label={leadWord(m)} on={r.min === m} onPress={() => { change((d) => ({ ...d, learn: { ...d.learn, rules: d.learn.rules.map((o) => (o.id === r.id ? { ...o, min: m } : o)) } })); setEdit(null); }} />)}</View>
            : <TextInput accessibilityLabel="New words" autoFocus defaultValue={r.text} maxLength={80} returnKeyType="done" keyboardAppearance={C.dark ? 'dark' : 'light'} style={[s.input, { backgroundColor: C.sheet, fontSize: 16, marginTop: 8, marginBottom: 0 }]} onChangeText={(t) => { words.current = t; }} onBlur={() => { const t = words.current.trim(); if (t) change((d) => ({ ...d, learn: { ...d.learn, rules: d.learn.rules.map((o) => (o.id === r.id ? { ...o, text: t } : o)) } })); setEdit(null); }} /> })}</View>)}
      {gone.length ? <Text style={s.sec}>You do these without reminders</Text> : null}
      {gone.map((x) => <View key={x.id}>{Line({ icon: 'leaf-outline', head: x.title, children: <Pressable accessibilityRole="button" accessibilityLabel={'Remind me again about ' + x.title} hitSlop={8} style={{ paddingTop: 6 }} onPress={() => { cheer(); smooth(); change((d) => ({ ...d, learn: { ...d.learn, clear: { ...d.learn.clear, [topicOf(x.title)]: Date.now() }, early: Object.fromEntries(Object.entries(d.learn.early).filter(([k]) => k !== x.id)) }, items: d.items.map((y) => (y.id === x.id ? { ...y, quiet: 0, skip: { ...y.skip, ...skipsSince(y) } } : y)) })); }}><Text style={{ color: C.blue, fontSize: 15, fontWeight: '600' }}>Remind me again</Text></Pressable> })}</View>)}
      {taps.length || rules.length ? <View style={{ marginTop: 10 }}><Btn label="Forget all of this" kind="red" onPress={() => { const go1 = () => change((d) => ({ ...d, learn: { ...LEARN, since: Date.now(), answered: d.learn.answered } })); if (NATIVE) Alert.alert('Forget what the panda learned?', 'Your reminders stay. Good times and fixes are deleted.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Forget', style: 'destructive', onPress: go1 }]); else go1(); }} /></View> : null}
    </>}</Sheet>
  );
}
/** The day a reminder was switched off until today, so coming back does not show old ones as missed. */
function skipsSince(x) {
  const out = {};
  for (let d = dayStart(x.quiet); d < dayStart(Date.now()); d = addDays(d, 1)) out[dayKey(d)] = true;
  return out;
}

// ---------- bills and subscriptions ----------
const OFTEN = [['weekly', 'Weekly', 0, 52 / 12], ['monthly', 'Monthly', 1, 1], ['quarterly', 'Every 3 months', 3, 1 / 3], ['yearly', 'Yearly', 12, 1 / 12], ['', 'Once', 0, 0]];
const MONEYS = ['Ft', '€', '$', '£'];
const homeMoney = () => { let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* not known */ } return z === 'Europe/Budapest' ? 'Ft' : z === 'Europe/London' ? '£' : /^Europe/.test(z) ? '€' : '$'; };
const groups = (n, gap) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, gap);
function money(n, cur) {
  const v = Math.round(n * 100) / 100, whole = Math.floor(v), part = Math.round((v - whole) * 100), cents = part ? '.' + pad(part) : '';
  return cur === 'Ft' ? groups(Math.round(v), '\u00a0') + '\u00a0Ft' : cur + groups(whole, ',') + cents;
}
/** "2 990", "2.990" and "2,990" are thousands, "9,99" and "9.99" are cents. */
function readCost(t) {
  const c = String(t).replace(/[\s\u00a0]/g, '').replace(/[^\d.,]/g, ''), n = /^\d{1,3}([.,]\d{3})+$/.test(c) ? c.replace(/[.,]/g, '') : c.replace(/[.,](?=.*[.,])/g, '').replace(',', '.');
  return n && Number.isFinite(Number(n)) ? Number(n) : 0;
}
function billDate(b, i) {
  const a = new Date(b.at), o = OFTEN.find((x) => x[0] === b.repeat);
  if (b.repeat === 'weekly') return addDays(a, i * 7);
  const first = new Date(a.getFullYear(), a.getMonth() + i * o[2], 1);
  return new Date(first.getFullYear(), first.getMonth(), Math.min(a.getDate(), lastOf(first)));
}
function billDates(b, from, to) {
  const out = [];
  for (let i = 0; i < 2000; i++) { const d = billDate(b, i); if (d.getTime() >= to) break; if (d >= from) out.push(d.getTime()); if (!b.repeat) break; }
  return out;
}
const daysTo = (t, now) => Math.round((dayStart(t) - dayStart(now)) / DAY_MS);
/** The payment that matters now. A bill stays until it is ticked as paid, a subscription pays itself. */
function billDue(b, now) {
  const from = b.sub ? dayStart(now) : Math.max(dayStart(b.since), addDays(now, -60)), at = billDates(b, from, addDays(now, 800).getTime()).find((t) => !(b.paid && b.paid[dayKey(t)]));
  return at ? { b, at, k: dayKey(at), days: daysTo(at, now) } : null;
}
const dueSoon = (bills, now) => bills.map((b) => billDue(b, now)).filter((x) => x && x.days <= x.b.before).sort((a, b) => a.at - b.at);
const dayWord = (n) => (n < -1 ? -n + ' days late' : n === -1 ? '1 day late' : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : 'In ' + n + ' days');
/** What is paid every month, by currency. A free trial counts only once it is over. */
function totals(bills, now = Date.now()) {
  const sum = {};
  bills.filter((b) => !b.trial || now >= addDays(b.at, 1).getTime()).forEach((b) => { const per = OFTEN.find((x) => x[0] === b.repeat)[3]; if (per) sum[b.cur] = (sum[b.cur] || 0) + b.cost * per; });
  return Object.entries(sum);
}
const totalWord = (bills, times = 1) => totals(bills).map(([c, n]) => money(n * times, c)).join(' + ');
function billRings(db, now) {
  const out = [], nine = (t) => new Date(t).setHours(9, 0, 0, 0);
  db.bills.forEach((b) => billDates(b, dayStart(now), addDays(now, 45).getTime()).slice(0, 3).filter((t) => !(b.paid && b.paid[dayKey(t)])).forEach((t, i) => {
    const trial = b.trial && t === dayStart(b.at).getTime(), cost = money(b.cost, b.cur);
    (b.before ? (b.sub && !trial ? [b.before] : [b.before, 0]) : [0]).forEach((n) => {
      const at = nine(addDays(t, -n));
      if (at > now) out.push({ id: 'bill:' + b.id + ':' + dayKey(t) + ':' + n, at, title: trial ? b.name + ': free trial ends ' + dayWord(n).toLowerCase() : b.name + ': ' + cost + ' ' + dayWord(n).toLowerCase(), body: trial ? 'Cancel before then, or it costs ' + cost + '.' : b.sub ? 'It renews by itself. Still using it?' : 'Time to pay it.' });
    });
  }));
  return out;
}
const payBill = (d, id, k, now) => ({ ...d, bills: d.bills.map((b) => (b.id === id ? { ...b, paid: { ...b.paid, [k]: now }, late: daysTo(keyDay(k), now) < 0 ? (b.late || 0) + 1 : 0 } : b)) });
/** One payment: only what is useful right now. */
function PayCard({ due, change, onOpen }) {
  const { b, days, k } = due, trial = b.trial && k === dayKey(b.at), late = days < 0, close = days <= Math.max(b.before, 0), no = b.unused || 0;
  const patch = (p, words) => { smooth(); change((d) => ({ ...d, bills: d.bills.map((x) => (x.id === b.id ? { ...x, ...p } : x)) }), words); };
  const gone = () => { cheer(); smooth(); change((d) => ({ ...d, bills: d.bills.filter((x) => x.id !== b.id) }), b.name + ' is off your list' + (b.repeat ? '. That saves ' + money(b.cost * OFTEN.find((x) => x[0] === b.repeat)[3] * 12, b.cur) + ' a year' : '')); };
  const ask1 = b.sub && !trial && close && b.asked !== k, nudge = b.sub && !trial && close && b.asked === k && no > 1;
  return (
    <Press accessibilityLabel={'Payment ' + b.name} onPress={onOpen} style={[s.card, s.item, { marginBottom: 10 }, late && { borderColor: C.orange, borderWidth: 2 }]}>
      <Ionicons name={b.sub ? 'repeat' : 'card-outline'} size={22} color={C.gold} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}><Text style={[s.itemT, { flex: 1 }]}>{b.name}</Text><Text style={s.itemT}>{money(b.cost, b.cur)}</Text></View>
        <Text style={[s.dim, { marginTop: 2 }]}>{trial ? 'Free trial ends ' + dayWord(days).toLowerCase() : dayWord(days) + (b.sub ? ', pays by itself' : '')}</Text>
        {trial ? <View style={s.fixes}><Chip label="I cancelled it" onPress={gone} /><Chip label="I’ll keep it" onPress={() => patch({ trial: false, asked: k }, 'Okay, I will count it in.')} /></View> : null}
        {!b.sub && close ? <View style={s.fixes}><Chip label="Paid" onPress={() => { cheer(); smooth(); change((d) => payBill(d, b.id, k, Date.now()), 'Paid. One less thing to think about.'); }} /></View> : null}
        {ask1 ? <View style={s.fixes}><Text style={[s.dim, { width: '100%', color: C.text }]}>Did you use it lately?</Text><Chip label="Yes" onPress={() => patch({ asked: k, unused: 0 }, '')} /><Chip label="No" onPress={() => patch({ asked: k, unused: no + 1 }, no ? '' : 'Okay. I will ask again next time.')} /></View> : null}
        {nudge ? <View style={s.fixes}><Text style={[s.dim, { width: '100%', color: C.text }]}>You said no {no} times in a row. Maybe cancel it?</Text><Chip label="I cancelled it" onPress={gone} /><Chip label="Keep it" onPress={() => patch({ unused: 0 }, '')} /></View> : null}
      </View>
    </Press>
  );
}
function BillsSheet({ db, now, start, change, onClose }) {
  const [form, setForm] = useState(start || null), saver = useRef(null), bills = db.bills, list = bills.map((b) => billDue(b, now) || { b, at: 0, days: 999 }).sort((a, b) => a.days - b.days);
  const back = form && !start ? () => { Keyboard.dismiss(); smooth(); setForm(null); } : null, isNew = form && !form.id;
  const save = () => { const fn = saver.current(); if (!fn) return null; if (!back) return fn; fn(); back(); return null; };
  return (
    <Sheet title={!form ? 'Bills and subscriptions' : isNew ? 'New payment' : 'Edit payment'} left={!form ? 'Close' : back ? 'Back' : 'Cancel'} onLeft={back} action={form ? (isNew ? 'Add' : 'Save') : ''} onAction={save} onClose={onClose}>{() => (form ? <BillForm key={form.id || 'new'} bill={form} last={bills[bills.length - 1]} saver={saver} onDelete={() => { change((d) => ({ ...d, bills: d.bills.filter((x) => x.id !== form.id) }), form.name + ' deleted'); back(); }} change={change} /> : <>
      {totals(bills).length ? <View style={{ alignItems: 'center', marginTop: 4, marginBottom: 18 }}><Text style={{ color: C.text, fontSize: 32, fontWeight: '700', textAlign: 'center' }}>{totalWord(bills)}</Text><Text style={s.dim}>a month, or {totalWord(bills, 12)} a year</Text></View>
        : bills.length ? null : <Text style={[s.hint, { textAlign: 'center', marginTop: 10, marginBottom: 18 }]}>Add what you pay for, like Spotify or your phone bill. I will add it up and tell you before each payment.</Text>}
      {list.map(({ b, at, days }) => (
        <Press key={b.id} accessibilityLabel={'Change ' + b.name} onPress={() => { buzz(); smooth(); setForm(b); }} style={[s.card, s.item, { backgroundColor: C.raise, marginBottom: 8 }]}>
          <Ionicons name={b.sub ? 'repeat' : 'card-outline'} size={20} color={C.gold} />
          <View style={{ flex: 1 }}><Text style={s.itemT}>{b.name}</Text><Text style={[s.dim, { marginTop: 2 }, days < 0 && { color: C.orange }]}>{!at ? 'Paid' : (b.trial && at === dayStart(b.at).getTime() ? 'Trial ends ' + dayLabel(at).replace(/^To/, 'to') : days < 0 ? dayWord(days) : dayLabel(at))}</Text></View>
          <View style={{ alignItems: 'flex-end' }}><Text style={s.itemT}>{money(b.cost, b.cur)}</Text><Text style={s.dim}>{OFTEN.find((x) => x[0] === b.repeat)[1].toLowerCase()}</Text></View>
        </Press>
      ))}
      <View style={{ marginTop: 6 }}><Btn label="Add a payment" kind="blue" onPress={() => { buzz(); smooth(); setForm({}); }} /></View>
    </>)}</Sheet>
  );
}
function BillForm({ bill, last, saver, onDelete, change }) {
  const isNew = !bill.id, [name, setName] = useState(bill.name || ''), [cost, setCost] = useState(bill.cost ? String(bill.cost) : ''), [cur, setCur] = useState(bill.cur || (last ? last.cur : homeMoney())), [sub, setSub] = useState(bill.sub !== false), [trial, setTrial] = useState(!!bill.trial);
  const [repeat, setRepeat] = useState(bill.repeat === undefined ? 'monthly' : bill.repeat), [at, setAt] = useState(() => { const d = bill.id && billDue(bill, Date.now()); return d ? d.at : bill.at || addDays(Date.now(), 7).getTime(); }), [before, setBefore] = useState(bill.before === undefined ? 3 : bill.before), [error, setError] = useState('');
  const shown = useRef(at).current;
  function save() {
    const t = name.trim(), c = readCost(cost), day = dayStart(at).getTime();
    if (!t) { setError('Give it a name first.'); return null; }
    if (!c) { setError('How much is it?'); return null; }
    // the first date is kept when nothing about it changed, so "the 31st" stays the 31st
    const same = !isNew && repeat === bill.repeat && sameDay(at, shown);
    const b = { ...bill, id: bill.id || newId(), name: t, cost: c, cur, sub: sub && !!repeat, trial: sub && !!repeat && trial, repeat, before, at: same ? bill.at : day, since: isNew || !same ? Math.min(day, Date.now()) : bill.since };
    return () => change((d) => ({ ...d, bills: isNew ? [...d.bills, b] : d.bills.map((x) => (x.id === b.id ? b : x)) }), isNew ? b.name + ' added' : '');
  }
  saver.current = save;
  return (
    <Appear>
      <TextInput accessibilityLabel="Payment name" autoFocus={isNew} style={s.input} value={name} onChangeText={(t) => { setName(t); setError(''); }} placeholder={sub ? 'Spotify' : 'Electricity'} placeholderTextColor={C.dim} maxLength={60} keyboardAppearance={C.dark ? 'dark' : 'light'} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}><TextInput accessibilityLabel="Cost" style={[s.input, { flex: 1, minWidth: 0, marginBottom: 0 }]} value={cost} onChangeText={(t) => { setCost(t); setError(''); }} placeholder="Cost" placeholderTextColor={C.dim} keyboardType="decimal-pad" maxLength={12} keyboardAppearance={C.dark ? 'dark' : 'light'} />{MONEYS.map((m) => <Chip key={m} label={m} on={cur === m} onPress={() => setCur(m)} />)}</View>
      <View style={s.wrap}><Chip label="Subscription" on={sub} onPress={() => { setSub(true); if (!repeat) setRepeat('monthly'); }} /><Chip label="Bill I pay myself" on={!sub} onPress={() => setSub(false)} /></View>
      <Text style={[s.sec, { marginTop: 0 }]}>How often</Text>
      <View style={s.wrap}>{OFTEN.filter((o) => o[0] || !sub).map(([k, l]) => <Chip key={k} label={l} on={repeat === k} onPress={() => setRepeat(k)} />)}</View>
      {sub ? <Row label="Free trial right now"><Switch accessibilityLabel="Free trial right now" value={trial} trackColor={{ true: C.green, false: C.track }} onValueChange={setTrial} /></Row> : null}
      <View style={s.row}><Text style={s.rowT}>{sub && trial ? 'Trial ends' : 'Next payment'}</Text><When label="Next payment" mode="date" value={at} onPick={setAt} /></View>
      <Text style={[s.sec, { marginTop: 0 }]}>Remind me</Text>
      <View style={s.wrap}>{[...new Set([0, 1, 3, 7, before])].sort((a, b) => a - b).map((n) => <Chip key={n} label={n === 0 ? 'That day' : n === 7 ? '1 week before' : n === 14 ? '2 weeks before' : n + (n === 1 ? ' day before' : ' days before')} on={before === n} onPress={() => setBefore(n)} />)}</View>
      {error ? <Text accessibilityRole="alert" style={[s.hint, { color: C.red }]}>{error}</Text> : null}
      {!isNew ? <Btn label="Delete payment" kind="red" onPress={onDelete} /> : null}
    </Appear>
  );
}
// ---------- what is kept of every day, for the month and the year ----------
// days: { '2027-1-12': { m: how it was 1-5 (0 = skipped), t: a line about it, r: reminders, s: routine steps, e: events, h: minutes of events, f: focus minutes, p: put off, u: minute of getting up } }
// years: { 2027: { hours: [24], top: { topic: { t: title, n, k: 'r' or 'e' } } } } . Kept apart from the items, so deleting one later changes nothing.
const MOODS = [['', ''], ['Awful', '#3f6fe0'], ['Bad', '#8fb4f2'], ['Okay', '#bfe2b6'], ['Good', '#f3c56b'], ['Great', '#ef8f4e']];
const moodInk = (m) => (m === 1 ? '#ffffff' : '#1c2340');
function addTo(d, t, p) {
  const k = dayKey(t), x = { ...((d.days || {})[k] || {}) };
  Object.keys(p).forEach((f) => { x[f] = Math.max(0, (x[f] || 0) + p[f]); });
  return { ...d, days: { ...d.days, [k]: x } };
}
function addTop(d, t, title, kind, n, hour) {
  const y = new Date(t).getFullYear(), was = (d.years || {})[y] || { hours: Array(24).fill(0), top: {} }, k = kind + ':' + topicOf(title), old = was.top[k] || { t: title.trim(), n: 0, k: kind };
  let top = { ...was.top, [k]: { ...old, n: Math.max(0, old.n + n) } };
  if (Object.keys(top).length > 400) top = Object.fromEntries(Object.entries(top).sort((a, b) => b[1].n - a[1].n).slice(0, 300));
  return { ...d, years: { ...d.years, [y]: { hours: hour === undefined ? was.hours : was.hours.map((v, i) => (i === hour ? Math.max(0, v + n) : v)), top } } };
}
/** Counts a tick, or takes one back with n = -1. Events are counted when their day is over, ticked or not. */
function countTick(d, x, n = 1, t = Date.now()) {
  if (!x || x.type === 'event') return d;
  return x.type === 'routine' ? addTo(d, t, { s: n }) : addTop(addTo(d, t, { r: n }), t, x.title, 'r', n, new Date(t).getHours());
}
/** Events of one day. All-day ones from the iPhone are mostly holidays and name days, so they are left out. */
const eventsOn = (items, day) => expand(items, day, addDays(day, 1)).filter((x) => x.type === 'event' && sameDay(x.at, day) && !(x.cal && x.allDay));
const eventMins = (l) => l.reduce((n, x) => n + (x.allDay ? 0 : Math.min(16 * 60, Math.max(0, Math.round((x.end - x.at) / MIN)))), 0);
/** Writes down the events of every day that is over. The very first time it also counts what was ticked this year. */
function tally(d, items, now) {
  const today = dayStart(now).getTime(), first = new Date(new Date(now).getFullYear(), 0, 1).getTime();
  if (d.tally >= today) return d;
  let out = { ...d, tally: today };
  if (!d.tally) {
    d.items.filter((x) => x.type !== 'event').forEach((x) => {
      const times = x.repeat ? Object.keys(x.doneOn || {}).filter((k) => x.doneOn[k]).map((k) => atTimeOf(keyDay(k), x.at)) : x.done ? [x.at] : [];
      times.filter((t) => t >= first && t < addDays(now, 1).getTime()).forEach((t) => { out = countTick(out, x, 1, t); });
    });
  }
  for (let day = new Date(d.tally || first); day.getTime() < today; day = addDays(day, 1)) {
    const l = eventsOn(items, day);
    if (l.length) out = addTo(out, day, { e: l.length, h: eventMins(l) });
    l.filter((x) => !x.cal).forEach((x) => { out = addTop(out, day, x.title, 'e', 1); }); // the names of iPhone events are never saved
  }
  return out;
}
const setMood = (d, k, p) => ({ ...d, days: { ...d.days, [k]: { ...((d.days || {})[k] || {}), ...p } } });
/** The day to ask about now: today in the evening, yesterday until noon when it was missed. */
function dayToAsk(db, now) {
  if (!db.set.mood) return null;
  const m = minuteOf(now), eve = m >= db.set.moodAt, t = eve ? dayStart(now) : m < 720 ? addDays(now, -1) : null;
  if (!t || (!eve && t < dayStart(db.learn.since))) return null;
  const k = dayKey(t);
  return db.days[k] && db.days[k].m !== undefined ? null : { k, ask: eve || m < 240 ? 'How was your day?' : 'How was yesterday?' };
}
const moodOn = (db, t) => (db.days[dayKey(t)] || {}).m || 0;
const mean = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
/** The weeks of a month, Monday first, each with how it was on average. */
function weeksOf(db, t) {
  const d = new Date(t), first = new Date(d.getFullYear(), d.getMonth(), 1), last = new Date(d.getFullYear(), d.getMonth() + 1, 0), out = [];
  for (let w = monday(first); w <= last; w = addDays(w, 7)) {
    const list = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(w, i)), rated = list.filter((x) => x.getMonth() === d.getMonth()).map((x) => moodOn(db, x)).filter(Boolean);
    out.push({ at: w, list, n: rated.length, avg: mean(rated) });
  }
  return out;
}
/** What the month looked like, in a sentence. */
function monthWords(db, t) {
  const d = new Date(t), all = Array.from({ length: lastOf(d) }, (_, i) => moodOn(db, new Date(d.getFullYear(), d.getMonth(), i + 1))).filter(Boolean);
  if (!all.length) return 'Tap a day to say how it was.';
  const good = all.filter((m) => m > 3).length, bad = all.filter((m) => m < 3).length, full = weeksOf(db, t).filter((w) => w.n > 2).sort((a, b) => b.avg - a.avg), name = (w) => 'the week of ' + (w.at.getMonth() === d.getMonth() ? w.at.getDate() : 1) + ' ' + MONTHS[d.getMonth()].slice(0, 3);
  const count = (n, w) => n + ' ' + w + (n === 1 ? ' day' : ' days');
  return count(good, 'good') + ', ' + count(all.length - good - bad, 'okay') + ' and ' + count(bad, 'bad') + '.' + (full.length > 1 && full[0].avg - full[full.length - 1].avg > 0.5 ? ' Best was ' + name(full[0]) + ', hardest ' + name(full[full.length - 1]) + '.' : '');
}
/** Everything the year show needs. Today's events count from the moment they start. */
function yearOf(db, y, now) {
  const r = { y, r: 0, s: 0, e: 0, h: 0, f: 0, p: 0, active: 0, moods: [], months: Array.from({ length: 12 }, () => []), week: Array.from({ length: 7 }, () => []), streak: 0, best: null, up: null, longFocus: null };
  const live = new Date(now).getFullYear() === y && db.tally >= dayStart(now).getTime() ? eventsOn(db.items, now).filter((x) => x.at <= now) : [];
  let run = 0;
  for (let t = new Date(y, 0, 1); t.getFullYear() === y && t <= now; t = addDays(t, 1)) {
    const k = dayKey(t), x = { ...(db.days[k] || {}) };
    if (live.length && sameDay(t, now)) { x.e = live.length; x.h = eventMins(live); }
    ['r', 's', 'e', 'h', 'f', 'p'].forEach((f) => { r[f] += x[f] || 0; });
    const done = (x.r || 0) + (x.s || 0), sum = done + (x.e || 0);
    run = done ? run + 1 : sameDay(t, now) ? run : 0;
    r.streak = Math.max(r.streak, run);
    if (sum || x.f || x.m) r.active += 1;
    if (sum && (!r.best || sum > r.best.n)) r.best = { t, n: sum };
    if (x.f && (!r.longFocus || x.f > r.longFocus.n)) r.longFocus = { t, n: x.f };
    if (x.u && x.u > 180 && (!r.up || x.u < r.up.n)) r.up = { t, n: x.u };
    if (x.m) { r.moods.push(x.m); r.months[t.getMonth()].push(x.m); r.week[t.getDay()].push(x.m); }
  }
  const own = (db.years || {})[y] || { hours: [], top: {} }, top = (k) => Object.values(own.top).filter((x) => x.k === k && x.n).sort((a, b) => b.n - a.n).slice(0, 3);
  const peak = own.hours.reduce((b, n, i) => (n > (b ? b.n : 2) ? { i, n } : b), null), from = new Date(y, 0, 1).getTime(), to = new Date(y + 1, 0, 1).getTime();
  const top1 = (l, need) => l.map((m, i) => ({ i, avg: mean(m), n: m.length })).filter((m) => m.n >= need).sort((a, b) => b.avg - a.avg)[0] || null;
  const made = db.notes.map((n) => parseInt(String(n.id).slice(0, 8), 36)).filter((t) => t >= from && t < to).length;
  return { ...r, did: r.r + r.s, doing: top('r'), going: top('e'), peak: peak && peak.i, notes: made, month: top1(r.months, 5), day: top1(r.week, 3), rated: r.moods.length, mood: mean(r.moods) };
}
const yearRuns = (y, now) => { const d = new Date(now); return d.getFullYear() === y && !(d.getMonth() === 11 && d.getDate() > 27); };
function pandaKind(r) {
  if (r.did + r.e < 10) return ['New friend', 'We have only just met. I can’t wait to see what you do.'];
  if (r.f >= 60 * 10 && r.f > r.h) return ['Deep-focus panda', 'You sit down, and things get done.'];
  if (r.e > r.did) return ['Out-and-about panda', 'Always on the way to something.'];
  if (r.peak !== null && r.peak < 10) return ['Early-bamboo panda', 'Most things are done before others wake up.'];
  if (r.peak >= 20) return ['Night panda', 'You come alive when it gets dark.'];
  return r.streak >= 14 ? ['Never-miss panda', 'Day after day, you showed up.'] : ['Steady panda', 'One thing at a time, all year long.'];
}
/** News that waits in the mail: the month when it ends, the year from 28 December until the end of January. */
function newsOf(db, now) {
  const d = new Date(now), out = [], over = sameDay(now, new Date(d.getFullYear(), d.getMonth() + 1, 0)) && minuteOf(now) >= db.set.moodAt, m = over ? d : d.getDate() < 6 ? new Date(d.getFullYear(), d.getMonth() - 1, 1) : null;
  if (m && weeksOf(db, m).reduce((n, w) => n + w.n, 0) > 2) out.push({ key: 'm' + m.getFullYear() + '-' + m.getMonth(), icon: 'color-palette-outline', title: 'Your ' + MONTHS[m.getMonth()] + ' in colour', sheet: { month: m.getTime() } });
  const y = d.getMonth() === 11 && d.getDate() > 27 ? d.getFullYear() : d.getMonth() === 0 ? d.getFullYear() - 1 : 0;
  if (y && yearOf(db, y, now).active > 2) out.push({ key: 'y' + y, icon: 'sparkles-outline', title: 'Your ' + y + ' is ready', sheet: { year: y } });
  return out;
}
function moodRings(db, now) {
  const out = [], d = new Date(now), year = new Date(d.getFullYear(), 11, 28, 18).getTime();
  for (let i = 0; db.set.mood && i < 7; i++) {
    const day = addDays(now, i), at = minsAt(day, db.set.moodAt), k = dayKey(day);
    if (at > now && !(db.days[k] && db.days[k].m !== undefined)) out.push({ id: 'mood:' + k, kind: 'mood', at, title: 'How was your day?', body: day.getDate() === lastOf(day) ? 'Then see your whole ' + MONTHS[day.getMonth()] + ' in colour.' : 'Hold this to answer, or tap to open.' });
  }
  if (year > now && year - now < 40 * DAY_MS) out.push({ id: 'year', at: year, title: 'Your ' + d.getFullYear() + ' is ready', body: 'The panda looked back at your whole year. Come and see.' });
  return out;
}

// ---------- how the day was, on screen ----------
/** Five pandas that can be told apart at a glance: ears, brows, eyes and mouth all change. They are always the classic one, so the moods look the same with every skin. */
const MOOD_ART = (() => {
  const W = '#ffffff', ink = K;
  const ears = (x, y, tilt = 0) => [[x, y, -tilt], [100 - x, y, tilt]].map(([cx, cy, a]) => '<g transform="rotate(' + a + ' ' + cx + ' ' + cy + ')">' + oval(cx, cy, 13, 13 + Math.abs(tilt) / 6, ink) + oval(cx, cy + 1, 6.5, 7, '#57525f') + '</g>').join('');
  const head = oval(50, 56, 41, 38, W) + patches(ink), nose = oval(50, 68, 3.8, 2.7, ink);
  const open = (dy, big = 1) => [36, 64].map((x) => oval(x, 60, 5.8 * big, 6.6 * big, '#0b0b0f') + ball(x + 1.9, 57.4 + dy, 2.5 * big, W) + ball(x - 2, 62.6 + dy / 2, 1.1 * big, W)).join('');
  const brows = (up, h) => draw('M27 ' + (h + up) + ' L42 ' + h + ' M73 ' + (h + up) + ' L58 ' + h, ink, 3.2);
  const cheeks = (a, c = '#ff8fae') => oval(22, 72, 7, 4.6, c, ' fill-opacity="' + a + '"') + oval(78, 72, 7, 4.6, c, ' fill-opacity="' + a + '"');
  const star = (x, y, z) => path('M' + [[0, -1], [0.3, -0.3], [1, 0], [0.3, 0.3], [0, 1], [-0.3, 0.3], [-1, 0], [-0.3, -0.3]].map(([p, q]) => n1(x + p * z) + ' ' + n1(y + q * z)).join(' L') + 'z', '#ffdf5e', ' stroke="#a8641a" stroke-width="1" stroke-linejoin="round"');
  return ['',
    ears(12, 38, 38) + head + path('M30 63 h10 l1.5 26 q-6.5 5 -13 0z M60 63 h10 l1.5 26 q-6.5 5 -13 0z', '#3f9bff', ' fill-opacity="0.85"') + draw('M29 60 q7 6 14 0 M57 60 q7 6 14 0', W, 3.2) + brows(7, 40) + nose + path('M39 88 Q50 68 61 88 Q50 83.5 39 88z', ink),
    ears(16, 30, 18) + head + open(4) + brows(5, 42) + nose + draw('M41 82 Q50 73 59 82', ink, 3.4) + path('M25 69 q-5.5 8 0 11.5 q5.5 -3.5 0 -11.5z', '#3f9bff'),
    ears(22, 24) + head + cheeks(0.35) + open(0) + nose + draw('M42 78 H58', ink, 3.4),
    ears(22, 22) + head + cheeks(0.8) + open(0, 1.12) + nose + draw('M38 73 Q50 87 62 73', ink, 3.6),
    ears(24, 18, -10) + head + cheeks(1) + draw('M29 62 Q36 52 43 62 M57 62 Q64 52 71 62', W, 3.6) + nose + path('M35 72.5 H65 Q63 92 50 92 Q37 92 35 72.5z', ink) + path('M41 85 Q50 78 59 85 Q56 90.5 50 90.5 Q44 90.5 41 85z', '#ff7d9c') + star(91, 18, 9) + star(6, 42, 6.5),
  ];
})();
const moodFace = (m) => '<svg viewBox="-7 -3 114 114" xmlns="http://www.w3.org/2000/svg">' + MOOD_ART[m] + '</svg>';
function MoodRow({ value, onPick }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 4 }}>{[1, 2, 3, 4, 5].map((m) => (
      <Press key={m} accessibilityLabel={MOODS[m][0]} accessibilityState={{ selected: value === m }} box={{ flex: 1 }} onPress={() => { buzz(); onPick(m); }} style={{ alignItems: 'center', paddingVertical: 8, borderRadius: 16, backgroundColor: value === m ? MOODS[m][1] : 'transparent' }}>
        <SvgXml width={44} height={44} xml={moodFace(m)} /><Text style={{ marginTop: 5, fontSize: 13, fontWeight: '600', color: value === m ? moodInk(m) : C.text }}>{MOODS[m][0]}</Text>
      </Press>
    ))}</View>
  );
}
/** The evening question, on the whole screen. The panda you tap rolls into its day in the calendar and colours it. */
function DayScreen({ db, ask, look, onPick, onSkip, onDone }) {
  const inset = useSafeAreaInsets(), { width, height } = useWindowDimensions(), [m, setM] = useState(0), breath = useSway(1500, !m);
  const leave = useRef(new Animated.Value(0)).current, go = useRef(new Animated.Value(0)).current, land = useRef(new Animated.Value(0)).current, words = useRef(new Animated.Value(0)).current, out = useRef(new Animated.Value(1)).current;
  const day = keyDay(ask.k), [weeks] = useState(() => weeksOf(db, day).map((w) => w.list.map((x) => ({ x, here: x.getMonth() === day.getMonth(), v: x.getMonth() === day.getMonth() ? moodOn(db, x) : 0 }))));
  // every place is worked out instead of measured, so the panda always lands exactly on its day
  const wide = Math.min(width - 36, 480), left = (width - wide) / 2, top = inset.top + 104, gap = 10, tall = Math.min(128, (height - top - inset.bottom - 24 - gap * 4) / 5), big = Math.min(92, tall - 14);
  const cell = wide / 7, rowH = Math.min(56, cell + 4), gridTop = Math.max(inset.top + 130, (height - weeks.length * rowH) / 2 - 20), col = (day.getDay() + 6) % 7, row = weeks.findIndex((w) => sameDay(w[col].x, day));
  const from = { x: left + 18 + big / 2, y: top + (5 - (m || 1)) * (tall + gap) + tall / 2 }, to = { x: left + cell * (col + 0.5), y: gridTop + rowH * (row + 0.5) };
  const close = useRef(onDone), leaving = useRef(false);
  close.current = onDone;
  const shut = (fn) => { if (leaving.current) return; leaving.current = true; slideTo(out, 0, 260).start(() => fn()); };
  function pick(n) {
    if (m || leaving.current) return;
    buzz(); setM(n); onPick(n);
    const time = (v, duration, easing) => Animated.timing(v, { toValue: 1, duration: ms(duration), easing: Easing.inOut(easing), useNativeDriver: true });
    Animated.sequence([time(leave, 320, Easing.quad), Animated.delay(ms(120)), time(go, 950, Easing.cubic)]).start(({ finished }) => {
      if (!finished) return;
      cheer();
      springTo(land, 1).start(); slideTo(words, 1, 420).start();
    });
  }
  useEffect(() => { if (!m) return undefined; const t = setTimeout(() => shut(() => close.current()), 4600); return () => clearTimeout(t); }, [m]);
  const gone = leave.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), month = MONTHS[day.getMonth()], same = m ? 1 + weeks.flat().filter((c) => c.v === m && !sameDay(c.x, day)).length : 0;
  const arc = [0, 0.25, 0.5, 0.75, 1];
  return (
    <Animated.View accessibilityViewIsModal testID="day-screen" style={[StyleSheet.absoluteFill, { backgroundColor: C.bg, opacity: out }]}>
      <LinearGradient colors={C.glow} locations={[0, 0.4, 0.6, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Backdrop look={look} on={db.set.alive} />
      <Animated.View pointerEvents={m ? 'none' : 'auto'} style={{ position: 'absolute', left, width: wide, top: inset.top + 14, opacity: gone }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Skip this day" hitSlop={14} style={{ alignSelf: 'flex-end' }} onPress={() => { buzz(); shut(onSkip); }}><Text style={s.link}>Skip</Text></Pressable>
        <Text style={{ color: C.text, fontSize: 30, fontWeight: '700', textAlign: 'center', marginTop: 6 }}>{ask.ask}</Text>
      </Animated.View>
      {[5, 4, 3, 2, 1].map((n, i) => (
        <Animated.View key={n} pointerEvents={m ? 'none' : 'auto'} style={{ position: 'absolute', left, width: wide, top: top + i * (tall + gap), height: tall, opacity: gone, transform: [{ scale: leave.interpolate({ inputRange: [0, 1], outputRange: [1, 0.93] }) }] }}>
          <Appear i={i}><Press accessibilityLabel={MOODS[n][0]} onPress={() => pick(n)} style={{ height: tall, borderRadius: 28, backgroundColor: MOODS[n][1], flexDirection: 'row', alignItems: 'center', paddingLeft: 18, gap: 18 }}>
            <Animated.View style={{ width: big, height: big, opacity: m === n ? 0 : 1, transformOrigin: '50% 100%', transform: [{ scaleY: breath.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? [1, 1.05] : [1.05, 1] }) }] }}><SvgXml width={big} height={big} xml={moodFace(n)} /></Animated.View>
            <Text style={{ fontSize: 26, fontWeight: '800', color: moodInk(n) }}>{MOODS[n][0]}</Text>
          </Press></Appear>
        </Animated.View>
      ))}
      {m ? (
        <>
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left, width: wide, top: gridTop - 82, height: 82, opacity: leave }}>
            <Text style={{ color: C.text, fontSize: 30, fontWeight: '700', textAlign: 'center' }}>{month}</Text>
            <View style={{ flexDirection: 'row', position: 'absolute', left: 0, right: 0, bottom: 6 }}>{[1, 2, 3, 4, 5, 6, 0].map((i) => <Text key={i} style={[s.mw, { color: C.text }]}>{DAY_NAMES[i]}</Text>)}</View>
          </Animated.View>
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left, width: wide, top: gridTop, opacity: leave }}>{weeks.map((w, k) => (
            <View key={k} style={{ flexDirection: 'row', height: rowH }}>{w.map(({ x, here, v }, c) => {
              const me = k === row && c === col;
              return <View key={c} style={{ flex: 1, padding: 2 }}>{here ? (
                <View style={{ flex: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: v && !me ? MOODS[v][1] : C.card, borderWidth: 1, borderColor: C.line, opacity: x > day ? 0.5 : 1 }}>
                  {me ? <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 14, backgroundColor: MOODS[m][1], opacity: land.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }), transform: [{ scale: land.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1.06] }) }] }]} /> : <Text style={{ fontSize: 16, fontWeight: '600', color: v ? moodInk(v) : C.text }}>{x.getDate()}</Text>}
                </View>) : null}</View>;
            })}</View>
          ))}</Animated.View>
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: to.x - cell * 0.75, top: to.y - cell * 0.75, width: cell * 1.5, height: cell * 1.5, borderRadius: cell, borderWidth: 4, borderColor: MOODS[m][1], opacity: land.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 1, 0], extrapolate: 'clamp' }), transform: [{ scale: land.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.5] }) }] }} />
          <Animated.View pointerEvents="none" testID="flying" style={{ position: 'absolute', left: from.x - big / 2, top: from.y - big / 2, width: big, height: big, borderRadius: big / 2, backgroundColor: MOODS[m][1], transform: [
            { translateX: go.interpolate({ inputRange: [0, 1], outputRange: [0, to.x - from.x] }) },
            { translateY: go.interpolate({ inputRange: arc, outputRange: arc.map((p) => (to.y - from.y) * p - 280 * p * (1 - p)) }) },
            { rotate: go.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
            { scale: go.interpolate({ inputRange: [0, 0.25, 1], outputRange: [1, 1.12, (cell - 10) / big] }) }] }}><SvgXml width={big} height={big} xml={moodFace(m)} /></Animated.View>
          <Animated.View style={{ position: 'absolute', left, width: wide, top: gridTop + weeks.length * rowH + 22, alignItems: 'center', opacity: words }}>
            <Text style={[s.body, { textAlign: 'center', fontSize: 18, lineHeight: 26, marginBottom: 18 }]}>{m < 3 ? 'Thank you for telling me. Tomorrow is a new day.' : 'That makes ' + same + ' ' + MOODS[m][0].toLowerCase() + (same === 1 ? ' day' : ' days') + ' in ' + month + '.'}</Text>
            <Btn label="Close" kind="blue" onPress={() => shut(onDone)} />
          </Animated.View>
        </>
      ) : null}
    </Animated.View>
  );
}
function MonthSheet({ db, now, start, onSet, onYear, onClose }) {
  const [at, setAt] = useState(() => { const d = new Date(start); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); }), [pick, setPick] = useState(sameDay(start, now) ? dayKey(now) : ''), words = useRef(null);
  const d = new Date(at), weeks = weeksOf(db, at), last = at >= new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1).getTime(), day = pick ? db.days[pick] || {} : null;
  const keep = () => { if (words.current && words.current.k) onSet(words.current.k, { t: words.current.t.trim() }); words.current = null; };
  const move = (n) => { buzz(); keep(); setPick(''); setAt(new Date(d.getFullYear(), d.getMonth() + n, 1).getTime()); };
  const week = Array.from({ length: 7 }, (_, i) => moodOn(db, addDays(now, -i))).filter(Boolean), hard = last && week.filter((m) => m < 3).length > 3;
  const did = day ? [[(day.r || 0) + (day.s || 0), 'thing done', 'things done'], [day.e || 0, 'event', 'events'], [day.f || 0, 'minute of focus', 'minutes of focus']].filter((x) => x[0]).map((x) => x[0] + ' ' + x[x[0] === 1 ? 1 : 2]).join(', ') : '';
  return (
    <Sheet title="How your days were" left="Close" onOut={keep} onClose={onClose}>{(out) => <>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}><Text style={[s.big, { flex: 1 }]}>{MONTHS[d.getMonth()]} {d.getFullYear()}</Text><IconBtn name="chevron-back" label="Month before" onPress={() => move(-1)} />{last ? <View style={s.icon} /> : <IconBtn name="chevron-forward" label="Month after" onPress={() => move(1)} />}</View>
      <View style={{ flexDirection: 'row', paddingHorizontal: 4 }}>{[1, 2, 3, 4, 5, 6, 0].map((i) => <Text key={i} style={s.mw}>{DAY_NAMES[i]}</Text>)}</View>
      {weeks.map((w) => (
        <View key={w.at.getTime()} style={{ flexDirection: 'row', padding: 4, marginBottom: 3, borderRadius: 16, backgroundColor: w.n ? MOODS[Math.round(w.avg)][1] + (C.dark ? '40' : '59') : 'transparent' }}>{w.list.map((x) => {
          const k = dayKey(x), here = x.getMonth() === d.getMonth(), m = here ? moodOn(db, x) : 0, later = x > now;
          return here ? (
            <Pressable key={k} disabled={later} accessibilityRole="button" accessibilityLabel={x.getDate() + ' ' + MONTHS[x.getMonth()] + (m ? ', ' + MOODS[m][0] : '')} accessibilityState={{ selected: pick === k }} onPress={() => { buzz(); keep(); setPick(k); }} style={{ flex: 1, padding: 2 }}>
              <View style={{ height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: m ? MOODS[m][1] : later ? 'transparent' : C.raise, borderWidth: 2, borderColor: pick === k ? C.text : 'transparent', opacity: later ? 0.35 : 1 }}><Text style={{ fontSize: 15, fontWeight: '600', color: m ? moodInk(m) : C.text }}>{x.getDate()}</Text></View>
            </Pressable>
          ) : <View key={k} style={{ flex: 1 }} />;
        })}</View>
      ))}
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 8, marginBottom: 12 }}>{[1, 2, 3, 4, 5].map((m) => <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 11, height: 11, borderRadius: 4, backgroundColor: MOODS[m][1] }} /><Text style={{ color: C.dim, fontSize: 13 }}>{MOODS[m][0]}</Text></View>)}</View>
      {day ? (
        <Appear key={pick} style={[s.card, { backgroundColor: 'transparent', padding: 12, marginBottom: 14 }]}>
          <Text style={[s.itemT, { marginBottom: 4 }]}>{dayLabel(keyDay(pick))}</Text>{did ? <Text style={[s.dim, { marginBottom: 4 }]}>{did}</Text> : null}
          <MoodRow value={day.m} onPick={(m) => onSet(pick, { m })} />
          <TextInput accessibilityLabel="A line about the day" defaultValue={day.t || ''} onChangeText={(t) => { words.current = { k: pick, t }; }} onBlur={keep} placeholder="Something to remember? (optional)" placeholderTextColor={C.dim} maxLength={140} returnKeyType="done" keyboardAppearance={C.dark ? 'dark' : 'light'} style={[s.input, { fontSize: 16, marginTop: 10, marginBottom: 0 }]} />
        </Appear>
      ) : null}
      <Text style={[s.body, { marginBottom: 14 }]}>{monthWords(db, at)}{hard ? ' These last days were heavy. Talking to someone you trust can help.' : ''}</Text>
      <Btn label={'Your ' + d.getFullYear() + (yearRuns(d.getFullYear(), now) ? ' so far' : '')} kind="blue" onPress={() => out(() => onYear(d.getFullYear()))} />
    </>}</Sheet>
  );
}

// ---------- the year show ----------
const SCENES = [['#16204a', '#3d55a8'], ['#5b1f45', '#c2544f'], ['#0f3f4a', '#26808a'], ['#3a2266', '#7f55b8'], ['#6a2f12', '#c47a2c'], ['#1a2c5e', '#4a72c4'], ['#4a1c3a', '#a8476f'], ['#12324a', '#3a7fa0'], ['#2c2150', '#6b4f9e'], ['#16204a', '#b0563f']];
const many = (n) => groups(Math.round(n), '\u202f');
/** A number that counts up to where it belongs. */
function CountUp({ to, style }) {
  const [n, setN] = useState(still ? to : 0);
  useEffect(() => { if (still) return undefined; const t0 = Date.now(), t = setInterval(() => { const p = Math.min(1, (Date.now() - t0) / 1100); setN(Math.round(to * (1 - (1 - p) ** 3))); if (p >= 1) clearInterval(t); }, 33); return () => clearInterval(t); }, [to]);
  return <Text numberOfLines={1} adjustsFontSizeToFit style={style}>{many(n)}</Text>;
}
function scenesOf(r, db, now) {
  const so = yearRuns(r.y, now), hours = (m) => (m >= 90 ? Math.round(m / 60) : m), unit = (m, a) => (m >= 90 ? 'hours ' : m === 1 ? 'minute ' : 'minutes ') + a, n = (k, one, more) => many(k) + ' ' + (k === 1 ? one : more), on = (t) => new Date(t).getDate() + ' ' + MONTHS[new Date(t).getMonth()], list = (l) => l.map((x) => [x.t, x.n]);
  const kind = pandaKind(r), full = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
  return [
    { id: 'hi', act: 'wave', head: (db.set.name.trim() ? db.set.name.trim() + ', this' : 'This') + (so ? ' is your ' + r.y + ' so far' : ' was your ' + r.y), text: 'Tap to look back with me.' },
    r.did && { id: 'did', act: 'party', over: 'You got done', big: r.did, head: r.did === 1 ? 'thing' : 'things', text: [r.s ? n(r.r, 'reminder', 'reminders') + ' and ' + n(r.s, 'morning step', 'morning steps') + '.' : '', r.best && r.best.n > 2 ? 'Your fullest day was ' + on(r.best.t) + ', with ' + r.best.n + '.' : ''].filter(Boolean).join(' ') },
    r.doing.length && { id: 'top', act: 'hop', head: 'What you did most', list: list(r.doing) },
    r.e && { id: 'events', act: 'spin', over: 'You went to', big: r.e, head: r.e === 1 ? 'event' : 'events', text: r.h ? 'That is ' + many(hours(r.h)) + ' ' + unit(r.h, 'of your life.') : '', list: list(r.going) },
    r.f && { id: 'focus', act: 'munch', over: 'You focused for', big: hours(r.f), head: unit(r.f, '').trim(), text: r.longFocus ? 'The longest was ' + on(r.longFocus.t) + ', ' + n(r.longFocus.n, 'minute', 'minutes') + '.' : '' },
    (r.peak !== null || r.up) && { id: 'time', act: 'nod', over: r.peak !== null ? 'Your strongest hour was' : 'Your earliest morning was', word: minuteWord(r.peak !== null ? r.peak * 60 : r.up.n), text: r.up ? (r.peak !== null ? 'And your earliest morning was ' + minuteWord(r.up.n) + ', on ' : 'That was on ') + on(r.up.t) + '.' : 'That is when you ticked the most.' },
    r.rated > 2 && { id: 'mood', act: 'pet', head: 'How it felt', pixels: true, text: [r.month ? MONTHS[r.month.i] + ' was your best month.' : '', r.day ? 'You like ' + full[r.day.i] + ' most.' : '', n(r.moods.filter((m) => m > 3).length, 'good day', 'good days') + ' in all.'].filter(Boolean).join(' ') },
    r.streak > 2 && { id: 'streak', act: 'hop', over: 'You kept going for', big: r.streak, head: 'days in a row', text: 'Every one of them with something done.' },
    { id: 'kind', act: 'giggle', over: 'This year you were a', word: kind[0], small: true, text: kind[1] },
    { id: 'end', act: 'party', head: 'Your ' + r.y + (so ? ' so far' : ''), facts: [['Things done', r.did], ['Events', r.e], [r.f >= 90 ? 'Hours of focus' : 'Minutes of focus', hours(r.f)], ['Notes', r.notes], ['Good days', r.moods.filter((m) => m > 3).length], ['Longest streak', r.streak]].filter((x) => x[1]), share: true },
  ].filter(Boolean);
}
function YearShow({ db, y, now, pal, onClose }) {
  const inset = useSafeAreaInsets(), { width, height } = useWindowDimensions(), [data] = useState(() => yearOf(db, y, now)), scenes = useMemo(() => scenesOf(data, db, now), []), [i, setI] = useState(0), drift = useSway(5200, true);
  const x = scenes[i], go1 = (n) => { buzz(); if (i + n >= scenes.length) onClose(); else setI(Math.max(0, i + n)); }, white = { color: '#ffffff', textAlign: 'center' }, room = Math.min(width, 480) - 56, px = Math.floor((room - 30) / 31), most = x.list && x.list[0] ? x.list[0][1] : 1, hats = ['party', 'crown', 'party'], short = height < 700;
  const share = () => Share.share({ message: 'My ' + y + ' with the panda: ' + x.facts.map(([l, n]) => many(n) + ' ' + l.toLowerCase()).join(', ') + '. I was a ' + pandaKind(data)[0] + '.' }).catch(() => {});
  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <LinearGradient colors={SCENES[i % SCENES.length]} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={{ flex: 1, overflow: 'hidden' }}>
        {[[0.1, 0.12, 300, 24], [0.75, 0.3, 220, -30], [0.3, 0.8, 380, 18]].map(([l, t, size, by], n) => <Animated.View key={n} pointerEvents="none" style={{ position: 'absolute', left: width * l - size / 2, top: height * t - size / 2, width: size, height: size, borderRadius: size / 2, backgroundColor: '#ffffff0f', transform: [{ translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [-by, by] }) }, { translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [by, -by] }) }] }} />)}
        <Pressable accessibilityRole="button" accessibilityLabel="Next" onPress={(e) => go1(e.nativeEvent.pageX !== undefined && e.nativeEvent.pageX < width * 0.3 && e.nativeEvent.pageX > 0 ? -1 : 1)} style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, paddingTop: inset.top + 60, paddingBottom: inset.bottom + 30 }]}>
          <View key={x.id} style={{ width: '100%', maxWidth: 480, alignItems: 'center' }}>
            <Panda label="Panda" size={short || x.pixels || x.facts ? 78 : 116} mood={x.pixels ? (data.mood < 2.5 ? 'happy' : 'proud') : 'excited'} skin={pal.skin} wear={x.id === 'end' || x.id === 'did' ? hats[0] : pal.wear} act={{ name: x.act, key: x.id }} />
            <View style={{ height: short ? 18 : 30 }} />
            {x.over ? <Appear i={1}><Text style={[white, { fontSize: 22, fontWeight: '600' }]}>{x.over}</Text></Appear> : null}
            {x.big ? <Appear i={2} style={{ width: '100%' }}><CountUp to={x.big} style={[white, { fontSize: short ? 84 : 108, fontWeight: '800', letterSpacing: -2 }]} /></Appear> : null}
            {x.word ? <Appear i={2} style={{ width: '100%' }}><Text style={[white, { fontSize: x.small ? 46 : 88, fontWeight: '800', marginVertical: 8 }]}>{x.word}</Text></Appear> : null}
            {x.head ? <Appear i={x.big ? 3 : 1}><Text style={[white, { fontSize: x.big ? 28 : 34, fontWeight: '800', marginBottom: 8 }]}>{x.head}</Text></Appear> : null}
            {x.pixels ? <Appear i={2} style={{ marginVertical: 14 }}>{data.months.map((_, m) => <View key={m} style={{ flexDirection: 'row', marginBottom: 3 }}>{Array.from({ length: new Date(y, m + 1, 0).getDate() }, (__, d) => { const v = moodOn(db, new Date(y, m, d + 1)); return <View key={d} style={{ width: px, height: Math.min(px + 5, 16), marginRight: 1, borderRadius: 2.5, backgroundColor: v ? MOODS[v][1] : '#ffffff22' }} />; })}</View>)}</Appear> : null}
            {x.text ? <Appear i={4}><Text style={[white, { fontSize: 18, lineHeight: 26, opacity: 0.94 }]}>{x.text}</Text></Appear> : null}
            {x.list && x.list.length ? <View style={{ width: '100%', marginTop: 20, gap: 12 }}>{x.list.map(([t, n], k) => <Appear key={t} i={4 + k}><View style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: '#ffffff1f' }}><View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: Math.max(12, (n / most) * 100) + '%', backgroundColor: '#ffffff33' }} /><View style={{ flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 13, gap: 10 }}><Text numberOfLines={1} style={{ flex: 1, color: '#ffffff', fontSize: 18, fontWeight: '700' }}>{t}</Text><Text style={{ color: '#ffffff', fontSize: 18, fontWeight: '700' }}>{n}×</Text></View></View></Appear>)}</View> : null}
            {x.facts ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', width: '100%', marginTop: 12 }}>{x.facts.map(([l, n], k) => <Appear key={l} i={2 + k} style={{ width: '48.5%', marginBottom: 10, borderRadius: 18, backgroundColor: '#ffffff21', paddingVertical: 14, alignItems: 'center' }}><Text style={[white, { fontSize: 30, fontWeight: '800' }]}>{many(n)}</Text><Text style={[white, { fontSize: 14, opacity: 0.94 }]}>{l}</Text></Appear>)}</View> : null}
            {x.share ? <Press onPress={share} box={{ marginTop: 10 }} style={{ backgroundColor: '#ffffff', borderRadius: 26, paddingHorizontal: 30, height: 52, justifyContent: 'center' }}><Text style={{ color: '#16204a', fontSize: 17, fontWeight: '700' }}>Share</Text></Press> : null}
          </View>
        </Pressable>
        <View pointerEvents="box-none" style={{ position: 'absolute', top: inset.top + 10, left: 16, right: 16 }}>
          <View style={{ flexDirection: 'row', gap: 4 }}>{scenes.map((z, n) => <View key={z.id} style={{ flex: 1, height: 3.5, borderRadius: 2, backgroundColor: n <= i ? '#ffffff' : '#ffffff45' }} />)}</View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close the year" hitSlop={12} onPress={onClose} style={{ alignSelf: 'flex-end', marginTop: 12 }}><Ionicons name="close" size={28} color="#ffffff" /></Pressable>
        </View>
      </LinearGradient>
    </Modal>
  );
}

// ---------- a copy of everything, to keep outside the app ----------
const openDb = (d) => { const learn = { ...LEARN, ...d.learn }; return { ...EMPTY, ...d, set: { ...SET, ...d.set }, learn: { ...learn, since: learn.since || Date.now() } }; };
/** Writes the copy as a file and opens the iPhone's share sheet, where "Save to Files" keeps it in iCloud Drive. */
async function saveCopy(db) {
  const fs = files(), d = new Date(), text = JSON.stringify({ app: 'my-day', made: Date.now(), db });
  const f = new fs.FileSystemFile(fs.documentDirectory.replace(/\/*$/, '/') + 'My day ' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json');
  if (!f.exists) f.create({ intermediates: true, overwrite: true });
  await f.write(text);
  const r = await Share.share({ url: f.uri });
  return r.action !== 'dismissedAction';
}
/** The saved data inside a copy, or null if the file is something else. */
function readCopy(text) {
  try {
    const c = JSON.parse(text), d = c && c.app === 'my-day' && c.db, lists = ['items', 'notes', 'bills', 'alarms', 'routine', 'folders'], maps = ['set', 'learn', 'days', 'years', 'mail', 'calDone'];
    return d && Array.isArray(d.items) && lists.every((k) => d[k] === undefined || Array.isArray(d[k])) && maps.every((k) => d[k] === undefined || (d[k] && typeof d[k] === 'object')) ? openDb({ ...d, focus: null, snooze: EMPTY.snooze }) : null;
  } catch (e) { return null; }
}
async function pickCopy() {
  const r = await requireOptionalNativeModule('ExpoDocumentPicker').getDocumentAsync({ type: ['application/json'], copyToCacheDirectory: true, multiple: false, base64: false });
  if (r.canceled || !r.assets || !r.assets[0]) return undefined;
  return readCopy(await new (files().FileSystemFile)(r.assets[0].uri).text());
}
function CopyPart({ db, onRestore }) {
  const [msg, setMsg] = useState('');
  const save = () => saveCopy(db).then((ok) => setMsg(ok ? 'Saved. Keep it in Files or iCloud Drive.' : '')).catch(() => setMsg('The copy could not be made this time.'));
  const back = () => pickCopy().then((d) => {
    if (d === undefined) return;
    if (!d) { setMsg('That file is not a copy of My day.'); return; }
    Alert.alert('Use this copy?', 'It replaces everything that is in the app now.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Replace', style: 'destructive', onPress: () => onRestore(d) }]);
  }).catch(() => setMsg('That file could not be opened.'));
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.hint}>Your year is kept only on this iPhone. Save a copy now and then, so it can’t get lost. Photos and recordings in notes are not in the copy.</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}><Btn flex label="Save a copy" kind="blue" onPress={save} /><Btn flex label="Open a copy" onPress={back} /></View>
      {msg ? <Text accessibilityRole="alert" style={[s.hint, { marginTop: 8, marginBottom: 0 }]}>{msg}</Text> : null}
    </View>
  );
}

// ---------- one reminder or event in a list ----------
function ItemCard({ x, now, notes, rules, onNote, onToggle, onOpen, onAnswer }) {
  const tied = x.done ? [] : notesFor(notes, x);
  const late = x.type === 'reminder' && !x.done && x.at < now;
  const live = x.type === 'event' && !x.allDay && !x.done && x.at <= now && x.end > now;
  const over = x.type === 'event' && x.end <= now;
  const asks = x.type === 'reminder' && !x.done && x.at < now + 30 * MIN, plain1 = x.type !== 'routine' && !x.done && !over;
  const needs = plain1 ? needsOf(rules, x) : '', first1 = plain1 && rulesFor(rules, x, 'step')[0], lead = plain1 && !x.allDay && x.at > now && rulesFor(rules, x, 'early')[0];
  const hints = [needs && ['bag-handle', 'Bring: ' + needs], first1 && ['footsteps', 'First step: ' + first1.text], lead && ['walk', 'Get ready at ' + hm(x.at - lead.min * MIN)]].filter(Boolean);
  const sub = x.done ? 'Done' : late ? 'Missed, you can still finish it' : x.type === 'event'
    ? [x.allDay ? '' : live ? 'Now, until ' + hm(x.end) : 'Until ' + hm(x.end), x.place].filter(Boolean).join(' · ') : x.type === 'routine' ? 'Morning routine · ' + Math.round((x.end - x.at) / MIN) + ' min · +' + XP.routine + ' XP' : 'Reminder · +' + XP.reminder + ' XP';
  return (
    <View style={s.line}>
      <Text style={s.time}>{x.allDay ? 'All day' : hm(x.at)}</Text>
      <Press accessibilityLabel={'Edit ' + x.title} onPress={() => onOpen(x)} box={{ flex: 1 }} accessibilityHint={x.cal ? 'From your iPhone calendar' : undefined}
        style={[s.card, s.item, late && { borderColor: C.orange, borderWidth: 2 }, live && { borderColor: C.blue, borderWidth: 2 }, (x.done || over) && { opacity: 0.5 }]}>
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!x.done }} accessibilityLabel={(x.done ? 'Undo ' : 'Finish ') + x.title} hitSlop={10} onPress={() => onToggle(x)}
        >
          <Pop on={!!x.done} style={[s.check, { borderColor: x.done ? C.green : x.type === 'event' ? C.blue : x.type === 'routine' ? C.gold : C.red }, x.done && { backgroundColor: C.green }]}>
            {x.done ? <Ionicons name="checkmark" size={16} color={C.dark ? '#000000' : '#ffffff'} /> : null}
          </Pop>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[s.itemT, x.done && { textDecorationLine: 'line-through' }]}>{x.title}</Text>
          {x.cal ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: x.cal.color }} /><Text numberOfLines={1} style={[s.dim, { flex: 1 }]}>{x.cal.title}</Text></View> : null}
          {sub || x.repeat ? <Text style={[s.dim, live && { color: C.blue }]}>{x.repeat ? <Ionicons name="repeat" size={13} color={live ? C.blue : C.dim} /> : null}{x.repeat ? ' ' : ''}{sub}</Text> : null}
          {tied.slice(0, 2).map((n) => <Pressable key={n.id} accessibilityRole="button" accessibilityLabel={'Open note ' + noteName(n)} hitSlop={4} onPress={() => onNote(n)} style={s.tied}><Ionicons name="document-text" size={14} color={C.gold} /><Text numberOfLines={2} style={{ flex: 1, color: C.text, fontSize: 14 }}>{noteGist(n)}</Text></Pressable>)}
          {hints.map(([icon, text]) => <View key={icon} style={s.tied}><Ionicons name={icon} size={14} color={C.gold} /><Text style={{ flex: 1, color: C.text, fontSize: 14 }}>{text}</Text></View>)}
          {asks ? <View style={s.fixes}><Chip label="Not now" onPress={() => onAnswer(x, 'later')} /></View> : null}
        </View>
      </Press>
    </View>
  );
}
function DayList({ db, day, now, ...rest }) {
  const list = onDate(db.items, day).sort((a, b) => (b.allDay ? 1 : 0) - (a.allDay ? 1 : 0) || a.at - b.at);
  if (!list.length) return <Appear key={'empty' + day}><Text style={s.empty}>Nothing planned. Tap + or double-tap here to add something.</Text></Appear>;
  const line = sameDay(day, now) ? list.findIndex((x) => !x.allDay && x.at > now) : -1;
  return list.map((x, i) => (
    <Appear key={x.id + dayStart(day).getTime()} i={i}>
      {i === line ? <View style={s.now}><Text style={s.nowT}>{hm(now)}</Text><View style={s.nowDot} /><View style={s.nowLine} /></View> : null}
      <ItemCard x={x} now={now} {...rest} />
    </Appear>
  ));
}

// ---------- screens ----------
function moodOf(db, now) {
  const today = onDate(db.items, now), open = today.some((x) => !x.done && (x.type !== 'event' || x.end > now)), done = today.filter((x) => x.done).length, hr = new Date(now).getHours();
  return lateOnes(db.items, now).length ? 'worried' : done && !open ? 'excited' : hr >= 21 || hr < 6 ? 'sleepy' : done >= 3 ? 'proud' : 'happy';
}
function Home({ db, now, day, setDay, go, options, pal, onUp, onWake, onCalendar, onBills, onMail, change, ...rest }) {
  const hrs = new Date(now).getHours(), bed = db.routine.length && hrs >= 4 && hrs < 12 && !(db.up.at && sameDay(db.up.at, now)) && (db.alarms.length || db.up.at), alarm = nextAlarms(db, now)[0];
  const week = monday(day), today = onDate(db.items, now), span = expand(db.items, week, addDays(week, 7));
  const open = today.filter((x) => !x.done && (x.type !== 'event' || x.end > now));
  const missed = lateOnes(db.items, now);
  const older = missed.filter((x) => !sameDay(x.at, now)).sort((a, b) => a.at - b.at);
  const next = open.filter((x) => !x.allDay && x.at > now).sort((a, b) => a.at - b.at)[0];
  const tip = next && notesFor(rest.notes, next)[0];
  const done = today.filter((x) => x.done).length, hr = new Date(now).getHours();
  const mood = moodOf(db, now), due = sameDay(day, now) ? dueSoon(db.bills, now) : [];
  const hello = hr < 5 ? 'Still up?' : hr < 12 ? 'Morning!' : hr < 18 ? 'Hey!' : 'Evening!';
  const say = hello + ' ' + (open.length ? open.length + (open.length === 1 ? ' thing' : ' things') + ' today, one at a time.' : done ? 'Everything for today is done.' : 'Nothing planned today.');
  const slipped = (missed.length ? (missed.length === 1 ? ' One reminder' : ' ' + missed.length + ' reminders') + ' slipped past, you can still finish ' + (missed.length === 1 ? 'it.' : 'them.') : '');
  return (
    <>
      <Head title={db.set.name.trim() ? 'Hi ' + db.set.name.trim() : 'My day'}>
        <MailButton db={db} now={now} onPress={onMail} />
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
        <View style={s.buddy}><Panda mood={mood} {...pal} /><View style={[s.card, s.bubble]}><Text style={s.body}>{pal.text || <>{say}{next ? <> Up next: <Text style={s.hot}>{next.title}</Text> at {hm(next.at)}.{tip ? <> Your note: “{clip(noteGist(tip), 60)}”</> : null}</> : null}{slipped}</>}</Text></View></View>
      ) : <Text style={s.h2}>{dayLabel(day)}</Text>}
      {sameDay(day, now) && older.length ? <><Text style={s.h2}>From earlier days</Text>{older.map((x) => <ItemCard key={x.id} x={x} now={now} {...rest} />)}<Text style={s.h2}>Today</Text></> : null}
      {sameDay(day, now) && bed ? (
        <View style={[s.card, s.item, { marginBottom: 14 }]}><Ionicons name="sunny" size={24} color={C.gold} />
          <View style={{ flex: 1 }}><Text style={s.itemT}>Morning routine</Text><Text style={s.dim}>{db.routine.length} steps start when you get up</Text></View><Btn label="I’m up" kind="blue" onPress={onUp} /></View>
      ) : null}
      <DayList db={db} day={day} now={now} {...rest} />
      {due.length ? <><Text style={s.h2}>Payments</Text>{due.map((x) => <PayCard key={x.b.id + x.k} due={x} change={change} onOpen={onBills} />)}</> : null}
      {sameDay(day, now) && (minuteOf(now) >= db.set.wakeFrom || hrs < 4 || db.snooze.at > now) ? (
        <Press accessibilityLabel="Wake-up alarm" onPress={onWake} style={[s.card, s.item, { marginTop: 6 }]}><Ionicons name="alarm-outline" size={22} color={C.gold} />
          <Text style={[s.body, { flex: 1 }]}>{alarm ? (db.snooze.at === alarm ? 'Rings again at ' : 'Alarm ' + dayLabel(alarm).toLowerCase() + ' at ') + hm(alarm) : 'Set a wake-up alarm'}</Text><Ionicons name="chevron-forward" size={18} color={C.dim} /></Press>
      ) : null}
    </>
  );
}
const canShowPhone = () => !!phoneCalendar();
function Calendar({ db, now, day, setDay, onUp, onWake, onCalendar, onBills, onMonth, change, ...rest }) {
  const d = new Date(day), first = new Date(d.getFullYear(), d.getMonth(), 1), from = monday(first);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0), weeks = Math.round((monday(last) - from) / (7 * 24 * 60 * MIN)) + 1;
  const offer = !db.set.cal && canShowPhone();
  const span = useMemo(() => expand(db.items, from, addDays(from, weeks * 7)), [db.items, from.getTime(), weeks]);
  const pays = useMemo(() => db.bills.flatMap((b) => billDates(b, from, addDays(from, weeks * 7).getTime()).filter((t) => !(b.paid && b.paid[dayKey(t)]) && !(b.sub && t < dayStart(now))).map((t) => ({ b, at: t, k: dayKey(t), days: daysTo(t, now) }))), [db.bills, from.getTime(), weeks, dayStart(now).getTime()]), due = pays.filter((p) => sameDay(p.at, day));
  const move = (n) => { const max = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate(); setDay(new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), max)).getTime()); };
  return (
    <>
      <Head title={MONTHS[d.getMonth()] + (d.getFullYear() === new Date(now).getFullYear() ? '' : ' ' + d.getFullYear())}>
        <IconBtn name="happy-outline" label="How my days were" onPress={onMonth} />
        <IconBtn name="chevron-back" label="Previous month" onPress={() => move(-1)} />
        <IconBtn name="chevron-forward" label="Next month" onPress={() => move(1)} />
      </Head>
      <View style={[s.card, { padding: 10, marginBottom: 14 }]}>
        <View style={{ flexDirection: 'row' }}>{[1, 2, 3, 4, 5, 6, 0].map((i) => <Text key={i} style={s.mw}>{DAY_NAMES[i]}</Text>)}</View>
        {Array.from({ length: weeks }, (_, w) => (
          <View key={w} style={{ flexDirection: 'row' }}>{[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const x = addDays(from, w * 7 + i), on = sameDay(x, day), list = span.filter((y) => onDay(y, x)).slice(0, 3), pay = pays.some((p) => sameDay(p.at, x));
            return (
              <Pressable key={i} accessibilityRole="button" accessibilityLabel={x.getDate() + ' ' + MONTHS[x.getMonth()]} accessibilityState={{ selected: on }}
                onPress={() => { buzz(); setDay(x.getTime()); }} style={[s.md, x.getMonth() !== d.getMonth() && { opacity: 0.35 }]}>
                <View style={[s.mdN, on && { backgroundColor: C.blue }]}><Text style={[s.mdT, on && { color: C.onBlue }, !on && sameDay(x, now) && { color: C.blue, fontWeight: '700' }]}>{x.getDate()}</Text></View>
                <View style={s.dots}>{list.map((y) => <View key={y.id} style={[s.dot, { marginTop: 0, backgroundColor: y.cal ? y.cal.color : y.type === 'event' ? C.blue : C.orange }]} />)}{pay ? <View style={[s.dot, { marginTop: 0, borderRadius: 1, backgroundColor: C.gold }]} /> : null}</View>
              </Pressable>
            );
          })}</View>
        ))}
      </View>
      {offer ? (
        <Press accessibilityLabel="Show my iPhone calendar" onPress={onCalendar} style={[s.card, s.item, { marginBottom: 14 }]}><Ionicons name="calendar-outline" size={22} color={C.gold} />
          <View style={{ flex: 1 }}><Text style={s.itemT}>Show my iPhone calendar</Text><Text style={s.dim}>See its events here too, Google ones included</Text></View><Ionicons name="chevron-forward" size={18} color={C.dim} /></Press>
      ) : null}
      <Text style={s.h2}>{dayLabel(day)}</Text>
      {due.map((x) => <PayCard key={x.b.id + x.k} due={x} change={change} onOpen={onBills} />)}
      {due.length && !onDate(db.items, day).length ? null : <DayList db={db} day={day} now={now} {...rest} />}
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
    const list = late.concat(onDate(db.items, now).filter((x) => !x.done && !late.some((y) => y.id === x.id) && (x.type !== 'event' || x.end > now))).sort((a, b) => a.at - b.at);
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
            <Text style={[s.dim, i === 0 && { color: C.onBlue }]}>{x.type === 'event' ? 'Event' : x.type === 'routine' ? 'Morning routine' : x.at < now ? 'Missed' : 'Reminder'} · {x.allDay ? 'all day' : hm(x.at)}</Text>
          </Press></Appear>
        ))}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
          <TextInput style={[s.input, s.air, { flex: 1, fontSize: 16, marginBottom: 0 }]} value={own} onChangeText={setOwn} placeholder="Something else" placeholderTextColor={C.dim} returnKeyType="go" onSubmitEditing={go} maxLength={120} />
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
          <Circle cx="80" cy="80" r={R} stroke={C.moonDim || C.raise} strokeWidth="11" fill={C.moon || 'none'} />
          <Circle cx="80" cy="80" r={R} stroke={over ? C.red : C.ring || C.orange} strokeWidth="11" fill="none" strokeDasharray={[len, len]} strokeDashoffset={len * (1 - frac)} />
        </Svg>
        <View style={s.ringIn}><Text style={[s.clock, C.moon && { color: C.onMoon }]}>{left === null ? clock(el) : over ? '+' + clock(-left) : clock(left)}</Text><Text style={[s.dim, C.moon && { color: '#444a5c' }]}>{f.pausedAt ? 'Paused' : left === null ? 'focused' : over ? 'over time' : 'left'}</Text></View>
      </View>
      <View style={[s.wrap, { justifyContent: 'center' }]}>{[10, 25, 45, 0].map((m) => <Chip air key={m} label={m ? m + ' min' : 'No limit'} color={C.orange} on={f.pick === m} onPress={() => change({ pick: m, limit: m ? el + m * MIN : 0 })} />)}</View>
      <View style={s.acts}>
        <Btn air flex label={f.pausedAt ? 'Resume' : 'Pause'} onPress={() => change(f.pausedAt ? { pausedMs: f.pausedMs + Date.now() - f.pausedAt, pausedAt: 0 } : { pausedAt: Date.now() })} />
        <Btn flex label="Finish" kind="blue" onPress={() => end(true)} />
        <Btn air flex label="Switch" onPress={() => end(false)} />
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
    </>
  );
}

// ---------- the app ----------
const SET = { name: '', theme: 'panda', alive: true, skin: 'classic', hat: 'auto', all: false, photoOk: false, textOk: false, device: '', cal: false, calOff: [], lead: 10, haptics: true, brief: false, briefAt: 450, wrap: false, wrapAt: 1260, mood: true, moodAt: 1230, wakeFrom: 1200 };
const EMPTY = { items: [], notes: [], xp: 0, focus: null, log: { day: '', min: 0 }, set: SET, alarms: [], up: { at: 0 }, snooze: { at: 0, set: 0 }, nap: 9, calDone: {}, learn: LEARN, bills: [], mail: { seen: [], log: [] }, days: {}, years: {}, tally: 0, folders: [['school', 'School'], ['home', 'Home'], ['ideas', 'Ideas']].map(([id, name]) => ({ id, name })),
  routine: [['Drink a glass of water', 2], ['Wash up and brush teeth', 10], ['Get dressed', 10], ['Have breakfast', 15]].map(([title, min], i) => ({ id: 'r' + i, title, min })) };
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
  const [act, setAct] = useState(null);
  const [folder, setFolder] = useState('');
  const seen = useRef(null);
  const saving = useRef(Promise.resolve()), lastTap = useRef({ t: 0 });
  const [rating, setRating] = useState(null); // the evening question, while it is on the screen
  const [held, setHeld] = useState(null); // the note being held, and where
  const [phoneCal, setPhoneCal] = useState({ events: [], calendars: [], problem: '', denied: false });
  const [calLook, setCalLook] = useState(0); // counts up when the calendar should be read again
  const reading = useRef(0);
  const focusOn = !!(db && db.focus);
  const { width, height } = useWindowDimensions(), phone = useColorScheme();
  const pager = useRef(null), x = useRef(new Animated.Value(0)).current, target = useRef(null), turn = useRef(new Animated.Value(0)).current;
  const look = db ? db.set.theme : 'panda';
  const night = phone !== 'light', theme = look === 'panda' ? (night ? 'night' : 'morning') : look;
  const colors = THEMES[theme] || ((look === 'dark') ? DARK : LIGHT);
  C = colors;
  s = useMemo(() => makeStyles(colors), [colors]);
  vibrate = !db || db.set.haptics;

  function load() {
    setBroken(false);
    AsyncStorage.getItem(KEY).then((t) => { const d = t ? JSON.parse(t) : {}; setDb(openDb(d)); }).catch(() => setBroken(true));
  }
  useEffect(load, []);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((on) => { still = on; }).catch(() => {});
    const a = AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => { still = on; });
    return () => a.remove();
  }, []);
  // A button pressed on a notification, also when that press is what started the app
  const calOn = !!(db && db.set.cal), month = new Date(new Date(day).getFullYear(), new Date(day).getMonth(), 1).getTime();
  useEffect(() => {
    if (!calOn) { reading.current += 1; setPhoneCal((p) => ({ ...p, events: [], calendars: [] })); return; }
    const turn1 = ++reading.current, t = Date.now(), cal = phoneCalendar();
    if (!cal) return;
    (async () => {
      const ok = allowedBy(await cal.getCalendarPermissionsAsync());
      const got = ok ? await readCalendar([[addDays(month, -7), addDays(month, 45)], [addDays(t, -35), addDays(t, 35)]]) : { events: [], calendars: [] };
      if (turn1 === reading.current) setPhoneCal({ ...got, denied: !ok, problem: ok ? '' : 'My day may not read your calendar. Allow Calendars for Expo Go in the iPhone’s Settings.' });
    })().catch(() => { if (turn1 === reading.current) setPhoneCal((p) => ({ ...p, denied: false, problem: 'Your iPhone calendar could not be read this time.' })); });
  }, [calOn, month, calLook]);
  // everything on screen comes from `all`; only `db` is saved
  const all = useMemo(() => (db ? { ...db, items: [...db.items, ...phoneItems(db, phoneCal.events)] } : null), [db, phoneCal.events]);
  const latestAll = useRef([]);
  latestAll.current = all ? all.items : [];
  const calRead = !calOn || phoneCal.calendars.length > 0 || !!phoneCal.problem, today0 = dayStart(now).getTime();
  // once a day is over its events are counted, for the year
  useEffect(() => { if (all && calRead && all.tally < today0) setDb((d) => tally(d, all.items, Date.now())); }, [all, calRead, today0]);
  const ready = !!db, answered = useRef(''), acts = useRef({});
  useEffect(() => {
    if (!NATIVE || !ready) return undefined;
    const answer = (r) => {
      if (!r) return;
      const req = r.notification.request, data = req.content.data || {}, id = data.item, stamp = r.actionIdentifier + req.identifier + r.notification.date;
      if ((!id && !data.wake) || answered.current === stamp) return;
      answered.current = stamp;
      Notifications.clearLastNotificationResponseAsync().catch(() => {});
      if (data.wake) { if (r.actionIdentifier === 'up') acts.current.up(); else if (r.actionIdentifier === 'nap') acts.current.nap(); else setNow(Date.now()); return; }
      if (id.startsWith('mood:')) { const m = /^mood[1-5]$/.test(r.actionIdentifier) ? Number(r.actionIdentifier.slice(4)) : 0; if (m) setDb((d) => setMood(d, id.slice(5), { m })); setNow(Date.now()); return; }
      setDb((d) => {
        if (isDone(d.items, id)) return d;
        if (r.actionIdentifier === 'later') return notNow(d, id, Date.now(), latestAll.current).db;
        const x = findItem(d.items, id), learn = r.actionIdentifier === 'done' || r.actionIdentifier === 'early' ? learnTap(d, x, r.actionIdentifier, Date.now()) : d.learn;
        if (r.actionIdentifier === 'done' || r.actionIdentifier === 'early') return { ...countTick(d, x), learn, xp: d.xp + XP[(d.items.find((x) => x.id === id.split('@')[0]) || { type: 'reminder' }).type], items: setDone(d.items, id, true) };
        return r.actionIdentifier === 'snooze' ? { ...d, items: moveTo(d.items, id, Date.now() + 15 * MIN) } : d;
      });
      setNow(Date.now());
    };
    const sub = Notifications.addNotificationResponseReceivedListener(answer);
    Notifications.getLastNotificationResponseAsync().then(answer).catch(() => {});
    return () => sub.remove();
  }, [ready]);
  useEffect(() => { if (!ready) return undefined; const t = setTimeout(() => sweepFiles(db.notes), 8000); return () => clearTimeout(t); }, [ready]);
  const todayIs = dayStart(now).getTime(), wasToday = useRef(todayIs);
  useEffect(() => { const was = wasToday.current; wasToday.current = todayIs; if (was !== todayIs) setDay((d) => (d === was ? todayIs : d)); }, [todayIs]);
  useEffect(() => { springTo(turn, menu ? 1 : 0).start(); }, [menu]);
  // turning the iPad changes the page width: stay on the same tab
  useEffect(() => { if (pager.current) { target.current = tab; pager.current.scrollTo({ x: place(tab) * width, animated: false }); } }, [width]);
  useEffect(() => {
    if (!db) return undefined;
    const text = JSON.stringify(db);
    saving.current = saving.current.then(() => AsyncStorage.setItem(KEY, text)).catch(() => setToast({ text: 'Could not save on this phone' }));
  }, [db]);
  useEffect(() => {
    if (!all) return undefined;
    const t = setTimeout(() => syncAlarms(all), 400);
    return () => clearTimeout(t);
  }, [all]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), focusOn && tab === 'focus' ? 1000 : 10000);
    const a = AppState.addEventListener('change', (st) => { if (st === 'active') { setNow(Date.now()); setDb((d) => (d ? { ...d } : d)); setCalLook((n) => n + 1); } });
    return () => { clearInterval(t); a.remove(); };
  }, [focusOn, tab]);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);
  // a new level: say what it unlocked
  const level = db ? levelOf(db.xp) : 0;
  useEffect(() => {
    if (!level) return;
    if (seen.current && level > seen.current) {
      const got = Object.values(SKINS).concat(Object.values(HATS)).filter((x) => x[1] > seen.current && x[1] <= level).map((x) => x[0].toLowerCase());
      if (got.length && !db.set.all) setDb((d) => logged(d, 'Level ' + level + ' unlocked ' + got.join(' and ') + '. Tap the panda to try.', { icon: 'gift-outline', fresh: true }));
      setAct({ name: 'party', key: Date.now(), text: 'Level ' + level + '!' + (got.length && !db.set.all ? ' New: ' + got.join(' and ') + '. Tap me to try.' : '') });
    }
    seen.current = level;
  }, [level]);
  useEffect(() => {
    if (!act || !act.text) return undefined;
    const t = setTimeout(() => setAct((a) => (a ? { ...a, text: '' } : a)), 4200);
    return () => clearTimeout(t);
  }, [act && act.key]);

  // it waits until nothing else is open
  const asked = db ? dayToAsk(db, now) : null, calm = !!asked && !rating && !sheet && !menu && !held && !focusOn && !ringing(db, now);
  useEffect(() => { if (!calm) return; const { days } = db; Keyboard.dismiss(); setRating({ ...asked, undo: () => setDb((d) => ({ ...d, days: { ...d.days, [asked.k]: days[asked.k] || {} } })) }); }, [calm]);
  if (broken) return <View style={s.center}><Text style={s.body}>Your saved data could not be opened. Nothing was changed.</Text><Btn label="Try again" kind="blue" onPress={load} /></View>;
  if (!db) return <View style={s.center}><ActivityIndicator color={C.blue} /></View>;

  const putDb = (fn) => setDb((d) => ({ ...d, ...fn(d) }));
  function iAmUp() {
    const t = Date.now(), before = { items: db.items, up: db.up, snooze: db.snooze, alarms: db.alarms, days: db.days }, after = getUp(db, t);
    const cancelled = db.alarms.flatMap((a) => ringsOf(a, t + 1, t + HOUR)).sort((a, b) => a - b)[0], steps = after.items.filter((x) => x.type === 'routine' && sameDay(x.at, t) && !x.done);
    if (NATIVE) Notifications.dismissAllNotificationsAsync().catch(() => {});
    cheer(); setNow(t); setMenu(false); setSheet(null);
    setDb((d) => { const n = getUp(d, t), k = dayKey(t); return n.up.test || (d.days[k] && d.days[k].u) ? n : setMood(n, k, { u: minuteOf(t) }); });
    setDay(dayStart(t).getTime()); if (tab !== 'home') go('home');
    react('wave', 'Good morning!' + (steps.length ? ' First: ' + steps[0].title.toLowerCase() + '.' : ''));
    setToast({ text: 'Up at ' + hm(t) + (cancelled && !after.up.test ? '. Your ' + hm(cancelled) + ' alarm is off' : ''), undo: () => setDb((d) => ({ ...d, ...before })) });
  }
  function nap() {
    const t = Date.now();
    buzz(); setNow(t);
    if (NATIVE) Notifications.dismissAllNotificationsAsync().catch(() => {});
    setDb((d) => ({ ...d, snooze: { at: t + d.nap * MIN, set: t, test: d.snooze.test } }));
    setToast({ text: 'Snoozed until ' + hm(t + db.nap * MIN) });
  }
  const rings = () => ringing(db, Date.now());
  acts.current = { up: () => (rings() ? iAmUp() : setNow(Date.now())), nap: () => (rings() ? nap() : setNow(Date.now())) };
  const alarmNow = ringing(db, now);
  const go = (t) => {
    buzz(); setNow(Date.now()); setMenu(false);
    if (t === tab) return;
    target.current = t;
    setTab(t);
    pager.current.scrollTo({ x: place(t) * width, animated: !still });
  };
  const onSlide = (e) => {
    if (Math.abs(e.nativeEvent.layoutMeasurement.width - width) > 1) return; // the screen is just being turned or resized
    const i = Math.max(0, Math.min(TABS.length - 1, Math.round(e.nativeEvent.contentOffset.x / width))), k = TABS[i][0];
    if (target.current) { if (target.current === k) target.current = null; return; }
    if (k !== tab) { buzz(); Keyboard.dismiss(); setMenu(false); setNow(Date.now()); setTab(k); }
  };
  /** Makes the panda do something, and say something if there is `text`. */
  const react = (name, text = '') => setAct({ name, text, key: Date.now() });
  async function showCalendar() {
    const cal = phoneCalendar();
    buzz();
    if (!cal) return;
    const ok = allowedBy(await cal.requestCalendarPermissionsAsync().catch(() => null));
    if (ok) { setPhoneCal((p) => ({ ...p, problem: '', denied: false })); setCalLook((n) => n + 1); setOption({ cal: true }); if (!sheet) react('nod', 'Now I can see your calendar.'); }
    else { setPhoneCal((p) => ({ ...p, denied: true, problem: 'My day may not read your calendar. Allow Calendars for Expo Go in the iPhone’s Settings.' })); if (!sheet) setSheet({ options: true }); }
  }
  const wardrobe = () => { buzz(); setMenu(false); setSheet({ wardrobe: true }); };
  const options = () => { buzz(); setSheet({ options: true }); };
  const setOption = (p) => setDb((d) => ({ ...d, set: { ...d.set, ...p } }));
  const put = (list, x) => (list.some((y) => y.id === x.id) ? list.map((y) => (y.id === x.id ? x : y)) : [...list, x]);
  function add(type) {
    setMenu(false);
    if (type === 'note') return setSheet({ note: { folder: tab === 'notes' ? folder : '' } });
    if (type === 'say') return setSheet({ say: true });
    if (type === 'wake') return setSheet({ wake: true });
    if (type === 'bill') return setSheet({ bills: {} });
    if (type === 'photo') return setSheet({ photo: true });
    const hour = quickTimes()[0][1], h = new Date(hour);
    const other = !sameDay(day, Date.now()) && day > Date.now() && tab !== 'focus';
    return setSheet({ item: { type, at: other ? new Date(day).setHours(h.getHours(), h.getMinutes()) : hour } });
  }
  /** Two quick taps on an empty place add what belongs to that page. */
  function emptyTap(k, e) {
    const { pageX: px, pageY: py, target } = e.nativeEvent, t = Date.now(), was = lastTap.current;
    if (!NATIVE && target && /^(INPUT|TEXTAREA)$/.test(target.tagName)) return;
    Keyboard.dismiss();
    const twice = was.k === k && t - was.t < 350 && Math.hypot(px - was.x, py - was.y) < 45, kind = { home: 'reminder', calendar: 'event', notes: 'note' }[k];
    lastTap.current = twice ? { t: 0 } : { k, t, x: px, y: py };
    if (twice && kind && k === tab && !sheet) { buzz(); add(kind); }
  }
  async function saveItem(x, all) {
    const item = x.id ? x : { ...x, id: newId() };
    setDb((d) => ({ ...d, items: x.key ? saveRepeat(d.items, sheet.item, x, all) : put(d.items, item) }));
    setDay(dayStart(item.at).getTime());
    if (tab !== 'calendar') go('home');
    react('nod', 'Got it. I will remember.');
    if (item.allDay) return;
    const ok = await askToNotify().catch(() => false);
    if (ok) setDb((d) => ({ ...d }));
    else setToast({ text: 'Saved, but notifications are off, so it will not ring. Turn them on in Settings.' });
  }
  function addMany(list) {
    const ids = list.map((x) => x[1].id), of = (k) => list.filter((x) => x[0] === k).map((x) => x[1]), items = of('items');
    setDb((d) => ({ ...d, items: [...d.items, ...items], notes: [...d.notes, ...of('notes')] }));
    if (items.length) { setDay(dayStart(Math.min(...items.map((x) => x.at))).getTime()); if (tab !== 'calendar') go('home'); } else go('notes');
    react('party', 'Got it all. I will remember.');
    setToast({ text: 'Added ' + list.length, undo: () => { smooth(); setDb((d) => ({ ...d, items: d.items.filter((x) => !ids.includes(x.id)), notes: d.notes.filter((x) => !ids.includes(x.id)) })); } });
    if (items.some((x) => !x.allDay)) askToNotify().then((ok) => { if (ok) setDb((d) => ({ ...d })); }).catch(() => {});
  }
  function finish(id, done, pts, how = 'done') {
    if (done && NATIVE) Notifications.dismissNotificationAsync(id).catch(() => {});
    if (isPhone(id)) {
      setDb((d) => {
        if (!!d.calDone[id] === done) return d;
        const old = Date.now() - 60 * 24 * 60 * MIN, calDone = Object.fromEntries(Object.entries(d.calDone).filter(([k, t]) => k !== id && t > old));
        if (done) calDone[id] = Date.now();
        return { ...d, xp: Math.max(0, d.xp + (done ? pts : -pts)), calDone };
      });
      return;
    }
    setDb((d) => {
      const x = findItem(d.items, id), had = x && d.learn.early[id.split('@')[0]];
      if (!x || isDone(d.items, id) === done) return d;
      const learn = done ? learnTap(d, x, how, Date.now()) : had ? { ...d.learn, early: { ...d.learn.early, [id.split('@')[0]]: { ...had, n: had.n - 1 } } } : d.learn;
      return { ...countTick(d, x, done ? 1 : -1), learn, xp: Math.max(0, d.xp + (done ? pts : -pts)), items: setDone(d.items, id, done) };
    });
  }
  const putBack = (id) => { const old = db.items.find((y) => y.id === id.split('@')[0]); return () => { smooth(); setDb((d) => ({ ...d, items: put(d.items, old) })); }; };
  /** Puts back what a tap changed, what the panda learned from it included. */
  const undoTo = () => { const { items, learn, bills, mail, xp, calDone, days, years } = db; return () => { buzz(); smooth(); setDb((d) => ({ ...d, items, learn, bills, mail, xp, calDone, days, years })); }; };
  function change(fn, words) {
    const undo = undoTo();
    setNow(Date.now());
    setDb(fn);
    if (words) setToast({ text: words, undo });
    return undo;
  }
  function answerTo(x, how) {
    if (how !== 'later') { toggle(x, how); return; }
    const t = Date.now(), undo = undoTo(), put1 = notNow(db, x.id, t, all.items);
    smooth();
    if (NATIVE) Notifications.dismissNotificationAsync(x.id).catch(() => {});
    setNow(t);
    setDb((d) => notNow(d, x.id, t, all.items).db);
    react('nod');
    setToast({ text: put1.at ? 'I will ask again ' + (sameDay(put1.at, t) ? '' : dayLabel(put1.at).toLowerCase() + ' ') + 'at ' + hm(put1.at) + (put1.why ? ', ' + clip(put1.why, 44) : '') : 'Left for today. I will ask again next time', undo });
  }
  function toggle(x, how) {
    const done = !x.done, pts = XP[x.type], undo = undoTo(), t = Date.now(); // ticked well before its time: done without the reminder
    const way = how || (x.type === 'reminder' && x.at - t > 5 * MIN ? 'early' : 'done');
    if (done) { cheer(); setFly({ key: Date.now(), text: '+' + pts + ' XP' }); } else buzz();
    const left = onDate(all.items, Date.now()).filter((y) => !y.done && y.id !== x.id).length;
    react(!done ? 'look' : left ? ['hop', 'roll', 'spin', 'stretch'][left % 4] : 'party', !done ? '' : left ? 'Yes! ' + left + ' to go.' : 'All done for today! I am so proud.');
    smooth();
    setNow(Date.now());
    finish(x.id, done, pts, way);
    setToast(done ? { text: 'Done, +' + pts + ' XP', undo } : null);
  }
  function remove(kind, x) {
    setDb((d) => ({ ...d, [kind]: d[kind].filter((y) => y.id !== x.id) }));
    const old = db[kind].find((y) => y.id === x.id) || x;
    react('look');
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
    react('wave', HATS[db.set.hat] ? 'Let us go!' : 'Headphones on. Let us go!');
    setNow(t);
    setDb((d) => ({ ...d, focus: { ...f, startedAt: t, pausedAt: 0, pausedMs: 0, pick: 25, limit: 25 * MIN, steps: [] } }));
    askToNotify().then((ok) => { if (ok) setDb((d) => ({ ...d })); }).catch(() => {});
  }
  function saveNote(n) {
    const note = { ...n, id: newId(), at: Date.now() };
    setDb((d) => ({ ...d, notes: put(d.notes, note) }));
    setFolder(''); go('notes');
    react('nod', 'Noted!');
  }
  const keepNote = (n) => setDb((d) => ({ ...d, notes: put(d.notes, n) }));
  const openNote = (n) => { buzz(); setSheet({ note: n }); };
  function pinNote(n) { cheer(); smooth(); setDb((d) => ({ ...d, notes: d.notes.map((x) => (x.id === n.id ? { ...x, pin: !x.pin } : x)) })); setToast({ text: n.pin ? 'Unpinned' : 'Pinned to the top' }); }
  /** Plans made inside a note: saved without leaving it. */
  function addPlans(items) {
    setDb((d) => ({ ...d, items: [...d.items, ...items] }));
    askToNotify().then((ok) => { if (ok) setDb((d) => ({ ...d })); else setToast({ text: 'Saved, but notifications are off, so it will not ring. Turn them on in Settings.' }); }).catch(() => {});
  }
  const dropPlans = (ids) => setDb((d) => ({ ...d, items: d.items.filter((x) => !ids.includes(x.id)) }));
  function setFolders(folders) {
    const ids = folders.map((f) => f.id);
    smooth();
    if (folder && !ids.includes(folder)) setFolder('');
    setDb((d) => ({ ...d, folders, notes: d.notes.map((n) => (n.folder && !ids.includes(n.folder) ? { ...n, folder: '' } : n)) }));
  }
  function changeFocus(p) { if (p.steps) smooth(); setNow(Date.now()); setDb((d) => (d.focus ? { ...d, focus: { ...d.focus, ...p } } : d)); }
  function endFocus(done) {
    const f = db.focus;
    if (!f) return;
    const t = Date.now(), min = Math.round(elapsed(f, t) / MIN), fromPhone = done && f.item && isPhone(f.item) && !db.calDone[f.item], item = done && f.item && !isPhone(f.item) && !isDone(db.items, f.item) && db.items.find((x) => x.id === f.item.split('@')[0]);
    const pts = (min >= 1 ? Math.min(20, 5 + Math.floor(min / 5)) : 0) + (item ? XP[item.type] : fromPhone ? XP.event : 0);
    const today = new Date(t).toDateString();
    if (done) { cheer(); if (pts) setFly({ key: t, text: '+' + pts + ' XP' }); } else buzz();
    react(done ? 'party' : 'nod');
    smooth();
    setNow(t);
    setDb((d) => ({
      ...addTo(item ? countTick(d, findItem(d.items, f.item), 1, t) : d, t, { f: min }), focus: null, xp: d.xp + pts, log: { day: today, min: (d.log.day === today ? d.log.min : 0) + min },
      items: item ? setDone(d.items, f.item, true) : d.items, calDone: fromPhone ? { ...d.calDone, [f.item]: t } : d.calDone,
    }));
    setToast({ text: done ? 'Nice work' + (pts ? ', +' + pts + ' XP' : '') : 'Stopped. Pick what is next.' });
  }

  const rated = (text) => { const { undo } = rating; setRating(null); setToast({ text, undo }); };
  const addFix = (q, words) => { cheer(); react('nod'); change((d) => addRule(d, q), words); };
  const tabW = (width - 36) / TABS.length;
  const pal = { mood: moodOf(all, now), skin: db.set.skin, wear: wears(now, focusOn, db.set.hat), onPress: wardrobe, onLongPress: () => { cheer(); react('pet'); } };
  const away = tab !== 'home', bar = Math.max(inset.bottom, 10);
  const list = { notes: db.notes, onNote: openNote, rules: db.learn.rules, change, onBills: () => { buzz(); setSheet({ bills: true }); }, onMonth: () => { buzz(); setSheet({ month: day }); }, onMail: () => { buzz(); setSheet({ mail: true }); }, onToggle: (x) => toggle(x), onAnswer: answerTo, onCalendar: showCalendar, onOpen: (x) => setSheet(x.cal ? { event: x } : x.type === 'routine' ? { wake: true } : { item: x }), onUp: iAmUp, onWake: () => { buzz(); setSheet({ wake: true }); } };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle={C.dark ? 'light-content' : 'dark-content'} />
      <LinearGradient colors={C.glow} locations={[0, 0.4, 0.6, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Backdrop look={theme} on={db.set.alive} calm={focusOn && tab === 'focus'} />
      <Animated.ScrollView ref={pager} testID="pager" horizontal pagingEnabled bounces={false} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" scrollEventThrottle={16} style={{ flex: 1 }}
        onScrollBeginDrag={() => { target.current = null; }} onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: NATIVE, listener: onSlide })}>
        {TABS.map(([k]) => (
          <View key={k} style={NATIVE ? { width } : { width, height }} accessibilityElementsHidden={tab !== k} aria-hidden={tab !== k}>
            <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets directionalLockEnabled showsVerticalScrollIndicator={false}
              contentContainerStyle={{ flexGrow: 1 }}>
              <Pressable accessible={false} focusable={false} onPress={(e) => emptyTap(k, e)} style={{ flexGrow: 1, paddingTop: inset.top + 10, paddingHorizontal: 18, paddingBottom: inset.bottom + 170, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
              {k === 'home' ? <Home db={all} now={now} day={day} setDay={setDay} go={go} options={options} pal={{ ...pal, act: tab === 'home' ? act : null, text: tab === 'home' && act ? act.text : '', awake: tab === 'home' }} {...list} /> : null}
              {k === 'calendar' ? <Calendar db={all} now={now} day={day} setDay={setDay} {...list} /> : null}
              {k === 'focus' ? <Focus db={all} now={now} start={startFocus} change={changeFocus} end={endFocus} /> : null}
              {k === 'notes' ? <Notes db={db} folder={folder} setFolder={setFolder} open={openNote} onHold={(n, e) => { cheer(); Keyboard.dismiss(); setHeld({ n, x: e.pageX || 0, y: e.pageY || 0 }); }} onMess={() => openNote({ mess: true, folder })} onFolders={() => { buzz(); setSheet({ folders: true }); }} /> : null}
              </Pressable>
            </ScrollView>
          </View>
        ))}
      </Animated.ScrollView>
      {menu ? <Pressable accessibilityLabel="Close menu" style={[StyleSheet.absoluteFill, { backgroundColor: '#000000a0' }]} onPress={() => setMenu(false)} /> : null}
      {menu ? (
        <View style={[s.menu, { bottom: inset.bottom + 160 }]}>{[['photo', 'Show the panda', 'camera-outline'], ['say', 'Say it', 'mic-outline'], ['event', 'Event', 'calendar-outline'], ['reminder', 'Reminder', 'alarm-outline'], ['note', 'Note', 'document-text-outline'], ['bill', 'Bill or subscription', 'card-outline'], ['wake', 'Wake-up alarm', 'sunny-outline']].map(([k, l, i], n) => (
          <Appear key={k} i={6 - n}><Press onPress={() => add(k)} style={s.menuB}><Ionicons name={i} size={20} color={C.blue} /><Text style={s.itemT}>{l}</Text></Press></Appear>
        ))}</View>
      ) : null}
      {held ? <Pressable accessibilityRole="button" accessibilityLabel="Close options" style={[StyleSheet.absoluteFill, { backgroundColor: '#00000080' }]} onPress={() => setHeld(null)} /> : null}
      {held ? <PopMenu from="top left" style={{ position: 'absolute', width: 190, left: Math.max(12, Math.min(width - 202, held.x - 40)), top: Math.max(inset.top + 10, Math.min(height - inset.bottom - 200, held.y + 8)) }} items={[[held.n.pin ? 'pin-outline' : 'pin', held.n.pin ? 'Unpin' : 'Pin to the top', () => { setHeld(null); pinNote(held.n); }], ['trash-outline', 'Delete', () => { setHeld(null); smooth(); buzz(); remove('notes', held.n); }, true]]} /> : null}
      {toast ? (
        <Appear key={toast.text} style={[s.toast, away ? { bottom: bar + 142, right: 18 } : { bottom: inset.bottom + 90 }]}>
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
      <Peek show={away} bottom={bar + 58} {...pal} mood={tab === 'focus' && db.focus ? (db.focus.pausedAt ? 'sleepy' : 'happy') : pal.mood} act={away ? act : null} text={act && !toast ? act.text : ''} />
      <View style={[s.tabs, { bottom: bar }]}>
        <Animated.View style={[s.tabPill, { width: tabW, transform: [{ translateX: x.interpolate({ inputRange: [0, width * 3], outputRange: [0, tabW * 3], extrapolate: 'clamp' }) }] }]} />{TABS.map(([k, l, i]) => (
        <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => go(k)} style={s.tab}>
          <Ionicons name={i} size={23} color={tab === k ? C.blue : C.text} /><Text style={[s.tabT, tab === k && { color: C.blue }]}>{l}</Text>
        </Pressable>
      ))}</View>
      {sheet && sheet.item ? <ItemSheet item={sheet.item} notes={db.notes} onNote={openNote} onAnswer={answerTo} onRule={addFix} onClose={() => setSheet(null)} onSave={saveItem} onDelete={removeItem} /> : null}
      {sheet && sheet.note ? <NoteSheet note={sheet.note} db={all} now={now} pal={pal} onKeep={keepNote} onPlan={addPlans} onUnplan={dropPlans} onSet={setOption} onFolder={(f) => setDb((d) => ({ ...d, folders: [...d.folders, f] }))}
        onClose={(made) => { setSheet(null); if (made) { react('nod', 'Noted!'); if (!sheet.note.on) go('notes'); } }} onDelete={(n, quietly) => { if (quietly) setDb((d) => ({ ...d, notes: d.notes.filter((x) => x.id !== n.id) })); else remove('notes', n); }} /> : null}
      {sheet && sheet.folders ? <FoldersSheet folders={db.folders} notes={db.notes} onClose={() => setSheet(null)} onChange={setFolders} /> : null}
      {sheet && sheet.say ? <SaySheet onClose={() => setSheet(null)} onItem={saveItem} onNote={saveNote} /> : null}
      {rating ? <DayScreen key={rating.k} db={db} ask={rating} look={theme} onPick={(m) => { setDb((d) => setMood(d, rating.k, { m })); setRating((q) => ({ ...q, m })); }} onSkip={() => { setDb((d) => setMood(d, rating.k, { m: 0 })); rated('Skipped'); }} onDone={() => { setNow(Date.now()); rated('Saved as ' + MOODS[rating.m][0].toLowerCase()); }} /> : null}
      {alarmNow ? <WakeScreen db={all} now={now} look={theme} pal={pal} onUp={iAmUp} onSnooze={nap} /> : null}
      {sheet && sheet.wake ? <WakeSheet db={db} now={now} onChange={putDb} onClose={() => setSheet(null)} onTest={() => { const t = Date.now(); setDb((d) => ({ ...d, snooze: { at: t + MIN, set: t, test: true } })); setToast({ text: 'Rings at ' + hm(t + MIN) + '. Lock your iPhone to try it.' }); }} /> : null}
      {sheet && sheet.event ? <PhoneEventSheet x={sheet.event} onRule={addFix} notes={db.notes} onNote={openNote} onClose={() => setSheet(null)} onHide={(c) => { setOption({ calOff: [...db.set.calOff, c.id] }); setToast({ text: '“' + c.title + '” is hidden', undo: () => setDb((d) => ({ ...d, set: { ...d.set, calOff: d.set.calOff.filter((k) => k !== c.id) } })) }); }} /> : null}
      {sheet && sheet.photo ? <PhotoSheet set={db.set} items={all.items} pal={pal} onChange={setOption} onClose={() => setSheet(null)} onAdd={addMany} /> : null}
      {sheet && sheet.mail ? <MailSheet db={all} now={now} pal={pal} onOpen={setSheet} onBills={() => setSheet({ bills: true })} onSeen={(keys) => setDb((d) => ({ ...d, mail: { ...d.mail, seen: [...d.mail.seen, ...keys.filter((k) => !d.mail.seen.includes(k))].slice(-80) } }))} onClose={() => setSheet(null)} change={(fn, words) => { const undo = change(fn, words); setToast(null); return undo; }} /> : null}
      {sheet && sheet.month ? <MonthSheet db={db} now={now} start={sheet.month} onSet={(k, p) => { smooth(); setDb((d) => setMood(d, k, p)); }} onYear={(y) => setSheet({ year: y })} onClose={() => setSheet(null)} /> : null}
      {sheet && sheet.year ? <YearShow db={all} y={sheet.year} now={now} pal={pal} onClose={() => setSheet(null)} /> : null}
      {sheet && sheet.knows ? <KnowsSheet db={db} change={change} onClose={() => setSheet(null)} /> : null}
      {sheet && sheet.bills ? <BillsSheet db={db} now={now} start={sheet.bills === true ? null : sheet.bills} change={change} onClose={() => setSheet(null)} /> : null}
      {sheet && sheet.wardrobe ? <WardrobeSheet set={db.set} xp={db.xp} mood={pal.mood} now={now} onChange={setOption} onClose={() => setSheet(null)} /> : null}
      {sheet && sheet.options ? <OptionsSheet db={db} onRestore={(d) => { setDb(d); setDay(dayStart(Date.now()).getTime()); cheer(); setToast({ text: 'Your copy is back.' }); }} set={db.set} bills={db.bills} onOpen={setSheet} phone={phoneCal} onCalendar={showCalendar} onChange={setOption} onClose={() => setSheet(null)} onErase={() => { setDb({ ...EMPTY, learn: { ...LEARN, since: Date.now() } }); sweepFiles([], true); setToast({ text: 'Everything was erased.' }); }} /> : null}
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
  dim: { color: C.dim, fontSize: 14 }, hot: { color: C.gold, fontWeight: '700' },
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
  peekSay: { position: 'absolute', left: 104, maxWidth: 200, paddingHorizontal: 13, paddingVertical: 9, borderBottomLeftRadius: 6 }, sayT: { color: C.text, fontSize: 15, lineHeight: 20 },
  stage: { alignItems: 'center', paddingTop: 40, paddingBottom: 12 }, closet: { flexDirection: 'row', flexWrap: 'wrap', gap: '2.7%', rowGap: 10 },
  peg: { alignItems: 'center', backgroundColor: C.raise, borderRadius: 18, borderWidth: 2.5, borderColor: 'transparent', paddingTop: 8, paddingBottom: 5 }, pegT: { color: C.text, fontSize: 13, fontWeight: '600', marginTop: 4 }, pegL: { color: C.dim, fontSize: 12 },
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
  noteTitle: { color: C.text, fontSize: 25, fontWeight: '700', paddingVertical: 4, marginBottom: 8 },
  write: { color: C.text, fontSize: 17, paddingTop: 4, paddingBottom: 4, paddingHorizontal: 0 }, tick: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  tools: { flexDirection: 'row', backgroundColor: C.raise, borderRadius: 23, padding: 3 }, tool: { flex: 1, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, borderRadius: 17, paddingHorizontal: 11, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: C.on, flexShrink: 1 },
  ink: { width: 38, height: 38, borderRadius: 21, borderWidth: 2.5, padding: 3 }, bars: { flex: 1, height: 30, flexDirection: 'row', alignItems: 'center', gap: 2 }, playB: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  media: { borderRadius: 18, overflow: 'hidden', marginVertical: 8 }, dots3: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  offer: { borderRadius: 14, backgroundColor: C.on, paddingHorizontal: 12, paddingVertical: 9, marginTop: 4, marginBottom: 8, gap: 0 }, tip: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.raise, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 10 },
  pop: { minWidth: 178, backgroundColor: C.raise, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden', zIndex: 20 }, popRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, paddingHorizontal: 15 },
  okB: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  pickRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }, tied: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 6 },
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
  air: C.air ? { backgroundColor: C.air, borderWidth: 1, borderColor: C.line } : {},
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
  fab: { width: 58, height: 58, borderRadius: 29, backgroundColor: C.fab || C.blue, alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', left: 18, right: 88, minHeight: 54, borderRadius: 18, backgroundColor: C.dark ? '#f2f2f7' : '#1c1c22', paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  toastT: { flex: 1, color: C.dark ? '#111111' : '#ffffff', fontSize: 15 }, undo: { color: C.dark ? '#111111' : '#ffffff', textDecorationLine: 'underline', fontSize: 15, fontWeight: '700' },
  tabs: { position: 'absolute', left: 12, right: 12, height: 66, borderRadius: 33, backgroundColor: C.bar, borderWidth: 1, borderColor: C.line, flexDirection: 'row', padding: 5 },
  tab: { flex: 1, borderRadius: 28, alignItems: 'center', justifyContent: 'center', gap: 2 }, tabT: { color: C.text, fontSize: 12 },
});
