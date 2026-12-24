import { api, getGasUrl, setGasUrl, isLiveMode, compressImageToBase64 } from './api.js';
import { createPokemonCardElement, getEvolutionTier } from './cardRenderer.js';

const state = {
  user: null,
  mission: null,
  users: [],
  cards: [],
  likes: [],
  comments: [],
  raid: null,
  myCard: null,
  revisions: [],
  hofFilter: 'all',
  selectedCardId: null,
  battleTimer: null,
  battleSeconds: 60,
  adminChart: null
};

const $ = id => document.getElementById(id);

async function withLoading(message, fn) {
  const modal = $('loading-modal');
  $('loading-modal-text').textContent = message || '처리 중입니다. 잠시만 기다려주세요...';
  modal.classList.remove('hidden');
  try {
    return await fn();
  } finally {
    modal.classList.add('hidden');
  }
}

function init() {
  updateModeIndicator();

  $('tab-student-login').addEventListener('click', () => {
    $('tab-student-login').classList.add('active');
    $('tab-teacher-login').classList.remove('active');
    $('login-form').classList.remove('hidden');
    $('teacher-auth-box').classList.add('hidden');
  });

  $('tab-teacher-login').addEventListener('click', () => {
    $('tab-teacher-login').classList.add('active');
    $('tab-student-login').classList.remove('active');
    $('teacher-auth-box').classList.remove('hidden');
    $('login-form').classList.add('hidden');
  });

  $('btn-show-teacher-register').addEventListener('click', () => {
    $('teacher-login-form').classList.add('hidden');
    $('teacher-register-form').classList.remove('hidden');
  });

  $('btn-show-teacher-login').addEventListener('click', () => {
    $('teacher-register-form').classList.add('hidden');
    $('teacher-login-form').classList.remove('hidden');
  });

  $('login-form').addEventListener('submit', handleStudentLogin);
  $('btn-find-name').addEventListener('click', handleFindStudentName);
  $('teacher-login-form').addEventListener('submit', handleTeacherLogin);
  $('teacher-register-form').addEventListener('submit', handleTeacherRegister);
  $('btn-logout').addEventListener('click', handleLogout);
  $('btn-refresh-data').addEventListener('click', handleRefreshData);
  $('btn-edit-profile').addEventListener('click', openProfileModal);
  $('btn-close-profile-modal').addEventListener('click', closeProfileModal);
  $('profile-modal-backdrop').addEventListener('click', closeProfileModal);
  $('profile-form').addEventListener('submit', handleSaveProfile);

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  // 스튜디오 이벤트
  $('card-form').addEventListener('submit', e => handleSaveCard(e, null));
  $('btn-save-draft').addEventListener('click', e => handleSaveCard(e, false));
  $('btn-add-revision').addEventListener('click', () => addRevisionRow());
  $('card-image-file').addEventListener('change', handleImageUpload);
  ['card-title', 'card-genre', 'card-hp', 'card-age', 'card-spoiler-shield',
    'skill1-title', 'skill1-desc', 'skill2-title', 'skill2-desc', 'card-draft', 'card-final']
    .forEach(id => $(id).addEventListener('input', updateStudioPreview));

  // 전시관 필터 & 명예의 전당
  document.querySelectorAll('.hof-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.hof-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.hofFilter = tab.dataset.hof;
      renderExhibition();
    });
  });
  ['filter-genre', 'filter-class', 'filter-search'].forEach(id => {
    $(id).addEventListener('input', renderExhibition);
  });

  // 1:1 비대면 비평 배틀
  $('battle-my-card').addEventListener('change', renderBattleArena);
  $('battle-opponent-card').addEventListener('change', renderBattleArena);
  $('btn-async-battle').addEventListener('click', handleAsyncBattle);

  // 관리자 대시보드
  $('admin-revision-toggle').addEventListener('change', handleToggleRevisionMode);
  $('btn-copy-mission-code').addEventListener('click', () => {
    navigator.clipboard?.writeText(state.mission.mission_code);
    alert(`미션 코드 [${state.mission.mission_code}]가 복사되었습니다!`);
  });
  $('btn-new-mission').addEventListener('click', handleCreateNewMission);

  // 모달
  $('btn-close-modal').addEventListener('click', closeCardModal);
  document.querySelector('.modal-backdrop').addEventListener('click', closeCardModal);
  $('btn-modal-like').addEventListener('click', handleModalLike);
  $('feedback-form').addEventListener('submit', handleAddFeedback);
}

