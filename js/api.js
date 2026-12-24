const GAS_URL_KEY = 'hidden_masterpiece_gas_url';
const DEMO_DB_KEY = 'hidden_masterpiece_demo_db_v1';
const DEFAULT_GAS_URL = 'https://script.google.com/macros/s/AKfycbyOpyAwguZCainFkPnoiga78yVomIYLNfUY9LUiUR0cqRTRCOgCjqx7biby-o2o4zA1/exec';

export function getGasUrl() {
  return localStorage.getItem(GAS_URL_KEY) || DEFAULT_GAS_URL;
}

export function setGasUrl(url) {
  if (url) localStorage.setItem(GAS_URL_KEY, url.trim());
  else localStorage.removeItem(GAS_URL_KEY);
}

export function isLiveMode() {
  return Boolean(getGasUrl());
}

/**
 * Canvas API를 이용한 클라이언트 측 이미지 압축 (최대 가로 800px, JPEG 0.7)
 */
export function compressImageToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const maxW = 800;
        let w = img.width;
        let h = img.height;
        if (w > maxW) {
          h = Math.round((h * maxW) / w);
          w = maxW;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function initDemoDb() {
  const raw = localStorage.getItem(DEMO_DB_KEY);
  if (raw) return JSON.parse(raw);

  const now = new Date().toISOString();
  const db = {
    missions: [
      {
        mission_code: 'SAMHYUN2026',
        title: '삼현여중 숨은 명작 발굴단',
        target_boss_hp: 3000,
        status: 'active',
        revision_focus_mode: false,
        created_at: now
      }
    ],
    raids: [
      {
        mission_code: 'SAMHYUN2026',
        boss_name: '지루함의 마왕',
        boss_max_hp: 3000,
        boss_current_hp: 2450,
        total_xp: 550,
        updated_at: now
      }
    ],
    users: [
      { user_id: 'U_DEMO_1', mission_code: 'SAMHYUN2026', grade: '2', class: '3', number: '5', name: '김서연', role: 'student', xp: 290, badges: '["근거장인"]', created_at: now },
      { user_id: 'U_DEMO_2', mission_code: 'SAMHYUN2026', grade: '2', class: '1', number: '12', name: '박지민', role: 'student', xp: 150, badges: '[]', created_at: now },
      { user_id: 'U_DEMO_3', mission_code: 'SAMHYUN2026', grade: '2', class: '2', number: '8', name: '이하은', role: 'student', xp: 110, badges: '[]', created_at: now }
    ],
    cards: [
      {
        card_id: 'C_DEMO_1',
        user_id: 'U_DEMO_1',
        mission_code: 'SAMHYUN2026',
        title: '스파이더맨: 뉴 유니버스',
        genre_type: '애니메이션',
        age_rating: '12세이상',
        hp_rating: 180,
        image_url: '',
        skill_1_title: '만화책이 살아 움직이는 작화',
        skill_1_desc: '코믹스 말풍선과 하프톤 점묘법을 3D에 녹여낸 독보적 시각 연출',
        skill_2_title: '믿음의 도약(Leap of Faith)',
        skill_2_desc: '유리가 깨지며 마일즈가 거꾸로 떨어지는 장면의 해방감과 성장 서사',
        spoiler_shield: true,
        draft_text: '스파이더맨 뉴 유니버스는 정말 재미있는 애니메이션이다. 그림체가 특이하고 주인공이 성장하는 모습이 멋지다.',
        final_text: '단순한 히어로물을 넘어 애니메이션 매체의 한계를 넓힌 걸작입니다. 2D 코믹스의 질감을 3D 공간에 구현한 작화는 매 프레임이 한 폭의 팝아트 같습니다. 특히 마일즈가 두려움을 이기고 빌딩에서 뛰어내리는 "믿음의 도약" 장면은 화면을 거꾸로 뒤집는 연출을 통해 관객에게도 짜릿한 성장의 카타르시스를 전달합니다.',
        revision_log: JSON.stringify([
          { before: '그림체가 특이하다', after: '2D 코믹스 질감을 3D에 구현', reason: '구체적 근거 보강' },
          { before: '주인공이 멋지다', after: '믿음의 도약 장면의 연출 분석', reason: '장면 근거 추가' },
          { before: '재미있다', after: '매체의 한계를 넓힌 걸작', reason: '비평적 어휘로 수정' }
        ]),
        is_evolved: true,
        is_public: true,
        likes_count: 6,
        spoiler_blur: false,
        author_label: '2학년 3반 김서연',
        created_at: now
      },
      {
        card_id: 'C_DEMO_2',
        user_id: 'U_DEMO_2',
        mission_code: 'SAMHYUN2026',
        title: '고래별',
        genre_type: '웹툰',
        age_rating: '15세이상',
        hp_rating: 160,
        image_url: '',
        skill_1_title: '인어공주 모티프의 변주',
        skill_1_desc: '목소리를 잃은 수아가 바다 대신 독립운동의 소용돌이에 뛰어드는 서사',
        skill_2_title: '수채화풍 빛과 그림자',
        skill_2_desc: '일제강점기의 비극을 서정적인 색채 대비로 담아낸 연출',
        spoiler_shield: true,
        draft_text: '고래별은 인어공주를 바탕으로 한 웹툰인데 슬프고 그림이 예쁘다.',
        final_text: '안데르센의 인어공주를 일제강점기라는 비극적 시대상으로 재해석한 수작입니다. 목소리를 잃은 소녀 수아가 겪는 상실과 연대는 독자에게 깊은 울림을 줍니다.',
        revision_log: '[]',
        is_evolved: false,
        is_public: true,
        likes_count: 3,
        spoiler_blur: false,
        author_label: '2학년 1반 박지민',
        created_at: now
      },
      {
        card_id: 'C_DEMO_3',
        user_id: 'U_DEMO_3',
        mission_code: 'SAMHYUN2026',
        title: '미지의 서울',
        genre_type: '드라마',
        age_rating: '12세이상',
        hp_rating: 150,
        image_url: '',
        skill_1_title: '쌍둥이 자매의 1인 2역',
        skill_1_desc: '서로의 삶을 바꿔 살며 마주하는 내면의 상처와 화해',
        skill_2_title: '현실적인 대사',
        skill_2_desc: '청춘의 불안을 과장 없이 담아낸 담백한 위로',
        spoiler_shield: false,
        draft_text: '미지의 서울은 쌍둥이가 삶을 바꾸는 드라마다.',
        final_text: '서로 다른 환경에서 자란 쌍둥이 자매가 역할을 바꾸며 각자의 상처를 치유해 나가는 과정을 섬세하게 그려낸 작품입니다.',
        revision_log: '[]',
        is_evolved: false,
        is_public: true,
        likes_count: 2,
        spoiler_blur: false,
        author_label: '2학년 2반 이하은',
        created_at: now
      }
    ],
    likes: [],
    comments: [
      {
        comment_id: 'CM_DEMO_1',
        card_id: 'C_DEMO_1',
        user_id: 'U_DEMO_2',
        user_name: '2학년 1반 박지민',
        type: 'feedback',
        star_1: '하프톤 점묘법이라는 구체적인 미술 용어를 써서 설득력이 높아요!',
        star_2: '믿음의 도약 장면 설명을 읽으니 당장 보고 싶어졌어요.',
        wish_1: '어떤 친구들에게 특히 추천하는지 한 줄 더 추가하면 완벽할 것 같아요.',
        created_at: now
      }
    ]
  };
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
  return db;
}

function saveDemoDb(db) {
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
}

async function callGasGet(params) {
  const url = new URL(getGasUrl());
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url.toString());
  return res.json();
}

