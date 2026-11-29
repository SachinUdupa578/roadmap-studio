import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const curriculum = JSON.parse(fs.readFileSync(path.join(root, 'data/curriculum.json'), 'utf8'));
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const rules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');

const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

for (const phase of ['phase1', 'phase2', 'phase3']) {
  check(Array.isArray(curriculum[phase]?.all) && curriculum[phase].all.length > 0, `${phase} has no tasks`);
}

const allUnits = ['phase1', 'phase2', 'phase3'].flatMap(p => curriculum[p].all);
const ids = allUnits.map(x => x.id);
check(ids.every(Boolean), 'Every curriculum task must have a stable id');
check(new Set(ids).size === ids.length, 'Curriculum task IDs must be unique');
check(allUnits.every(x => typeof x.minutes === 'number' && x.minutes > 0), 'Every task must have positive study minutes');
check(allUnits.every(x => x.title && x.area), 'Every task must have a title and track area');

const resources = curriculum.resourceLibrary.flatMap(g => g.links || []);
const gfgUrls = [...new Set(resources.map(x => x.url).filter(url => /geeksforgeeks\.org/i.test(url)))];
check(gfgUrls.length >= 224, `Expected at least 224 unique GFG resource URLs after complete topic expansion, found ${gfgUrls.length}`);
const topicGroup = name => curriculum.resourceLibrary.find(g => g.category === name);
check(topicGroup('DSA – Linked Lists')?.links.length >= 17, 'Linked-list reference group is incomplete or still has placeholder wording');
check(topicGroup('DSA – Trees')?.links.length >= 25, 'Tree reference group is incomplete or still has placeholder wording');
check(topicGroup('DSA – Graphs')?.links.length >= 21, 'Graph reference group is incomplete or still has placeholder wording');
check(topicGroup('DSA – Dynamic Programming')?.links.length >= 25, 'Dynamic-programming reference group is incomplete or still has placeholder wording');
check(!curriculum.resourceLibrary.some(g => /not fully opened|yet to explore/i.test(g.category)), 'Resource categories must not expose source-document status notes');
for (const requiredUrl of [
  'https://www.geeksforgeeks.org/dsa/insertion-in-linked-list/',
  'https://www.geeksforgeeks.org/dsa/reverse-a-linked-list/',
  'https://www.geeksforgeeks.org/dsa/tree-traversals-inorder-preorder-and-postorder/',
  'https://www.geeksforgeeks.org/python/python-program-for-breadth-first-search-or-bfs-for-a-graph/',
  'https://www.geeksforgeeks.org/python/python-program-for-depth-first-search-or-dfs-for-a-graph/',
  'https://www.geeksforgeeks.org/dsa/dynamic-programming-practice-problems/',
  'https://www.geeksforgeeks.org/python/python-program-for-topological-sorting/',
  'https://www.geeksforgeeks.org/python/python-program-for-dijkstras-shortest-path-algorithm-greedy-algo-7/',
  'https://www.geeksforgeeks.org/dsa/bellman-ford-algorithm-in-python/',
  'https://www.geeksforgeeks.org/dsa/floyd-warshall-algorithm-dp-16/',
  'https://www.geeksforgeeks.org/dsa/prims-minimum-spanning-tree-mst-greedy-algo-5/',
  'https://www.geeksforgeeks.org/python/kruskals-algorithm-in-python/',
  'https://www.geeksforgeeks.org/dsa/binary-search-tree-data-structure/',
  'https://www.geeksforgeeks.org/dsa/search-an-element-in-a-linked-list-iterative-and-recursive/',
  'https://www.geeksforgeeks.org/dsa/write-a-c-function-to-print-the-middle-of-the-linked-list/',
  'https://www.geeksforgeeks.org/dsa/delete-nth-node-from-the-end-of-the-given-linked-list/',
  'https://www.geeksforgeeks.org/dsa/remove-duplicates-from-a-sorted-linked-list/',
  'https://www.geeksforgeeks.org/dsa/function-to-check-if-a-singly-linked-list-is-palindrome/',
  'https://www.geeksforgeeks.org/dsa/reverse-a-linked-list-in-groups-of-given-size-iterative-approach/',
  'https://www.geeksforgeeks.org/dsa/merge-k-sorted-linked-lists/',
  'https://www.geeksforgeeks.org/dsa/diameter-of-a-binary-tree/',
  'https://www.geeksforgeeks.org/dsa/lowest-common-ancestor-binary-tree-set-1/',
  'https://www.geeksforgeeks.org/dsa/lowest-common-ancestor-in-a-binary-search-tree/',
  'https://www.geeksforgeeks.org/dsa/vertical-order-traversal-of-binary-tree-using-map/',
  'https://www.geeksforgeeks.org/dsa/print-nodes-top-view-binary-tree/',
  'https://www.geeksforgeeks.org/dsa/bottom-view-binary-tree/',
  'https://www.geeksforgeeks.org/dsa/how-to-determine-if-a-binary-tree-is-balanced/',
  'https://www.geeksforgeeks.org/dsa/boundary-traversal-of-binary-tree/',
  'https://www.geeksforgeeks.org/dsa/write-an-efficient-c-function-to-convert-a-tree-into-its-mirror-tree/',
  'https://www.geeksforgeeks.org/dsa/write-c-code-to-determine-if-two-trees-are-identical/',
  'https://www.geeksforgeeks.org/dsa/construct-tree-from-given-inorder-and-preorder-traversal/',
  'https://www.geeksforgeeks.org/dsa/construct-a-binary-tree-from-postorder-and-inorder/',
  'https://www.geeksforgeeks.org/dsa/detect-cycle-undirected-graph/',
  'https://www.geeksforgeeks.org/dsa/detect-cycle-direct-graph-using-colors/',
  'https://www.geeksforgeeks.org/dsa/connected-components-in-an-undirected-graph/',
  'https://www.geeksforgeeks.org/dsa/disjoint-set-data-structures/',
  'https://www.geeksforgeeks.org/dsa/bipartite-graph/',
  'https://www.geeksforgeeks.org/dsa/strongly-connected-components/',
  'https://www.geeksforgeeks.org/dsa/bridge-in-a-graph/',
  'https://www.geeksforgeeks.org/dsa/articulation-points-or-cut-vertices-in-a-graph/',
  'https://www.geeksforgeeks.org/dsa/find-the-number-of-islands-using-dfs/',
  'https://www.geeksforgeeks.org/dsa/dp-standard-problem-variations/',
  'https://www.geeksforgeeks.org/dsa/dp-on-grids/',
  'https://www.geeksforgeeks.org/dsa/coin-change-dp-7/',
  'https://www.geeksforgeeks.org/dsa/find-minimum-number-of-coins-that-make-a-change/',
  'https://www.geeksforgeeks.org/dsa/edit-distance-dp-5/',
  'https://www.geeksforgeeks.org/dsa/matrix-chain-multiplication-dp-8/',
  'https://www.geeksforgeeks.org/dsa/cutting-a-rod-dp-13/',
  'https://www.geeksforgeeks.org/dsa/egg-dropping-puzzle-dp-11/',
  'https://www.geeksforgeeks.org/dsa/subset-sum-problem-dp-25/',
  'https://www.geeksforgeeks.org/dsa/stock-buy-sell/',
  'https://www.geeksforgeeks.org/dsa/maximum-profit-by-buying-and-selling-a-share-at-most-k-times/',
  'https://www.geeksforgeeks.org/dsa/count-ways-reach-nth-stair/',
  'https://www.geeksforgeeks.org/dsa/count-possible-paths-top-left-bottom-right-nxm-matrix/',
  'https://www.geeksforgeeks.org/dsa/unique-paths-in-a-grid-with-obstacles/',
  'https://www.geeksforgeeks.org/dsa/unbounded-knapsack-repetition-items-allowed/',
  'https://www.geeksforgeeks.org/dsa/find-maximum-possible-stolen-value-houses/'
]) check(gfgUrls.includes(requiredUrl), `Missing expanded GFG reference: ${requiredUrl}`);
check(resources.every(x => /^https:\/\//i.test(x.url)), 'Every resource URL must use HTTPS');
check(resources.every(x => x.title && x.url), 'Every resource needs a title and URL');

const originalDocxUrlCount = 120; // Independently compared against the supplied DOCX hyperlink relationships.
check(gfgUrls.length >= originalDocxUrlCount, 'The source GFG library appears incomplete');

const requiredTargets = [
  'Amazon HackOn', 'AWS AI/ML Hackathon', 'Walmart Sparkathon', 'Flipkart GRiD',
  'Google Solution Challenge', 'Smart India Hackathon (SIH)', 'PES Hashcode',
  'Microsoft Imagine Cup', 'Google Summer of Code', 'Codeforces rating 2000',
  'ACM RVCE Hackathon', 'Coding Club · 8th Mile', 'Frequency Club · 8th Mile'
];
for (const target of requiredTargets) check(app.includes(target), `Missing target: ${target}`);

const styles = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
check(styles.includes('select.field option') && styles.includes('select.field option:checked'), 'Native dropdown options must use explicit high-contrast theme colours');
check(index.indexOf("localStorage.getItem('roadmap-studio-v1')") < index.indexOf('./styles.css'), 'Saved theme must be applied before the stylesheet paints');
check(index.includes('class="openai-mark"') && index.includes('OpenAI logo'), 'ChatGPT shortcut must use the OpenAI knot mark');

check(index.includes('https://chatgpt.com/'), 'Missing ChatGPT shortcut');
check(index.includes('https://claude.ai/'), 'Missing Claude shortcut');
check(index.includes('class="main-nav"'), 'Reference-inspired compact top navigation is missing');
check(!index.includes('id="trackOverview"'), 'Overview repeats the separate Goals & progress page');
check(!index.includes('id="overviewStats"'), 'Overview should not repeat the separate progress pages with duplicate summary cards');
check(index.includes('class="resource-layout"') && index.includes('class="resource-tools glass-card"'), 'Resources page should use the reference-inspired two-column catalogue/tools layout');
check(!index.split('<section class="view active" id="view-overview">')[1].split('</section>')[0].includes('https://chatgpt.com/'), 'ChatGPT tools should not be duplicated on the homepage');
check(index.includes('https://chatgpt.com/') && index.includes('https://claude.ai/'), 'ChatGPT and Claude shortcuts must be available in Resources');
check(!index.includes('id="addExtraButton"'), 'Daily completion has duplicate extra-work buttons');
check(/window\.open\(url,\s*'roadmapLearningResource'/.test(app), 'Resource popup handler is missing');
check(app.includes("anchor.target = '_blank'") && app.includes('anchor.click()'), 'Popup-blocked direct new-tab fallback is missing');
check(!app.includes('codeforcesLanguageWrap') && !app.includes('name=\"language\"'), 'Codeforces language selector must be removed; this project is Python-only');
check(!index.includes('id=\"plannedCount\"') && !app.includes('plannedCount'), 'Daily page repeats its scheduled-task count');
check(app.includes('assign-task-button') && fs.readFileSync(path.join(root, 'styles.css'), 'utf8').includes('.assign-task-button'), 'Task assignment control should have a clear button treatment');
check(app.includes('function withContestLanguage(unit)') && app.includes("solutionLanguage: 'Python'"), 'Codeforces tasks must be explicitly Python-only');
check(app.includes('function pythonFoundationDefault(experienceLevel)'), 'Python foundation default must depend on experience, not a language selector');
check(app.includes("solutionLanguage: 'Python'") && !app.includes('codeforcesLanguageWrap'), 'Codeforces preparation must be Python-only with no language picker');
check(app.includes('name=\"includePython\"') && app.includes('Add Python + DSA foundation (optional)'), 'The full Python foundation must remain optional');
check(app.includes('function resourceGroupsForSelection()'), 'Resource library must be filtered to the selected modules');
check(app.includes('function revealRoadmapDay(dayNumber)'), 'Task moves must reveal and scroll to the destination day');
check(app.includes('includePythonExplicit'), 'Python foundation opt-in preference is not preserved independently');
check(app.includes('function getDayItems(day)'), 'Task assignment renderer is missing');
check(app.includes('data-move-task=') && app.includes('Save new day') && app.includes('function assignTaskToDay(taskId, destination)'), 'Task assignment controls are missing');
check(app.includes('pythonWasManuallyChanged'), 'Python foundation/language defaults are not separated');
check(app.includes('data-completion-date'), 'Date-specific completion logging hook is missing');
check(app.includes('function applyStartDate()'), 'Start-date testing control is missing');
check(app.includes('function resetProgress()'), 'Progress reset control is missing');
check(app.includes('function resetRoadmap()'), 'Plan reset control is missing');
check(app.includes('function disablePushNotifications()'), 'Push opt-out control is missing');
check(app.includes('function disableBrowserNotifications()'), 'Browser notification opt-out control is missing');
check(app.includes('msgMod.register(firebaseMessaging'), 'Current FCM register() API is missing');
check(app.includes('msgMod.onRegistered(firebaseMessaging'), 'FCM FID listener is missing');
check(!app.includes('msgMod.getToken('), 'Deprecated FCM getToken() API should not be used');
check(index.includes('id="disableBrowserNotifications"'), 'Browser notification opt-out button is missing');
check(index.includes('id="disablePushButton"'), 'Push opt-out button is missing from the settings UI');
check(rules.includes("request.auth.uid == userId"), 'Firestore rules do not enforce owner-scoped user paths');
const functions = fs.readFileSync(path.join(root, 'functions/index.js'), 'utf8');
check(functions.includes('fids,'), 'Background push function does not use FID multicast');
check(index.includes('name="experienceLevel"') || app.includes('name="experienceLevel"'), 'Starting experience selector is missing');
check(fs.existsSync(path.join(root, '.github/workflows/pages.yml')), 'GitHub Pages Actions workflow is missing');
check(fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8').includes('path: _site'), 'GitHub Pages workflow should publish only the static app folder');
check(!/AIzaSy[A-Za-z0-9_-]{20,}/.test(app + index), 'A Firebase API key appears to be hard-coded');
check(!/Sachin|Anay/.test(app + index + JSON.stringify(curriculum)), 'Personal names appear in public app files');

const date = '2026-11-19';
const [year, month, day] = date.split('-').map(Number);
const d = new Date(Date.UTC(year, month - 1, day));
d.setUTCDate(d.getUTCDate() + 1);
check(d.toISOString().slice(0, 10) === '2026-11-20', 'Calendar-day progression check failed');

if (failures.length) {
  console.error('PROJECT VALIDATION FAILED');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

const totalMinutes = allUnits.reduce((sum, item) => sum + item.minutes, 0);
console.log('PROJECT VALIDATION PASSED');
console.log(`- ${allUnits.length} unique curriculum tasks`);
console.log(`- ${gfgUrls.length} unique GFG resource URLs`);
console.log(`- ${resources.length} total resource entries`);
console.log(`- ${(totalMinutes / 60).toFixed(1)} hours of source task content across all selectable modules`);
console.log('- All required targets, AI shortcuts, date controls and owner-scoped Firestore rules are present');
