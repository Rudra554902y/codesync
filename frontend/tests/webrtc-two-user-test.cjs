const assert = require('assert');
const { chromium } = require('playwright');

async function setupTestData() {
  const base = 'http://localhost:5000';
  const id = Date.now();

  const user1 = {
    username: `brtc_a_${id}`,
    email: `brtc_a_${id}@mail.com`,
    password: 'Test@12345',
    fullName: 'WebRTC User A'
  };

  const user2 = {
    username: `brtc_b_${id}`,
    email: `brtc_b_${id}@mail.com`,
    password: 'Test@12345',
    fullName: 'WebRTC User B'
  };

  const jsonHeaders = { 'content-type': 'application/json' };

  const register = async (user) => {
    const res = await fetch(`${base}/auth/signup`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(user)
    });
    if (res.status !== 201) {
      throw new Error(`Signup failed for ${user.email}: ${res.status} ${await res.text()}`);
    }
  };

  const login = async (user) => {
    const res = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ email: user.email, password: user.password })
    });
    const body = await res.json();
    if (res.status !== 200 || !body.token || !body.user) {
      throw new Error(`Login failed for ${user.email}: ${res.status} ${JSON.stringify(body)}`);
    }
    return body;
  };

  await register(user1);
  await register(user2);

  const login1 = await login(user1);
  const login2 = await login(user2);

  login1.user.id = login1.user.id || login1.user._id;
  login2.user.id = login2.user.id || login2.user._id;

  const auth1 = {
    'content-type': 'application/json',
    'authorization': `Bearer ${login1.token}`
  };

  const auth2 = {
    'content-type': 'application/json',
    'authorization': `Bearer ${login2.token}`
  };

  const createProjectRes = await fetch(`${base}/projects`, {
    method: 'POST',
    headers: auth1,
    body: JSON.stringify({ name: `WebRTC Project ${id}`, description: '2-user browser validation' })
  });
  const createProjectBody = await createProjectRes.json();
  if (createProjectRes.status !== 201) {
    throw new Error(`Create project failed: ${createProjectRes.status} ${JSON.stringify(createProjectBody)}`);
  }

  const project = createProjectBody?.data?.project;
  if (!project?._id || !project?.joinCode) {
    throw new Error(`Project response missing _id/joinCode: ${JSON.stringify(createProjectBody)}`);
  }

  const joinRes = await fetch(`${base}/projects/join`, {
    method: 'POST',
    headers: auth2,
    body: JSON.stringify({ code: project.joinCode })
  });
  const joinBody = await joinRes.json();
  if (joinRes.status !== 200 || !joinBody?.success) {
    throw new Error(`Join project failed: ${joinRes.status} ${JSON.stringify(joinBody)}`);
  }

  return {
    projectId: project._id,
    user1: { token: login1.token, user: login1.user },
    user2: { token: login2.token, user: login2.user }
  };
}

function captureConsole(page, label, sink) {
  page.on('console', (msg) => {
    sink.push(`[${label}] ${msg.text()}`);
  });
}

function hasSignal(logs, token) {
  return logs.some((l) => l.includes(token));
}