async function callGasPost(payload) {
  const res = await fetch(getGasUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export const api = {
  async loginOrRegister(payload) {
    if (isLiveMode()) return callGasPost({ action: 'loginOrRegister', ...payload });

    const db = initDemoDb();
    const mission = db.missions.find(m => m.mission_code === payload.mission_code);
    if (!mission) return { success: false, error: '유효하지 않은 미션 코드입니다. (데모: SAMHYUN2026)' };

    let user = db.users.find(u =>
      u.mission_code === payload.mission_code &&
      String(u.grade) === String(payload.grade) &&
      String(u.class) === String(payload.class) &&
      String(u.number) === String(payload.number) &&
      u.name === payload.name
    );

    if (!user) {
      user = {
        user_id: 'U_' + Math.random().toString(36).slice(2, 9),
        ...payload,
        xp: 0,
        badges: '[]',
        created_at: new Date().toISOString()
      };
      db.users.push(user);
      saveDemoDb(db);
    }
    return { success: true, user, mission };
  },

  async teacherRegister(payload) {
    if (isLiveMode()) return callGasPost({ action: 'teacherRegister', ...payload });

    const db = initDemoDb();
    const exists = db.users.find(u => u.role === 'teacher' && u.email === payload.email);
    if (exists) return { success: false, error: '이미 등록된 이메일입니다. 로그인해 주세요.' };

    const missionRes = await this.createMission({
      title: `${payload.school ? payload.school + ' ' : ''}모두의 카드 배틀`,
      target_boss_hp: 3000,
      boss_name: '지루함의 마왕'
    });
    const db2 = initDemoDb();
    const user = {
      user_id: 'T_' + Math.random().toString(36).slice(2, 9),
      mission_code: missionRes.mission.mission_code,
      grade: '0',
      class: '0',
      number: '0',
      name: payload.name,
      role: 'teacher',
      xp: 0,
      badges: '[]',
      school: payload.school || '',
      email: payload.email,
      password: payload.password,
      created_at: new Date().toISOString()
    };
    db2.users.push(user);
    saveDemoDb(db2);
    return { success: true, user, mission: missionRes.mission };
  },

  async teacherLogin(payload) {
    if (isLiveMode()) return callGasPost({ action: 'teacherLogin', ...payload });

    const db = initDemoDb();
    const user = db.users.find(u =>
      u.role === 'teacher' &&
      u.email === payload.email &&
      String(u.password) === String(payload.password)
    );
    if (!user) return { success: false, error: '이메일 또는 비밀번호가 올바르지 않습니다.' };
    const mission = db.missions.find(m => m.mission_code === user.mission_code) || db.missions[0];
    return { success: true, user, mission };
  },

  async getMissionData(missionCode) {
    if (isLiveMode()) return callGasGet({ action: 'getMissionData', mission_code: missionCode });

    const db = initDemoDb();
    const mission = db.missions.find(m => m.mission_code === missionCode);
    if (!mission) return { success: false, error: '미션을 찾을 수 없습니다.' };
    return {
      success: true,
      mission,
      users: db.users.filter(u => u.mission_code === missionCode),
      cards: db.cards.filter(c => c.mission_code === missionCode),
      likes: db.likes,
      comments: db.comments,
      raid: db.raids.find(r => r.mission_code === missionCode) || null
    };
  },

  async createMission(payload) {
    if (isLiveMode()) return callGasPost({ action: 'createMission', ...payload });

    const db = initDemoDb();
    const code = payload.mission_code || ('M' + Math.floor(1000 + Math.random() * 9000));
    const now = new Date().toISOString();
    const mission = {
      mission_code: code,
      title: payload.title || '새 미션',
      target_boss_hp: Number(payload.target_boss_hp) || 3000,
      status: 'active',
      revision_focus_mode: false,
      created_at: now
    };
    const raid = {
      mission_code: code,
      boss_name: payload.boss_name || '지루함의 마왕',
      boss_max_hp: mission.target_boss_hp,
      boss_current_hp: mission.target_boss_hp,
      total_xp: 0,
      updated_at: now
    };
    db.missions.push(mission);
    db.raids.push(raid);
    saveDemoDb(db);
    return { success: true, mission, raid };
  },

  async toggleRevisionMode(missionCode, enabled) {
    if (isLiveMode()) return callGasPost({ action: 'toggleRevisionMode', mission_code: missionCode, revision_focus_mode: enabled });

    const db = initDemoDb();
    const mission = db.missions.find(m => m.mission_code === missionCode);
    if (mission) {
      mission.revision_focus_mode = enabled;
      saveDemoDb(db);
    }
    return { success: true, mission };
  },

  async uploadImage(base64, fileName) {
    if (isLiveMode()) {
      return callGasPost({ action: 'uploadImage', base64, mimeType: 'image/jpeg', fileName });
    }
    // 데모 모드에서는 압축된 Base64를 그대로 반환
    return { success: true, image_url: base64 };
  },

  async saveCard(cardData) {
    if (isLiveMode()) return callGasPost({ action: 'saveCard', ...cardData });

    const db = initDemoDb();
    let xpDelta = 0;
    const idx = db.cards.findIndex(c => c.card_id === cardData.card_id);
    if (idx >= 0) {
      const prev = db.cards[idx];
      if (!prev.is_public && cardData.is_public) xpDelta += 100;
      const prevRev = prev.revision_log ? JSON.parse(prev.revision_log) : [];
      const newRev = cardData.revision_log ? JSON.parse(cardData.revision_log) : [];
      if (prevRev.length < 3 && newRev.length >= 3) xpDelta += 150;
      db.cards[idx] = { ...prev, ...cardData };
    } else {
      cardData.card_id = 'C_' + Math.random().toString(36).slice(2, 9);
      cardData.likes_count = 0;
      cardData.spoiler_blur = false;
      cardData.created_at = new Date().toISOString();
      db.cards.push(cardData);
      xpDelta = cardData.is_public ? 100 : 50;
    }

    if (xpDelta > 0) {
      const user = db.users.find(u => u.user_id === cardData.user_id);
      if (user) user.xp = (Number(user.xp) || 0) + xpDelta;
      const raid = db.raids.find(r => r.mission_code === cardData.mission_code);
      if (raid) {
        raid.total_xp += xpDelta;
        raid.boss_current_hp = Math.max(0, raid.boss_current_hp - xpDelta);
      }
    }
    saveDemoDb(db);
    return { success: true, card: cardData, xpDelta };
  },

  async toggleLike(cardId, userId) {
    if (isLiveMode()) return callGasPost({ action: 'toggleLike', card_id: cardId, user_id: userId });

    const db = initDemoDb();
    const card = db.cards.find(c => c.card_id === cardId);
    if (!card) return { success: false, error: '카드를 찾을 수 없습니다.' };
    const exists = db.likes.find(l => l.card_id === cardId && l.user_id === userId);
    if (exists) return { success: true, alreadyLiked: true, likes_count: card.likes_count };

    db.likes.push({ like_id: 'L_' + Date.now(), card_id: cardId, user_id: userId, created_at: new Date().toISOString() });
    card.likes_count = (Number(card.likes_count) || 0) + 1;
    const user = db.users.find(u => u.user_id === userId);
    if (user) user.xp = (Number(user.xp) || 0) + 20;
    const raid = db.raids.find(r => r.mission_code === card.mission_code);
    if (raid) {
      raid.total_xp += 20;
      raid.boss_current_hp = Math.max(0, raid.boss_current_hp - 20);
    }
    saveDemoDb(db);
    return { success: true, alreadyLiked: false, likes_count: card.likes_count };
  },

  async addComment(payload) {
    if (isLiveMode()) return callGasPost({ action: 'addComment', ...payload });

    const db = initDemoDb();
    const comment = {
      comment_id: 'CM_' + Date.now(),
      ...payload,
      created_at: new Date().toISOString()
    };
    db.comments.push(comment);
    const user = db.users.find(u => u.user_id === payload.user_id);
    if (user) user.xp = (Number(user.xp) || 0) + 50;
    const raid = db.raids.find(r => r.mission_code === payload.mission_code);
    if (raid) {
      raid.total_xp += 50;
      raid.boss_current_hp = Math.max(0, raid.boss_current_hp - 50);
    }
    saveDemoDb(db);
    return { success: true, comment };
  },

  async moderateCard(cardId, updates) {
    if (isLiveMode()) return callGasPost({ action: 'moderateCard', card_id: cardId, ...updates });

    const db = initDemoDb();
    const card = db.cards.find(c => c.card_id === cardId);
    if (card) {
      Object.assign(card, updates);
      saveDemoDb(db);
    }
    return { success: true, card };
  },

  async battleCards(winnerCardId, loserCardId, stealAmount) {
    if (isLiveMode()) {
      return callGasPost({
        action: 'battleCards',
        winner_card_id: winnerCardId,
        loser_card_id: loserCardId,
        steal_amount: stealAmount
      });
    }

    const db = initDemoDb();
    const winner = db.cards.find(c => c.card_id === winnerCardId);
    const loser = db.cards.find(c => c.card_id === loserCardId);
    if (!winner || !loser) return { success: false, error: '카드를 찾을 수 없습니다.' };

    const loserLikes = Number(loser.likes_count) || 0;
    const stolen = Math.min(loserLikes, Math.max(0, Number(stealAmount) || 0));
    if (stolen > 0) {
      loser.likes_count = loserLikes - stolen;
      winner.likes_count = (Number(winner.likes_count) || 0) + stolen;
      saveDemoDb(db);
    }
    return { success: true, stolen, winner_likes: winner.likes_count, loser_likes: loser.likes_count };
  },

  async findStudentName(missionCode, grade, cls, number) {
    if (isLiveMode()) {
      return callGasPost({
        action: 'findStudentName',
        mission_code: missionCode,
        grade,
        class: cls,
        number
      });
    }

    const db = initDemoDb();
    const user = db.users.find(u =>
      u.mission_code === missionCode &&
      u.role !== 'teacher' &&
      String(u.grade) === String(grade) &&
      String(u.class) === String(cls) &&
      String(u.number) === String(number)
    );
    if (!user) return { success: false, error: '해당 학번으로 등록된 학생을 찾을 수 없습니다.' };
    return { success: true, name: user.name };
  },

  async updateUser(payload) {
    if (isLiveMode()) return callGasPost({ action: 'updateUser', ...payload });

    const db = initDemoDb();
    const user = db.users.find(u => u.user_id === payload.user_id);
    if (!user) return { success: false, error: '사용자를 찾을 수 없습니다.' };

    if (user.role === 'teacher') {
      if (payload.school !== undefined) user.school = payload.school;
      if (payload.name !== undefined) user.name = payload.name;
      if (payload.email !== undefined) user.email = payload.email;
      if (payload.password) user.password = payload.password;
    } else {
      if (payload.grade !== undefined) user.grade = payload.grade;
      if (payload.class !== undefined) user.class = payload.class;
      if (payload.number !== undefined) user.number = payload.number;
      if (payload.name !== undefined) user.name = payload.name;

      const myCard = db.cards.find(c => c.user_id === user.user_id);
      if (myCard) {
        myCard.author_label = `${user.grade}학년 ${user.class}반 ${user.name}`;
      }
    }
    saveDemoDb(db);
    return { success: true, user };
  }
};
