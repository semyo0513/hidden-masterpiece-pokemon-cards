/**
 * 숨은 명작 발굴단: 포켓몬 카드 스타일 디지털 전시관 - Google Apps Script 백엔드
 * 
 * [설치 방법]
 * 1. Google Sheets 새 문서를 만들고, [확장 프로그램] -> [Apps Script]를 엽니다.
 * 2. 이 코드를 Code.gs에 붙여넣고 저장합니다.
 * 3. 상단 함수 선택에서 `setupSheets`를 선택하고 [실행]하여 6개 시트를 자동 생성합니다.
 * 4. Google Drive에 이미지를 저장할 폴더를 만들고, 폴더 URL의 ID를 아래 DRIVE_FOLDER_ID에 입력합니다.
 * 5. [배포] -> [새 배포] -> 유형: [웹 앱], 액세스 권한: [모든 사용자]로 배포 후 웹 앱 URL을 복사합니다.
 */

const DRIVE_FOLDER_ID = '14fklnvktPX7fUNMkxlIaE8OPdsYFG7Vs'; // 여기에 구글 드라이브 폴더 ID 입력

const SHEETS = {
  MISSIONS: 'Missions',
  USERS: 'Users',
  CARDS: 'Cards',
  LIKES: 'Likes',
  COMMENTS: 'Comments',
  RAID: 'RaidStatus'
};

const HEADERS = {
  Missions: ['mission_code', 'title', 'target_boss_hp', 'status', 'revision_focus_mode', 'created_at'],
  Users: ['user_id', 'mission_code', 'grade', 'class', 'number', 'name', 'role', 'xp', 'badges', 'created_at', 'school', 'email', 'password'],
  Cards: [
    'card_id', 'user_id', 'mission_code', 'title', 'genre_type', 'age_rating',
    'hp_rating', 'image_url', 'skill_1_title', 'skill_1_desc', 'skill_2_title', 'skill_2_desc',
    'spoiler_shield', 'draft_text', 'final_text', 'revision_log', 'is_evolved', 'is_public',
    'likes_count', 'spoiler_blur', 'author_label', 'created_at'
  ],
  Likes: ['like_id', 'card_id', 'user_id', 'created_at'],
  Comments: ['comment_id', 'card_id', 'user_id', 'user_name', 'type', 'star_1', 'star_2', 'wish_1', 'created_at'],
  RaidStatus: ['mission_code', 'boss_name', 'boss_max_hp', 'boss_current_hp', 'total_xp', 'updated_at']
};

/**
 * 최초 1회 실행: 6개 시트 및 헤더 자동 생성
 */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(HEADERS).forEach(sheetName => {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      sheet.appendRow(HEADERS[sheetName]);
      sheet.getRange(1, 1, 1, HEADERS[sheetName].length).setFontWeight('bold').setBackground('#f3f4f6');
    }
  });
}

function doGet(e) {
  const action = e.parameter.action;
  try {
    switch (action) {
      case 'getMissionData':
        return jsonResponse(getMissionData(e.parameter.mission_code));
      default:
        return jsonResponse({ success: false, error: 'Unknown action: ' + action });
    }
  } catch (err) {
    return jsonResponse({ success: false, error: err.toString() });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000); // 동시성 제어 (최대 10초 대기)
    const body = JSON.parse(e.postData.contents);
    const action = body.action;

    switch (action) {
      case 'loginOrRegister':
        return jsonResponse(loginOrRegister(body));
      case 'teacherRegister':
        return jsonResponse(teacherRegister(body));
      case 'teacherLogin':
        return jsonResponse(teacherLogin(body));
      case 'createMission':
        return jsonResponse(createMission(body));
      case 'toggleRevisionMode':
        return jsonResponse(toggleRevisionMode(body));
      case 'saveCard':
        return jsonResponse(saveCard(body));
      case 'uploadImage':
        return jsonResponse(uploadImageToDrive(body));
      case 'toggleLike':
        return jsonResponse(toggleLike(body));
      case 'addComment':
        return jsonResponse(addComment(body));
      case 'moderateCard':
        return jsonResponse(moderateCard(body));
      case 'battleCards':
        return jsonResponse(battleCards(body));
      case 'findStudentName':
        return jsonResponse(findStudentName(body));
      case 'updateUser':
        return jsonResponse(updateUser(body));
      default:
        return jsonResponse({ success: false, error: 'Unknown action: ' + action });
    }
  } catch (err) {
    return jsonResponse({ success: false, error: err.toString() });
  } finally {
    lock.releaseLock();
  }
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheetObjects(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  const headers = data[0];
  return data.slice(1).map((row, idx) => {
    const obj = { _rowIndex: idx + 2 };
    headers.forEach((h, i) => {
      obj[h] = row[i];
    });
    return obj;
  });
}