function updateModeIndicator() {
  const pill = $('mode-indicator');
  if (isLiveMode()) {
    pill.textContent = '🟢 Google Sheets 실시간';
    pill.classList.add('live');
  } else {
    pill.textContent = '🟡 로컬 데모 모드';
    pill.classList.remove('live');
  }
}

async function handleFindStudentName() {
  const missionCode = $('login-mission-code').value.trim();
  const grade = $('login-grade').value;
  const cls = $('login-class').value;
  const number = $('login-number').value;
  if (!missionCode || !cls || !number) {
    alert('미션 코드, 학년, 반, 번호를 먼저 입력하세요.');
    return;
  }
  const res = await withLoading('학생 이름을 찾는 중입니다...', () =>
    api.findStudentName(missionCode, grade, cls, number)
  );
  if (res.success) {
    $('login-name').value = res.name;
  } else {
    alert(res.error || '등록된 이름을 찾지 못했습니다.');
  }
}

async function handleStudentLogin(e) {
  e.preventDefault();
  await performLogin({
    mission_code: $('login-mission-code').value.trim(),
    grade: $('login-grade').value,
    class: $('login-class').value,
    number: $('login-number').value,
    name: $('login-name').value.trim(),
    role: 'student'
  });
}

async function handleTeacherLogin(e) {
  e.preventDefault();
  const res = await withLoading('교사 로그인 중입니다...', () => api.teacherLogin({
    email: $('teacher-login-email').value.trim(),
    password: $('teacher-login-password').value
  }));
  if (!res.success) {
    alert(res.error || '교사 로그인에 실패했습니다.');
    return;
  }
  await completeLogin(res.user, res.mission);
}

async function handleTeacherRegister(e) {
  e.preventDefault();
  const res = await withLoading('교사 회원가입 및 미션 생성 중입니다...', () => api.teacherRegister({
    school: $('teacher-reg-school').value.trim(),
    name: $('teacher-reg-name').value.trim(),
    email: $('teacher-reg-email').value.trim(),
    password: $('teacher-reg-password').value
  }));
  if (!res.success) {
    alert(res.error || '교사 회원가입에 실패했습니다.');
    return;
  }
  alert(`회원가입 완료!\n학생들에게 배포할 미션 코드는 [${res.mission.mission_code}] 입니다.`);
  await completeLogin(res.user, res.mission);
}

async function performLogin(payload) {
  const res = await withLoading('전시관에 입장하는 중입니다...', () => api.loginOrRegister(payload));
  if (!res.success) {
    alert(res.error || '로그인에 실패했습니다.');
    return;
  }
  await completeLogin(res.user, res.mission);
}

async function completeLogin(user, mission) {
  state.user = user;
  state.mission = mission;

  $('view-login').classList.add('hidden');
  $('app-header').classList.remove('hidden');
  $('header-mission-badge').textContent = `미션: ${state.mission.mission_code}`;
  $('header-user-info').textContent = state.user.role === 'teacher'
    ? `👨‍🏫 ${state.user.name} 교사`
    : `${state.user.grade}학년 ${state.user.class}반 ${state.user.name}`;
  $('nav-admin-btn').classList.toggle('hidden', state.user.role !== 'teacher');

  await refreshMissionData();
  switchView(state.user.role === 'teacher' ? 'admin' : 'studio');
}

function handleLogout() {
  state.user = null;
  state.mission = null;
  $('app-header').classList.add('hidden');
  document.querySelectorAll('.view-section').forEach(v => v.classList.add('hidden'));
  $('view-login').classList.remove('hidden');
}

async function handleRefreshData() {
  if (!state.mission) return;
  await withLoading('최신 데이터를 불러오는 중입니다...', async () => {
    await refreshMissionData();
  });
  const activeBtn = document.querySelector('.nav-btn.active');
  if (activeBtn) switchView(activeBtn.dataset.view);
}

