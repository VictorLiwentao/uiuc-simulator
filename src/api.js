// The stats server (workers/stats): its address, and whether this copy of the game reports to it.
// Only the real site reports. For testing, ?statsapi=http://localhost:<port> points the game at a local server, and
// ?stats then turns reporting on; nothing else can redirect it, and a local copy never sends to the real server.
const P = new URLSearchParams(location.search);
const LOCAL = P.get('statsapi');
const local = !!LOCAL && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(LOCAL);
export const API = local ? LOCAL : 'https://stats.illinoissimulator.com';
export const REPORT = local ? P.has('stats') : /(^|\.)illinoissimulator\.com$|\.github\.io$/.test(location.hostname);