function appendObject(sheetName, obj) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  const headers = HEADERS[sheetName];
  const row = headers.map(h => obj[h] !== undefined ? obj[h] : '');
  sheet.appendRow(row);
}

function updateRowByIndex(sheetName, rowIndex, obj) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  const headers = HEADERS[sheetName];
  const row = headers.map(h => obj[h] !== undefined ? obj[h] : '');
  sheet.getRange(rowIndex, 1, 1, headers.length).setValues([row]);
}

function getMissionData(missionCode) {
  const missions = getSheetObjects(SHEETS.MISSIONS);
  const mission = missions.find(m => m.mission_code === missionCode);
  if (!mission) return { success: false, error: '존재하지 않는 미션 코드입니다.' };

  const users = getSheetObjects(SHEETS.USERS).filter(u => u.mission_code === missionCode);
  const cards = getSheetObjects(SHEETS.CARDS).filter(c => c.mission_code === missionCode);
  const likes = getSheetObjects(SHEETS.LIKES);
  const comments = getSheetObjects(SHEETS.COMMENTS);
  const raid = getSheetObjects(SHEETS.RAID).find(r => r.mission_code === missionCode) || null;

  return {
    success: true,
    mission,
    users,
    cards,
    likes,
    comments,
    raid
  };
}

function createMission(body) {
  const code = body.mission_code || ('M' + Math.floor(1000 + Math.random() * 9000));
  const now = new Date().toISOString();
  const mission = {
    mission_code: code,
    title: body.title || '숨은 명작 발굴단',
    target_boss_hp: Number(body.target_boss_hp) || 3000,
    status: 'active',
    revision_focus_mode: false,
    created_at: now
  };
  appendObject(SHEETS.MISSIONS, mission);

  const raid = {
    mission_code: code,
    boss_name: body.boss_name || '지루함의 마왕',
    boss_max_hp: mission.target_boss_hp,
    boss_current_hp: mission.target_boss_hp,
    total_xp: 0,
    updated_at: now
  };
  appendObject(SHEETS.RAID, raid);

  return { success: true, mission, raid };
}

function loginOrRegister(body) {
  const missions = getSheetObjects(SHEETS.MISSIONS);
  const mission = missions.find(m => m.mission_code === body.mission_code);
  if (!mission) return { success: false, error: '유효하지 않은 미션 코드입니다.' };

  const users = getSheetObjects(SHEETS.USERS);
  let user = users.find(u =>
    u.mission_code === body.mission_code &&
    String(u.grade) === String(body.grade) &&
    String(u.class) === String(body.class) &&
    String(u.number) === String(body.number) &&
    u.name === body.name
  );

  if (!user) {
    user = {
      user_id: 'U_' + Utilities.getUuid().slice(0, 8),
      mission_code: body.mission_code,
      grade: body.grade,
      class: body.class,
      number: body.number,
      name: body.name,
      role: body.role || 'student',
      xp: 0,
      badges: '[]',
      created_at: new Date().toISOString()
    };
    appendObject(SHEETS.USERS, user);
  }
  return { success: true, user, mission };
}

function teacherRegister(body) {
  const users = getSheetObjects(SHEETS.USERS);
  const exists = users.find(u => u.role === 'teacher' && u.email === body.email);
  if (exists) {
    return { success: false, error: '이미 등록된 이메일입니다. 로그인해 주세요.' };
  }

  const missionRes = createMission({
    title: (body.school ? body.school + ' ' : '') + '모두의 카드 배틀',
    target_boss_hp: 3000,
    boss_name: '지루함의 마왕'
  });

  const user = {
    user_id: 'T_' + Utilities.getUuid().slice(0, 8),
    mission_code: missionRes.mission.mission_code,
    grade: 0,
    class: 0,
    number: 0,
    name: body.name,
    role: 'teacher',
    xp: 0,
    badges: '[]',
    school: body.school || '',
    email: body.email,
    password: body.password,
    created_at: new Date().toISOString()
  };
  appendObject(SHEETS.USERS, user);

  return { success: true, user, mission: missionRes.mission };
}