function openProfileModal() {
  if (!state.user) return;
  const isTeacher = state.user.role === 'teacher';
  $('profile-student-fields').classList.toggle('hidden', isTeacher);
  $('profile-teacher-fields').classList.toggle('hidden', !isTeacher);

  if (isTeacher) {
    $('prof-school').value = state.user.school || '';
    $('prof-teacher-name').value = state.user.name || '';
    $('prof-email').value = state.user.email || '';
    $('prof-password').value = '';
  } else {
    $('prof-grade').value = String(state.user.grade || '1');
    $('prof-class').value = state.user.class || '';
    $('prof-number').value = state.user.number || '';
    $('prof-student-name').value = state.user.name || '';
  }
  $('profile-modal').classList.remove('hidden');
}

function closeProfileModal() {
  $('profile-modal').classList.add('hidden');
}

async function handleSaveProfile(e) {
  e.preventDefault();
  if (!state.user) return;
  const isTeacher = state.user.role === 'teacher';
  const payload = { user_id: state.user.user_id };

  if (isTeacher) {
    payload.school = $('prof-school').value.trim();
    payload.name = $('prof-teacher-name').value.trim();
    payload.email = $('prof-email').value.trim();
    const pw = $('prof-password').value;
    if (pw) payload.password = pw;
  } else {
    payload.grade = $('prof-grade').value;
    payload.class = $('prof-class').value;
    payload.number = $('prof-number').value;
    payload.name = $('prof-student-name').value.trim();
  }

  const res = await withLoading('계정 정보를 수정하는 중입니다...', () => api.updateUser(payload));
  if (!res.success) {
    alert(res.error || '정보 수정에 실패했습니다.');
    return;
  }

  state.user = res.user;
  $('header-user-info').textContent = isTeacher
    ? `👨‍🏫 ${state.user.name} 교사`
    : `${state.user.grade}학년 ${state.user.class}반 ${state.user.name}`;
  await refreshMissionData();
  closeProfileModal();
  alert('계정 정보가 수정되었습니다!');
}

async function refreshMissionData() {
  const res = await api.getMissionData(state.mission.mission_code);
  if (!res.success) return;
  state.mission = res.mission;
  state.users = res.users || [];
  state.cards = res.cards || [];
  state.likes = res.likes || [];
  state.comments = res.comments || [];
  state.raid = res.raid;

  state.myCard = state.cards.find(c => c.user_id === state.user.user_id) || null;
  loadMyCardToStudio();
  populateClassFilter();
}

function switchView(viewName) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === viewName));
  document.querySelectorAll('.view-section').forEach(v => v.classList.add('hidden'));
  $(`view-${viewName}`).classList.remove('hidden');

  if (viewName === 'studio') loadMyCardToStudio();
  if (viewName === 'exhibition') renderExhibition();
  if (viewName === 'battle') initBattleView();
  if (viewName === 'admin') renderAdminDashboard();
}

function loadMyCardToStudio() {
  const isRevMode = state.mission?.revision_focus_mode === true || state.mission?.revision_focus_mode === 'true';
  $('revision-mode-banner').classList.toggle('hidden', !isRevMode);
  $('front-editor-fieldset').disabled = isRevMode;

  const c = state.myCard || {};
  $('card-title').value = c.title || '';
  $('card-genre').value = c.genre_type || '영화';
  $('card-hp').value = c.hp_rating || 120;
  $('card-age').value = c.age_rating || '전체이용가';
  $('card-spoiler-shield').checked = c.spoiler_shield !== false && c.spoiler_shield !== 'false';
  $('skill1-title').value = c.skill_1_title || '';
  $('skill1-desc').value = c.skill_1_desc || '';
  $('skill2-title').value = c.skill_2_title || '';
  $('skill2-desc').value = c.skill_2_desc || '';
  $('card-draft').value = c.draft_text || '';
  $('card-final').value = c.final_text || '';
  $('card-is-public').checked = c.is_public !== false && c.is_public !== 'false';

  try {
    state.revisions = c.revision_log ? JSON.parse(c.revision_log) : [];
  } catch {
    state.revisions = [];
  }
  renderRevisionList();
  updateStudioPreview();
}