(async () => {
  const data = await setupTestData();
  const appUrl = `http://localhost:5173/project/${data.projectId}`;

  let browser;
  try {
    browser = await chromium.launch({
      channel: 'msedge',
      headless: true,
      args: [
        '--use-fake-ui-for-media-stream',
        '--use-fake-device-for-media-stream',
        '--no-sandbox'
      ]
    });
  } catch {
    browser = await chromium.launch({
      headless: true,
      args: [
        '--use-fake-ui-for-media-stream',
        '--use-fake-device-for-media-stream',
        '--no-sandbox'
      ]
    });
  }

  const logs = [];
  const context1 = await browser.newContext();
  const context2 = await browser.newContext();

  await context1.grantPermissions(['camera', 'microphone'], { origin: 'http://localhost:5173' });
  await context2.grantPermissions(['camera', 'microphone'], { origin: 'http://localhost:5173' });

  await context1.addInitScript(({ token, user }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  }, data.user1);

  await context2.addInitScript(({ token, user }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  }, data.user2);

  const page1 = await context1.newPage();
  const page2 = await context2.newPage();
  captureConsole(page1, 'USER1', logs);
  captureConsole(page2, 'USER2', logs);

  await Promise.all([
    page1.goto(appUrl, { waitUntil: 'networkidle' }),
    page2.goto(appUrl, { waitUntil: 'networkidle' })
  ]);

  await page1.getByRole('button', { name: 'Video' }).click();
  await page2.getByRole('button', { name: 'Video' }).click();

  await page1.getByRole('button', { name: 'Start Call' }).click();

  const acceptBtn = page2.getByRole('button', { name: /Accept/i });
  await acceptBtn.waitFor({ timeout: 30000 });
  await acceptBtn.click();

  let waitError = null;
  try {
    await page1.waitForSelector('.video-wrapper.remote video', { timeout: 45000 });
    await page2.waitForSelector('.video-wrapper.remote video', { timeout: 45000 });
    await page1.waitForTimeout(5000);
  } catch (err) {
    waitError = err;
  }

  const streamStats1 = await page1.evaluate(() => {
    return Array.from(document.querySelectorAll('.video-wrapper.remote video')).map((v) => ({
      hasSrcObject: !!v.srcObject,
      readyState: v.readyState,
      paused: v.paused,
      width: v.videoWidth,
      height: v.videoHeight,
      audioTracks: v.srcObject ? v.srcObject.getAudioTracks().map((t) => ({ enabled: t.enabled, readyState: t.readyState })) : [],
      videoTracks: v.srcObject ? v.srcObject.getVideoTracks().map((t) => ({ enabled: t.enabled, readyState: t.readyState })) : []
    }));
  });

  const streamStats2 = await page2.evaluate(() => {
    return Array.from(document.querySelectorAll('.video-wrapper.remote video')).map((v) => ({
      hasSrcObject: !!v.srcObject,
      readyState: v.readyState,
      paused: v.paused,
      width: v.videoWidth,
      height: v.videoHeight,
      audioTracks: v.srcObject ? v.srcObject.getAudioTracks().map((t) => ({ enabled: t.enabled, readyState: t.readyState })) : [],
      videoTracks: v.srcObject ? v.srcObject.getVideoTracks().map((t) => ({ enabled: t.enabled, readyState: t.readyState })) : []
    }));
  });

  const hasLiveTracks = (s) =>
    s.hasSrcObject &&
    s.audioTracks.some((t) => t.readyState === 'live') &&
    s.videoTracks.some((t) => t.readyState === 'live');

  const anyPlayable1 = streamStats1.some(hasLiveTracks);
  const anyPlayable2 = streamStats2.some(hasLiveTracks);

  const frontendSignalOk =
    hasSignal(logs, 'Incoming offer') &&
    hasSignal(logs, 'Answer from') &&
    hasSignal(logs, 'Received') &&
    hasSignal(logs, 'track');

  const filteredLogs = logs.filter((l) =>
    l.includes('Incoming offer') ||
    l.includes('Answer from') ||
    l.includes('Received') ||
    l.includes('webrtc') ||
    l.includes('Offer') ||
    l.includes('ICE')
  );

  console.log('--- TEST SUMMARY ---');
  console.log('Project:', data.projectId);
  console.log('Remote stream stats user1:', JSON.stringify(streamStats1));
  console.log('Remote stream stats user2:', JSON.stringify(streamStats2));
  console.log('Frontend signaling evidence:', frontendSignalOk);
  console.log('User1 playable remote stream:', anyPlayable1);
  console.log('User2 playable remote stream:', anyPlayable2);
  console.log('--- FRONTEND SIGNAL LOGS ---');
  filteredLogs.slice(-60).forEach((line) => console.log(line));

  if (waitError) {
    const imgPath1 = 'tests/webrtc-user1-failure.png';
    const imgPath2 = 'tests/webrtc-user2-failure.png';
    await page1.screenshot({ path: imgPath1, fullPage: true });
    await page2.screenshot({ path: imgPath2, fullPage: true });
    console.log('Saved debug screenshots:', imgPath1, imgPath2);
  }

  await browser.close();

  if (waitError) {
    throw waitError;
  }

  assert(frontendSignalOk, 'Expected frontend signaling logs (offer/answer/track) were not detected');
  assert(anyPlayable1, 'User1 did not render a playable remote stream');
  assert(anyPlayable2, 'User2 did not render a playable remote stream');

  console.log('PASS: 2-user browser WebRTC signaling and remote media stream validation succeeded.');
})().catch((err) => {
  console.error('FAIL:', err.message || err);
  process.exit(1);
});
