const { onSchedule } = require('firebase-functions/v2/scheduler');
const { defineSecret, defineString } = require('firebase-functions/params');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { getMessaging } = require('firebase-admin/messaging');

initializeApp();
const db = getFirestore();
const RESEND_API_KEY = defineSecret('RESEND_API_KEY');
const EMAIL_FROM = defineString('EMAIL_FROM', { default: 'Roadmap Studio <no-reply@example.invalid>' });
const APP_URL = defineString('APP_URL');

function localClock(timeZone, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(now);
  const p = Object.fromEntries(parts.map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

function dueNow(profile, lastSentField, now = new Date()) {
  const zone = profile.timeZone || 'UTC';
  const clock = localClock(zone, now);
  const [hour, minute] = String(profile.reminderTime || '08:00').split(':').map(Number);
  const target = hour * 60 + minute;
  const age = clock.minutes - target;
  // The scheduler runs every 15 minutes. Allow a 15-minute delivery window and de-duplicate by local date.
  return age >= 0 && age <= 15 && profile[lastSentField] !== clock.date ? clock : null;
}

function getDayNumber(startDate, today) {
  if (!startDate) return null;
  const a = new Date(`${startDate}T00:00:00Z`);
  const b = new Date(`${today}T00:00:00Z`);
  return Math.floor((b - a) / 86400000) + 1;
}

async function getReminderContext(uid, profile, today) {
  const workspace = await db.doc(`users/${uid}/workspace/main`).get();
  const workspaceData = workspace.data() || {};
  const startDate = profile.startDate || workspaceData.config?.startDate || '';
  const digest = (workspaceData.dailyDigests || []).find(item => item.date === today) || null;
  const calculatedDay = getDayNumber(startDate, today);
  const withinPlan = calculatedDay > 0 && calculatedDay <= Number(workspaceData.dailyDigests?.length || 0);
  return { dayNumber: digest?.dayNumber || (withinPlan ? calculatedDay : null), tasks: digest?.tasks || [], summary: digest?.summary || '', appUrl: APP_URL.value() };
}

exports.sendRoadmapPushReminders = onSchedule({
  schedule: 'every 15 minutes',
  timeZone: 'UTC',
  memory: '256MiB'
}, async () => {
  const users = await db.collection('users').where('pushEnabled', '==', true).get();
  for (const userDoc of users.docs) {
    const profile = userDoc.data();
    const due = dueNow(profile, 'lastPushDate');
    if (!due) continue;
    const uid = userDoc.id;
    try {
      const tokenDocs = await db.collection(`users/${uid}/deviceTokens`).get();
      const fidDocs = tokenDocs.docs.filter(d => typeof d.data().fid === 'string' && d.data().fid);
      const fids = fidDocs.map(d => d.data().fid);
      if (!fids.length) continue;
      const { dayNumber, tasks, summary, appUrl } = await getReminderContext(uid, profile, due.date);
      const taskPreview = tasks.slice(0, 3).join(' · ');
      const body = dayNumber > 0
        ? `Day ${dayNumber}: ${taskPreview || summary || 'Your planned tasks are ready.'}`
        : 'Open your roadmap to review your next planned tasks.';
      // firebase-admin 14+ supports FID multicast through the `fids` field.
      const response = await getMessaging().sendEachForMulticast({
        fids,
        data: { title: 'Your daily roadmap reminder', body, url: appUrl, tag: 'roadmap-daily-reminder' },
        webpush: { headers: { TTL: '300', Urgency: 'normal' } }
      });
      const batch = db.batch();
      fidDocs.forEach((doc, i) => {
        const result = response.responses[i];
        if (result && !result.success && ['messaging/installation-id-not-registered','messaging/invalid-recipient'].includes(result.error?.code)) batch.delete(doc.ref);
      });
      if (response.successCount > 0) batch.set(userDoc.ref, { lastPushDate: due.date }, { merge: true });
      await batch.commit();
    } catch (error) {
      console.error(`Push reminder failed for ${uid}`, error);
    }
  }
});

exports.sendRoadmapEmailReminders = onSchedule({
  schedule: 'every 15 minutes',
  timeZone: 'UTC',
  memory: '256MiB',
  secrets: [RESEND_API_KEY]
}, async () => {
  const users = await db.collection('users').where('emailReminders', '==', true).get();
  for (const userDoc of users.docs) {
    const profile = userDoc.data();
    const due = dueNow(profile, 'lastEmailDate');
    if (!due) continue;
    const uid = userDoc.id;
    try {
      const authUser = await getAuth().getUser(uid);
      if (!authUser.email || !authUser.emailVerified) continue;
      const { dayNumber, tasks, summary, appUrl } = await getReminderContext(uid, profile, due.date);
      const subject = dayNumber > 0 ? `Your roadmap · Day ${dayNumber}` : 'Your daily roadmap reminder';
      const dayLine = dayNumber > 0 ? `Your plan is on Day ${dayNumber}${summary ? ` · ${summary}` : ''}.` : 'Open your plan to review your next study day.';
      const taskList = tasks.length ? `<h3>Today's planned tasks</h3><ul>${tasks.map(task => `<li>${String(task).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}</li>`).join('')}</ul>` : '<p>Open your tracker to see the full task list.</p>';
      const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#25263a"><h2>Your daily roadmap reminder</h2><p>${dayLine}</p>${taskList}<p><a href="${appUrl}" style="display:inline-block;padding:10px 16px;border-radius:8px;background:#7565cd;color:#fff;text-decoration:none">Open Roadmap Studio</a></p><p style="font-size:12px;color:#777">You can turn off daily email reminders in your tracker settings.</p></div>`;
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${RESEND_API_KEY.value()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: EMAIL_FROM.value(), to: [authUser.email], subject, html })
      });
      if (!response.ok) {
        const details = await response.text();
        console.error(`Resend returned ${response.status} for ${uid}: ${details}`);
        continue;
      }
      await userDoc.ref.set({ lastEmailDate: due.date }, { merge: true });
    } catch (error) {
      console.error(`Email reminder failed for ${uid}`, error);
    }
  }
});