function renderRevisionList() {
  const list = $('revision-list');
  list.innerHTML = '';
  state.revisions.forEach((rev, idx) => {
    const row = document.createElement('div');
    row.className = 'revision-item';
    row.innerHTML = `
      <input type="text" placeholder="고치기 전" value="${rev.before || ''}" data-idx="${idx}" data-field="before" />
      <input type="text" placeholder="고친 후" value="${rev.after || ''}" data-idx="${idx}" data-field="after" />
      <input type="text" placeholder="고친 이유" value="${rev.reason || ''}" data-idx="${idx}" data-field="reason" />
      <button type="button" class="btn-outline-sm" data-del="${idx}">삭제</button>
    `;
    row.querySelectorAll('input').forEach(inp => {
      inp.addEventListener('input', e => {
        state.revisions[idx][e.target.dataset.field] = e.target.value;
        updateStudioPreview();
      });
    });
    row.querySelector('[data-del]').addEventListener('click', () => {
      state.revisions.splice(idx, 1);
      renderRevisionList();
      updateStudioPreview();
    });
    list.appendChild(row);
  });
}

function addRevisionRow() {
  state.revisions.push({ before: '', after: '', reason: '' });
  renderRevisionList();
}

async function handleImageUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const res = await withLoading('이미지를 압축 및 업로드하는 중입니다...', async () => {
    const base64 = await compressImageToBase64(file);
    return api.uploadImage(base64, file.name);
  });
  if (res.success) {
    if (!state.myCard) state.myCard = {};
    state.myCard.image_url = res.image_url;
    updateStudioPreview();
  } else {
    alert(res.error || '이미지 업로드 실패');
  }
}

function buildDraftCardObject() {
  return {
    card_id: state.myCard?.card_id || '',
    user_id: state.user.user_id,
    mission_code: state.mission.mission_code,
    title: $('card-title').value.trim(),
    genre_type: $('card-genre').value,
    age_rating: $('card-age').value,
    hp_rating: Number($('card-hp').value) || 120,
    image_url: state.myCard?.image_url || '',
    skill_1_title: $('skill1-title').value.trim(),
    skill_1_desc: $('skill1-desc').value.trim(),
    skill_2_title: $('skill2-title').value.trim(),
    skill_2_desc: $('skill2-desc').value.trim(),
    spoiler_shield: $('card-spoiler-shield').checked,
    draft_text: $('card-draft').value,
    final_text: $('card-final').value,
    revision_log: JSON.stringify(state.revisions.filter(r => r.before || r.after)),
    is_evolved: state.revisions.filter(r => r.before || r.after).length >= 3,
    is_public: $('card-is-public').checked,
    likes_count: state.myCard?.likes_count || 0,
    spoiler_blur: state.myCard?.spoiler_blur || false,
    author_label: `${state.user.grade}학년 ${state.user.class}반 ${state.user.name}`
  };
}

function updateStudioPreview() {
  $('draft-char-count').textContent = `${$('card-draft').value.length}자`;
  $('final-char-count').textContent = `${$('card-final').value.length}자`;

  const cardObj = buildDraftCardObject();
  const evo = getEvolutionTier(cardObj);
  $('studio-evolution-badge').textContent = `등급: ${evo.label}`;

  const stage = $('studio-card-preview');
  stage.innerHTML = '';
  stage.appendChild(createPokemonCardElement(cardObj, { flipOnClick: true }));
}

async function handleSaveCard(e, forcePublic = null) {
  e.preventDefault();
  const cardObj = buildDraftCardObject();
  if (forcePublic === false) {
    cardObj.is_public = false;
    $('card-is-public').checked = false;
  }
  const msg = forcePublic === false
    ? '카드를 임시저장하는 중입니다...'
    : '카드를 저장하고 진화 상태를 확인하는 중입니다...';

  const res = await withLoading(msg, async () => {
    const saveRes = await api.saveCard(cardObj);
    if (saveRes.success) await refreshMissionData();
    return saveRes;
  });
  if (!res.success) {
    alert(res.error || '저장 실패');
    return;
  }
  if (forcePublic === false) {
    alert('📝 임시저장 완료! 나중에 같은 학번과 이름으로 다시 로그인하면 이어서 수정할 수 있습니다.');
  } else if (res.xpDelta > 0) {
    triggerCriticalEffect(`+${res.xpDelta} XP! 보스 타격!`);
  } else {
    alert('카드가 저장되었습니다!');
  }
}