function teacherLogin(body) {
  const users = getSheetObjects(SHEETS.USERS);
  const user = users.find(u =>
    u.role === 'teacher' &&
    u.email === body.email &&
    String(u.password) === String(body.password)
  );
  if (!user) {
    return { success: false, error: '이메일 또는 비밀번호가 올바르지 않습니다.' };
  }

  const missions = getSheetObjects(SHEETS.MISSIONS);
  let mission = missions.find(m => m.mission_code === user.mission_code);
  if (!mission) {
    const missionRes = createMission({
      mission_code: user.mission_code,
      title: (user.school ? user.school + ' ' : '') + '모두의 카드 배틀',
      target_boss_hp: 3000,
      boss_name: '지루함의 마왕'
    });
    mission = missionRes.mission;
  }

  return { success: true, user, mission };
}

function toggleRevisionMode(body) {
  const missions = getSheetObjects(SHEETS.MISSIONS);
  const mission = missions.find(m => m.mission_code === body.mission_code);
  if (!mission) return { success: false, error: '미션을 찾을 수 없습니다.' };
  mission.revision_focus_mode = Boolean(body.revision_focus_mode);
  updateRowByIndex(SHEETS.MISSIONS, mission._rowIndex, mission);
  return { success: true, mission };
}

function saveCard(body) {
  const cards = getSheetObjects(SHEETS.CARDS);
  const existing = cards.find(c => c.card_id === body.card_id);
  const now = new Date().toISOString();
  let xpDelta = 0;

  if (existing) {
    const wasPublic = existing.is_public === true || existing.is_public === 'true';
    const isNowPublic = body.is_public === true || body.is_public === 'true';
    if (!wasPublic && isNowPublic) xpDelta += 100;

    const prevRev = existing.revision_log ? JSON.parse(existing.revision_log) : [];
    const newRev = body.revision_log ? JSON.parse(body.revision_log) : [];
    if (prevRev.length < 3 && newRev.length >= 3) xpDelta += 150;

    const updated = Object.assign({}, existing, body);
    updateRowByIndex(SHEETS.CARDS, existing._rowIndex, updated);
    if (xpDelta > 0) addXpAndDamageBoss(body.mission_code, body.user_id, xpDelta);
    return { success: true, card: updated, xpDelta };
  } else {
    const newCard = Object.assign({}, body, {
      card_id: 'C_' + Utilities.getUuid().slice(0, 8),
      likes_count: 0,
      spoiler_blur: false,
      created_at: now
    });
    appendObject(SHEETS.CARDS, newCard);
    xpDelta = newCard.is_public ? 100 : 50;
    addXpAndDamageBoss(body.mission_code, body.user_id, xpDelta);
    return { success: true, card: newCard, xpDelta };
  }
}

function uploadImageToDrive(body) {
  if (!DRIVE_FOLDER_ID || DRIVE_FOLDER_ID === 'YOUR_GOOGLE_DRIVE_FOLDER_ID') {
    return { success: false, error: 'GAS에 DRIVE_FOLDER_ID가 설정되지 않았습니다.' };
  }
  const base64Data = body.base64.split(',')[1] || body.base64;
  const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), body.mimeType || 'image/jpeg', body.fileName || 'card_image.jpg');
  const folder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  const imageUrl = 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w800';
  return { success: true, image_url: imageUrl };
}

function toggleLike(body) {
  const likes = getSheetObjects(SHEETS.LIKES);
  const existing = likes.find(l => l.card_id === body.card_id && l.user_id === body.user_id);
  const cards = getSheetObjects(SHEETS.CARDS);
  const card = cards.find(c => c.card_id === body.card_id);
  if (!card) return { success: false, error: '카드를 찾을 수 없습니다.' };

  if (existing) {
    return { success: true, alreadyLiked: true, likes_count: Number(card.likes_count) || 0 };
  }

  const newLike = {
    like_id: 'L_' + Utilities.getUuid().slice(0, 8),
    card_id: body.card_id,
    user_id: body.user_id,
    created_at: new Date().toISOString()
  };
  appendObject(SHEETS.LIKES, newLike);

  card.likes_count = (Number(card.likes_count) || 0) + 1;
  updateRowByIndex(SHEETS.CARDS, card._rowIndex, card);
  addXpAndDamageBoss(card.mission_code, body.user_id, 20);

  return { success: true, alreadyLiked: false, likes_count: card.likes_count };
}

