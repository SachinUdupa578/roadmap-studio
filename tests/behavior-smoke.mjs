import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const curriculum = JSON.parse(fs.readFileSync(path.join(root, 'data/curriculum.json'), 'utf8'));
let app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
app = app.replace(/^import curriculum from .*;\s*/m, `const curriculum = ${JSON.stringify(curriculum)};\n`);
app = app.replace(/\ninit\(\);\s*$/, '\n');
app += `\nglobalThis.__testApi = {
  setState(next) { state = next; plan = []; },
  getState() { return state; },
  getPlan() { return plan; },
  defaultState,
  normalizeSavedState,
  buildPlan,
  getDayItems,
  allScheduledItems,
  completionForDay,
  logForDate,
  assignTaskToDay,
  openResource,
  goalTasks,
  selectedGoalDefinitions,
  selectedPhase1,
  selectedPhase2,
  selectedPhase3,\n  pythonFoundationDefault,\n  resourceGroupsForSelection\n};\n`;

const memory = new Map();
const context = {
  window: {localStorage: {getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)), removeItem: key => memory.delete(key)}},
  document: {}, console, Date, Intl, Math, JSON, Set, Map, Number, String, Object, Array, Promise, URL,
  encodeURIComponent, decodeURIComponent, setTimeout, clearTimeout, setInterval, clearInterval
};
vm.runInNewContext(app, context, {timeout: 15000});
const api = context.__testApi;

assert.equal(api.pythonFoundationDefault('beginner'), true, 'Beginners should be offered the optional Python foundation by default');
assert.equal(api.pythonFoundationDefault('some'), true, 'Learners who know only the basics should be offered the Python foundation');
assert.equal(api.pythonFoundationDefault('comfortable'), false, 'Comfortable users should not be forced into Python foundations');

let openedPopup = 0;
let fallbackTab = 0;
context.window.open = () => { openedPopup += 1; return null; };
context.document.createElement = () => ({
  style: {}, set href(value) { this._href = value; }, set target(value) { this._target = value; },
  set rel(value) { this._rel = value; }, click() { fallbackTab += 1; }, remove() {}
});
context.document.body = {append() {}};
api.openResource('https://example.com/resource');
assert.equal(openedPopup, 1, 'Resource click should attempt one popup');
assert.equal(fallbackTab, 1, 'Blocked popup should open the URL directly in a new tab');

for (const oldLanguage of ['LegacyLangOne', 'LegacyLangTwo']) {
  const migrated = api.normalizeSavedState({version:1,config:{language:oldLanguage,includePython:false,experienceLevel:'beginner',startDate:'2026-11-20',hoursPerDay:3,skills:{backend:false,aiml:false,frontend:false},targetIds:['codeforces']},progress:{}});
  assert.equal(migrated.config.language, 'Python', `${oldLanguage} saved plans must migrate to Python`);
  assert.equal(migrated.config.includePython, false, `${oldLanguage} saved plans must retain the user's choice to skip the full Python foundation`);
}
const legacyExplicitPython = api.normalizeSavedState({version:1,config:{language:'LegacyLangTwo',includePython:true,includePythonExplicit:true,pythonOptInLanguage:'LegacyLangTwo',experienceLevel:'beginner',startDate:'2026-11-20',hoursPerDay:3,skills:{backend:false,aiml:false,frontend:false},targetIds:['codeforces']},progress:{}});
assert.equal(legacyExplicitPython.config.language, 'Python', 'Legacy plans must become Python-only');
assert.equal(legacyExplicitPython.config.includePython, true, 'An explicitly selected Python foundation must be preserved');

function configure(includePython = false) {
  const state = api.defaultState();
  state.config = {
    startDate: '2026-11-20', hoursPerDay: 3, experienceLevel: 'some',
    includePython, includePythonExplicit: true, language: 'Python',
    skills: {backend: true, aiml: false, frontend: false},
    targetIds: ['codeforces', 'hackon']
  };
  api.setState(state);
  api.buildPlan();
  return api.getPlan();
}