function populateClassFilter() {
  const select = $('filter-class');
  const classes = [...new Set(state.cards.map(c => {
    const m = String(c.author_label || '').match(/(\d+학년\s*\d+반)/);
    return m ? m[1] : null;
  }).filter(Boolean))];
  select.innerHTML = '<option value="all">모든 학급</option>' +
    classes.map(cls => `<option value="${cls}">${cls}</option>`).join('');
}

function renderMySentLikes() {
  const myLikes = state.likes.filter(l => l.user_id === state.user?.user_id);
  const likedCards = myLikes
    .map(l => state.cards.find(c => c.card_id === l.card_id))
    .filter(Boolean);

  $('my-sent-likes-count').textContent = likedCards.length;
  const container = $('my-sent-likes-list');
  if (likedCards.length === 0) {
    container.innerHTML = '<span class="hint">아직 하트를 보낸 작품이 없습니다.</span>';
    return;
  }
  container.innerHTML = likedCards.map(c =>
    `<button type="button" class="hof-tab" data-liked-card="${c.card_id}">❤️ ${c.title} (${c.author_label})</button>`
  ).join('');

  container.querySelectorAll('[data-liked-card]').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = state.cards.find(c => c.card_id === btn.dataset.likedCard);
      if (card) openCardModal(card);
    });
  });
}

function renderExhibition() {
  renderMySentLikes();
  const genre = $('filter-genre').value;
  const cls = $('filter-class').value;
  const query = $('filter-search').value.trim().toLowerCase();

  let list = state.cards.filter(c => c.is_public === true || c.is_public === 'true');

  if (state.hofFilter === 'evidence') {
    list = list.filter(c => ['super', 'ultra'].includes(getEvolutionTier(c).code));
  } else if (state.hofFilter === 'shield') {
    list = list.filter(c => c.spoiler_shield === true || c.spoiler_shield === 'true');
  } else if (state.hofFilter === 'popular') {
    list = [...list].sort((a, b) => (Number(b.likes_count) || 0) - (Number(a.likes_count) || 0));
  }

  if (genre !== 'all') list = list.filter(c => c.genre_type === genre);
  if (cls !== 'all') list = list.filter(c => String(c.author_label || '').includes(cls));
  if (query) {
    list = list.filter(c =>
      String(c.title || '').toLowerCase().includes(query) ||
      String(c.author_label || '').toLowerCase().includes(query)
    );
  }

  const grid = $('exhibition-grid');
  grid.innerHTML = '';
  if (list.length === 0) {
    grid.innerHTML = '<p class="hint">조건에 맞는 카드가 없습니다.</p>';
    return;
  }

  list.forEach(card => {
    grid.appendChild(createPokemonCardElement(card, {
      flipOnClick: false,
      onOpenDetail: openCardModal
    }));
  });
}

function openCardModal(card) {
  state.selectedCardId = card.card_id;
  const stage = $('modal-card-stage');
  stage.innerHTML = '';
  stage.appendChild(createPokemonCardElement(card, { flipOnClick: true }));

  $('modal-like-count').textContent = Number(card.likes_count) || 0;
  $('modal-evo-status').textContent = getEvolutionTier(card).label;
  $('modal-essay-text').textContent = card.final_text || card.draft_text || '비평문이 아직 작성되지 않았습니다.';

  renderModalComments(card.card_id);
  $('card-detail-modal').classList.remove('hidden');
}

function closeCardModal() {
  $('card-detail-modal').classList.add('hidden');
  state.selectedCardId = null;
}

function renderModalComments(cardId) {
  const list = $('modal-comments-list');
  const comments = state.comments.filter(cm => cm.card_id === cardId);
  if (comments.length === 0) {
    list.innerHTML = '<p class="hint">첫 번째 크리티컬 히트 피드백을 남겨주세요!</p>';
    return;
  }
  list.innerHTML = comments.map(cm => `
    <div class="comment-item">
      <strong>${cm.user_name}</strong>
      <div>⭐ ${cm.star_1}</div>
      <div>⭐ ${cm.star_2}</div>
      <div>✨ ${cm.wish_1}</div>
    </div>
  `).join('');
}