function addComment(body) {
  const comment = {
    comment_id: 'CM_' + Utilities.getUuid().slice(0, 8),
    card_id: body.card_id,
    user_id: body.user_id,
    user_name: body.user_name,
    type: body.type || 'feedback',
    star_1: body.star_1 || '',
    star_2: body.star_2 || '',
    wish_1: body.wish_1 || '',
    created_at: new Date().toISOString()
  };
  appendObject(SHEETS.COMMENTS, comment);
  addXpAndDamageBoss(body.mission_code, body.user_id, 50);
  return { success: true, comment };
}

function moderateCard(body) {
  const cards = getSheetObjects(SHEETS.CARDS);
  const card = cards.find(c => c.card_id === body.card_id);
  if (!card) return { success: false, error: '카드를 찾을 수 없습니다.' };
  if (body.is_public !== undefined) card.is_public = body.is_public;
  if (body.spoiler_blur !== undefined) card.spoiler_blur = body.spoiler_blur;
  updateRowByIndex(SHEETS.CARDS, card._rowIndex, card);
  return { success: true, card };
}

function battleCards(body) {
  const cards = getSheetObjects(SHEETS.CARDS);
  const winner = cards.find(c => c.card_id === body.winner_card_id);
  const loser = cards.find(c => c.card_id === body.loser_card_id);
  if (!winner || !loser) return { success: false, error: '배틀할 카드를 찾을 수 없습니다.' };

  const loserLikes = Number(loser.likes_count) || 0;
  const steal = Math.min(loserLikes, Math.max(0, Number(body.steal_amount) || 0));

  if (steal > 0) {
    loser.likes_count = loserLikes - steal;
    winner.likes_count = (Number(winner.likes_count) || 0) + steal;
    updateRowByIndex(SHEETS.CARDS, loser._rowIndex, loser);
    updateRowByIndex(SHEETS.CARDS, winner._rowIndex, winner);
  }
  return { success: true, stolen: steal, winner_likes: winner.likes_count, loser_likes: loser.likes_count };
}

function findStudentName(body) {
  const users = getSheetObjects(SHEETS.USERS);
  const user = users.find(u =>
    u.mission_code === body.mission_code &&
    u.role !== 'teacher' &&
    String(u.grade) === String(body.grade) &&
    String(u.class) === String(body.class) &&
    String(u.number) === String(body.number)
  );
  if (!user) return { success: false, error: '해당 학번으로 등록된 학생을 찾을 수 없습니다.' };
  return { success: true, name: user.name };
}

function updateUser(body) {
  const users = getSheetObjects(SHEETS.USERS);
  const user = users.find(u => u.user_id === body.user_id);
  if (!user) return { success: false, error: '사용자를 찾을 수 없습니다.' };

  if (user.role === 'teacher') {
    if (body.school !== undefined) user.school = body.school;
    if (body.name !== undefined) user.name = body.name;
    if (body.email !== undefined) user.email = body.email;
    if (body.password) user.password = body.password;
  } else {
    if (body.grade !== undefined) user.grade = body.grade;
    if (body.class !== undefined) user.class = body.class;
    if (body.number !== undefined) user.number = body.number;
    if (body.name !== undefined) user.name = body.name;

    const cards = getSheetObjects(SHEETS.CARDS);
    const myCard = cards.find(c => c.user_id === user.user_id);
    if (myCard) {
      myCard.author_label = `${user.grade}학년 ${user.class}반 ${user.name}`;
      updateRowByIndex(SHEETS.CARDS, myCard._rowIndex, myCard);
    }
  }

  updateRowByIndex(SHEETS.USERS, user._rowIndex, user);
  return { success: true, user };
}

function addXpAndDamageBoss(missionCode, userId, amount) {
  const users = getSheetObjects(SHEETS.USERS);
  const user = users.find(u => u.user_id === userId);
  if (user) {
    user.xp = (Number(user.xp) || 0) + amount;
    updateRowByIndex(SHEETS.USERS, user._rowIndex, user);
  }

  const raids = getSheetObjects(SHEETS.RAID);
  const raid = raids.find(r => r.mission_code === missionCode);
  if (raid) {
    raid.total_xp = (Number(raid.total_xp) || 0) + amount;
    raid.boss_current_hp = Math.max(0, (Number(raid.boss_current_hp) || 0) - amount);
    raid.updated_at = new Date().toISOString();
    updateRowByIndex(SHEETS.RAID, raid._rowIndex, raid);
  }
}