let plan = configure(false);
let items = plan.flatMap(day => day.items);
assert.ok(items.length > 0, 'A Python-only plan should be generated');
assert.ok(!items.some(item => item.area === 'Python'), 'The full Python foundation must remain optional');
assert.ok(items.some(item => item.solutionLanguage === 'Python'), 'Codeforces tasks must use Python');
assert.ok(items.filter(item => item.area === 'Codeforces').every(item => item.solutionLanguage === 'Python'), 'Every Codeforces task must use Python');
assert.ok(items.some(item => item.title.includes('Python contest setup')), 'Python contest setup tasks must be included when Codeforces is selected');
assert.ok(!items.some(item => /legacy-language/i.test(item.title)), 'No legacy language setup tasks may appear');
const skipFoundationGroups = api.resourceGroupsForSelection();
const skipFoundationLinks = skipFoundationGroups.flatMap(group => group.links);
assert.ok(skipFoundationGroups.some(group => group.category === 'Python · contest references'), 'Python contest references should remain available for Codeforces');
assert.ok(!skipFoundationGroups.some(group => /^Python · (?!contest references)/.test(group.category)), 'The full Python GFG catalogue must be hidden when the foundation is skipped');
assert.ok(skipFoundationLinks.every(link => /^https:\/\//.test(link.url)), 'All selected references must be valid HTTPS URLs');

plan = configure(true);
items = plan.flatMap(day => day.items);
assert.ok(items.some(item => item.area === 'Python'), 'The optional Python foundation must be included when selected');
const withFoundationGroups = api.resourceGroupsForSelection();
const withFoundationLinks = withFoundationGroups.flatMap(group => group.links);
assert.ok(withFoundationGroups.some(group => /^Python · /.test(group.category)), 'Python foundation resource groups should appear when selected');
assert.ok(withFoundationLinks.some(link => /geeksforgeeks\.org\/python\//i.test(link.url)), 'GFG Python resources should appear when the optional foundation is selected');
assert.ok(withFoundationLinks.every(link => /^https:\/\//.test(link.url)), 'All selected Python references must use HTTPS');

let firstDay = plan[0];
const movedTask = firstDay.items[0];
const targetDay = plan[1];
let state = api.getState();
api.setState(state);
api.buildPlan();
plan = api.getPlan();
assert.equal(api.assignTaskToDay(movedTask.id, targetDay.dayNumber), true, 'Assignment operation should succeed');
const savedAfterMove = JSON.parse(memory.get('roadmap-studio-v1'));
assert.equal(Number(savedAfterMove.assignments[movedTask.id]), targetDay.dayNumber, 'Task assignment should persist to local storage');
plan = api.getPlan();
firstDay = plan[0];
const secondDay = plan[1];
assert.ok(!api.getDayItems(firstDay).some(item => item.id === movedTask.id), 'Moved task should leave its original day');
assert.ok(api.getDayItems(secondDay).some(item => item.id === movedTask.id), 'Moved task should appear on its assigned day');
assert.equal(api.assignTaskToDay(movedTask.id, firstDay.dayNumber), true, 'Task should be restorable to its original day');
assert.ok(api.getDayItems(firstDay).some(item => item.id === movedTask.id), 'Task should return to original day');
assert.equal(api.assignTaskToDay(movedTask.id, targetDay.dayNumber), true, 'Task should be movable again');
assert.equal(api.allScheduledItems().filter(item => item.id === movedTask.id).length, 1, 'Moved task must appear exactly once in the schedule');

state = api.getState();
state.progress[movedTask.id] = {done: true, completedOn: secondDay.date};
state.extras[secondDay.date] = [{id:'extra-test', title:'Extra revision', minutes:25, done:true}];
api.setState(state);
api.buildPlan();
const daily = api.logForDate(secondDay.date);
assert.ok(daily.scheduledItems.some(item => item.id === movedTask.id), 'Daily log should include the moved task on its assigned date');
assert.equal(daily.scheduledDone, 1, 'Daily log should count the completed scheduled task');
assert.equal(daily.doneOnDate, 1, 'Date-wise completion should record the actual completion date');
assert.equal(daily.extraDone.length, 1, 'Date-wise completion should include extra work');

state = api.getState();
state.config.targetIds = ['codeforces', 'hackon', 'walmart'];
api.setState(state);
plan = api.buildPlan();
const hackonTasks = api.goalTasks('hackon');
const walmartTasks = api.goalTasks('walmart');
const sharedHackathonTasks = api.goalTasks('hackathons');
assert.ok(hackonTasks.length > 0 && hackonTasks.every(item => item.goalIds?.includes('hackon')), 'Event goal cards should show only their own event-specific tasks');
assert.ok(walmartTasks.length > 0 && walmartTasks.every(item => item.goalIds?.includes('walmart')), 'Different event goal cards should not duplicate generic shared tasks');
assert.ok(sharedHackathonTasks.every(item => item.area === 'Hackathon readiness' || item.area === 'Timed hackathon execution'), 'Shared hackathon preparation should have a separate aggregate tracker');
assert.ok(api.selectedGoalDefinitions().some(goal => goal.id === 'hackathons'), 'Shared hackathon preparation should have one aggregate progress card');

console.log('BEHAVIOR SMOKE TESTS PASSED');
console.log('- Legacy non-Python contest settings migrate to Python-only preparation');
console.log('- The full Python + DSA foundation remains optional');
console.log('- Codeforces tasks and references are Python-only');
console.log('- Moving a task assigns it to the target day exactly once');
console.log('- Date-wise completion records scheduled work, actual completion dates and extra work');
console.log('- Shared hackathon progress is separated from individual event goals to avoid duplicated counts');
console.log('- Blocked resource popups fall back directly to a new tab without an app error popup');