async function handleModalLike() {
  if (!state.selectedCardId) return;
  const res = await withLoading('❤️ 하트를 보내는 중입니다...', async () => {
    const likeRes = await api.toggleLike(state.selectedCardId, state.user.user_id);
    if (likeRes.success && !likeRes.alreadyLiked) {
      await refreshMissionData();
    }
    return likeRes;
  });
  if (!res.success) return;
  if (res.alreadyLiked) {
    alert('이미 "보고 싶어요"를 누른 카드입니다!');
    return;
  }
  $('modal-like-count').textContent = res.likes_count;
  triggerCriticalEffect('❤️ 보고 싶어요! (+20 XP)');
  renderExhibition();
}

async function handleAddFeedback(e) {
  e.preventDefault();
  if (!state.selectedCardId) return;
  const payload = {
    card_id: state.selectedCardId,
    mission_code: state.mission.mission_code,
    user_id: state.user.user_id,
    user_name: `${state.user.grade}학년 ${state.user.class}반 ${state.user.name}`,
    type: 'feedback',
    star_1: $('fb-star1').value.trim(),
    star_2: $('fb-star2').value.trim(),
    wish_1: $('fb-wish1').value.trim()
  };
  const res = await api.addComment(payload);
  if (res.success) {
    $('feedback-form').reset();
    await refreshMissionData();
    renderModalComments(state.selectedCardId);
    triggerCriticalEffect('💬 피드백 완료! (+50 XP)');
  }
}

/* 1:1 비대면 비평 배틀 (하트 쟁탈전) */
function initBattleView() {
  const publicCards = state.cards.filter(c => c.is_public === true || c.is_public === 'true');
  const options = publicCards.map(c => `<option value="${c.card_id}">${c.title} (${c.author_label}) · ❤️${c.likes_count || 0}</option>`).join('');
  $('battle-my-card').innerHTML = options;
  $('battle-opponent-card').innerHTML = options;

  const myIdx = publicCards.findIndex(c => c.user_id === state.user?.user_id);
  if (myIdx >= 0) $('battle-my-card').selectedIndex = myIdx;
  if (publicCards.length > 1) {
    $('battle-opponent-card').selectedIndex = myIdx === 0 ? 1 : 0;
  }
  $('battle-result-box').classList.add('hidden');
  renderBattleArena();
}

function renderBattleArena() {
  const leftCard = state.cards.find(c => c.card_id === $('battle-my-card').value);
  const rightCard = state.cards.find(c => c.card_id === $('battle-opponent-card').value);

  $('battle-left-stage').innerHTML = '';
  $('battle-right-stage').innerHTML = '';
  if (leftCard) $('battle-left-stage').appendChild(createPokemonCardElement(leftCard, { flipOnClick: true }));
  if (rightCard) $('battle-right-stage').appendChild(createPokemonCardElement(rightCard, { flipOnClick: true }));
}

function evaluateCardPower(card) {
  const essay = (card.final_text || card.draft_text || '').trim();
  const essayScore = Math.min(40, Math.round((essay.length / 600) * 40));

  let skillScore = 0;
  if (card.skill_1_title) skillScore += 6;
  if (card.skill_1_desc && card.skill_1_desc.length >= 10) skillScore += 7;
  if (card.skill_2_title) skillScore += 6;
  if (card.skill_2_desc && card.skill_2_desc.length >= 10) skillScore += 6;

  let revisions = [];
  try {
    revisions = typeof card.revision_log === 'string'
      ? JSON.parse(card.revision_log || '[]')
      : (card.revision_log || []);
  } catch {
    revisions = [];
  }
  const revisionScore = Math.min(25, revisions.length * 8 + (revisions.length >= 3 ? 1 : 0));

  let activityScore = 0;
  if (card.spoiler_shield === true || card.spoiler_shield === 'true') activityScore += 5;
  if (card.image_url) activityScore += 5;

  const total = essayScore + skillScore + revisionScore + activityScore;
  return { total, essayScore, skillScore, revisionScore, activityScore };
}

async function handleAsyncBattle() {
  const myId = $('battle-my-card').value;
  const oppId = $('battle-opponent-card').value;
  if (!myId || !oppId || myId === oppId) {
    alert('서로 다른 두 카드를 선택해 주세요!');
    return;
  }

  const myCard = state.cards.find(c => c.card_id === myId);
  const oppCard = state.cards.find(c => c.card_id === oppId);
  if (!myCard || !oppCard) return;

  const myEval = evaluateCardPower(myCard);
  const oppEval = evaluateCardPower(oppCard);
  const diff = myEval.total - oppEval.total;

  let winnerId = null;
  let loserId = null;
  let stealAmount = 0;
  let headline = '';

  if (diff > 0) {
    winnerId = myCard.card_id;
    loserId = oppCard.card_id;
    stealAmount = diff >= 20 ? 2 : 1;
    headline = `🏆 승리! 상대방의 ❤️ 하트 ${stealAmount}개 쟁탈 시도!`;
  } else if (diff < 0) {
    winnerId = oppCard.card_id;
    loserId = myCard.card_id;
    stealAmount = 1;
    headline = `💦 패배... 내 ❤️ 하트를 1개 빼앗겼습니다.`;
  } else {
    headline = `🤝 무승부! 비평 전투력이 동일하여 하트 이동이 없습니다.`;
  }

  let stolen = 0;
  if (stealAmount > 0 && winnerId && loserId) {
    const res = await withLoading('비평문 평가 및 하트 쟁탈전 진행 중...', async () => {
      const battleRes = await api.battleCards(winnerId, loserId, stealAmount);
      if (battleRes.success) await refreshMissionData();
      return battleRes;
    });
    if (!res.success) {
      alert(res.error || '배틀 처리 중 오류가 발생했습니다.');
      return;
    }
    stolen = res.stolen;
    if (diff > 0) {
      triggerCriticalEffect(stolen > 0 ? `❤️ 하트 ${stolen}개 쟁탈 성공!` : '🏆 승리! (상대 하트 0개)');
    }
  }

  const box = $('battle-result-box');
  box.classList.remove('hidden');
  box.innerHTML = `
    <h3>${headline} ${stealAmount > 0 ? `(실제 이동: ❤️ ${stolen}개)` : ''}</h3>
    <div class="battle-score-grid">
      <div class="battle-score-card">
        <strong>내 카드: ${myCard.title} (${myEval.total}점)</strong>
        <div>• 비평문 분량·질: ${myEval.essayScore}/40점</div>
        <div>• 평가 기준·근거: ${myEval.skillScore}/25점</div>
        <div>• 고쳐쓰기 활동: ${myEval.revisionScore}/25점</div>
        <div>• 스포 방어막·이미지: ${myEval.activityScore}/10점</div>
      </div>
      <div class="battle-score-card">
        <strong>상대 카드: ${oppCard.title} (${oppEval.total}점)</strong>
        <div>• 비평문 분량·질: ${oppEval.essayScore}/40점</div>
        <div>• 평가 기준·근거: ${oppEval.skillScore}/25점</div>
        <div>• 고쳐쓰기 활동: ${oppEval.revisionScore}/25점</div>
        <div>• 스포 방어막·이미지: ${oppEval.activityScore}/10점</div>
      </div>
    </div>
  `;
  initBattleView();
  $('battle-result-box').classList.remove('hidden');
}

/* 관리자 보스 레이드 대시보드 */
function renderAdminDashboard() {
  $('admin-mission-code-display').textContent = state.mission?.mission_code || '-';
  if (!state.raid) return;
  $('admin-revision-toggle').checked =
    state.mission.revision_focus_mode === true || state.mission.revision_focus_mode === 'true';

  const maxHp = Number(state.raid.boss_max_hp) || 3000;
  const curHp = Number(state.raid.boss_current_hp) || 0;
  const pct = Math.max(0, Math.min(100, (curHp / maxHp) * 100));

  $('boss-name').textContent = state.raid.boss_name;
  $('boss-hp-text').textContent = `${curHp} / ${maxHp} HP`;
  $('boss-hp-bar-fill').style.width = `${pct}%`;

  // 반별 통계 차트
  const classCounts = {};
  state.cards.forEach(c => {
    const m = String(c.author_label || '').match(/(\d+학년\s*\d+반)/);
    const key = m ? m[1] : '기타';
    classCounts[key] = (classCounts[key] || 0) + 1;
  });

  const ctx = $('admin-class-chart').getContext('2d');
  if (state.adminChart) state.adminChart.destroy();
  if (window.Chart) {
    state.adminChart = new window.Chart(ctx, {
      type: 'bar',
      data: {
        labels: Object.keys(classCounts),
        datasets: [{
          label: '등록된 카드 수',
          data: Object.values(classCounts),
          backgroundColor: '#3b82f6',
          borderRadius: 8
        }]
      },
      options: {
        plugins: { legend: { labels: { color: '#f8fafc' } } },
        scales: {
          x: { ticks: { color: '#cbd5e1' } },
          y: { beginAtZero: true, ticks: { stepSize: 1, color: '#cbd5e1' } }
        }
      }
    });
  }

  // 카드 관리
  const modList = $('admin-card-moderation');
  modList.innerHTML = state.cards.map(c => `
    <div class="mod-item">
      <span><strong>${c.title}</strong> (${c.author_label})</span>
      <div class="mod-btns">
        <button class="btn-outline-sm" data-blur="${c.card_id}">${c.spoiler_blur ? '블러 해제' : '스포 블러'}</button>
        <button class="btn-outline-sm" data-pub="${c.card_id}">${c.is_public ? '숨기기' : '공개하기'}</button>
      </div>
    </div>
  `).join('');

  modList.querySelectorAll('[data-blur]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const card = state.cards.find(c => c.card_id === btn.dataset.blur);
      await api.moderateCard(card.card_id, { spoiler_blur: !card.spoiler_blur });
      await refreshMissionData();
      renderAdminDashboard();
    });
  });
  modList.querySelectorAll('[data-pub]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const card = state.cards.find(c => c.card_id === btn.dataset.pub);
      await api.moderateCard(card.card_id, { is_public: !card.is_public });
      await refreshMissionData();
      renderAdminDashboard();
    });
  });

  // 학생별 XP 테이블
  $('admin-student-tbody').innerHTML = state.users
    .filter(u => u.role !== 'teacher')
    .map(u => {
      const card = state.cards.find(c => c.user_id === u.user_id);
      const evo = card ? getEvolutionTier(card).label : '-';
      let revCount = 0;
      try { revCount = card?.revision_log ? JSON.parse(card.revision_log).length : 0; } catch {}
      return `
        <tr>
          <td>${u.grade}학년 ${u.class}반 ${u.number}번 ${u.name}</td>
          <td>${card?.title || '미작성'}</td>
          <td>${evo}</td>
          <td>${revCount}곳</td>
          <td>${card?.likes_count || 0}</td>
          <td><strong>${u.xp || 0} XP</strong></td>
        </tr>
      `;
    }).join('');
}

async function handleToggleRevisionMode(e) {
  await api.toggleRevisionMode(state.mission.mission_code, e.target.checked);
  await refreshMissionData();
  alert(e.target.checked ? '🔒 M7 고쳐쓰기 집중 모드가 켜졌습니다!' : '🔓 고쳐쓰기 집중 모드가 해제되었습니다.');
}

async function handleCreateNewMission() {
  const title = prompt('새 미션 제목을 입력하세요:', '숨은 명작 발굴단 2차시');
  if (!title) return;
  const res = await api.createMission({ title, target_boss_hp: 3000 });
  if (res.success) {
    alert(`새 미션이 개설되었습니다!\n미션 코드: ${res.mission.mission_code}`);
  }
}

function triggerCriticalEffect(text) {
  const overlay = $('critical-overlay');
  overlay.querySelector('.critical-burst').textContent = text;
  overlay.classList.remove('hidden');
  setTimeout(() => overlay.classList.add('hidden'), 950);
}

document.addEventListener('DOMContentLoaded', init);
