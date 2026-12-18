const GENRE_META = {
  '영화': { icon: '🔥', cls: 'type-fire' },
  '웹툰': { icon: '⚡', cls: 'type-electric' },
  '드라마': { icon: '💧', cls: 'type-water' },
  '애니메이션': { icon: '🌿', cls: 'type-grass' }
};

export function getEvolutionTier(card) {
  const likes = Number(card.likes_count) || 0;
  let revisions = [];
  try {
    revisions = typeof card.revision_log === 'string'
      ? JSON.parse(card.revision_log || '[]')
      : (card.revision_log || []);
  } catch {
    revisions = [];
  }

  if (likes >= 5) {
    return { code: 'ultra', label: 'Ultra Rare (ex)', badge: '✨ ex', cls: 'evo-ultra' };
  }
  if (revisions.length >= 3 || card.is_evolved === true || card.is_evolved === 'true') {
    return { code: 'super', label: 'Super Rare (V)', badge: '⚡ V', cls: 'evo-super' };
  }
  if (card.skill_1_title && card.skill_2_title) {
    return { code: 'rare', label: 'Rare (R)', badge: '★ R', cls: 'evo-rare' };
  }
  return { code: 'basic', label: 'Basic', badge: 'Basic', cls: 'evo-basic' };
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createPokemonCardElement(card, { flipOnClick = true, onOpenDetail = null } = {}) {
  const genre = GENRE_META[card.genre_type] || GENRE_META['영화'];
  const evo = getEvolutionTier(card);
  const isBlurred = card.spoiler_blur === true || card.spoiler_blur === 'true';
  const hasShield = card.spoiler_shield === true || card.spoiler_shield === 'true';

  const scene = document.createElement('div');
  scene.className = `pk-card-scene ${evo.cls}`;

  const cardEl = document.createElement('div');
  cardEl.className = `pk-card ${isBlurred ? 'pk-spoiler-blur' : ''}`;

  const artHtml = card.image_url
    ? `<img src="${escapeHtml(card.image_url)}" alt="${escapeHtml(card.title)}" loading="lazy" />`
    : `<div class="pk-art-placeholder">🎨 ${escapeHtml(card.genre_type || '작품')} 이미지</div>`;

  const essayText = card.final_text || card.draft_text || '아직 작성된 비평문이 없습니다.';

  cardEl.innerHTML = `
    <div class="pk-face pk-front ${genre.cls}">
      ${isBlurred ? '<div class="pk-spoiler-warning">⚠️ 스포일러 주의 (블러 처리됨)</div>' : ''}
      <div class="pk-top">
        <div class="pk-title-wrap">
          <span class="pk-genre-tag">${escapeHtml(card.genre_type || '영화')}</span>
          <span class="pk-title">${escapeHtml(card.title || '제목 미입력')}</span>
        </div>
        <span class="pk-hp">HP ${Number(card.hp_rating) || 100} ${genre.icon}</span>
      </div>

      <div class="pk-art-box">
        ${artHtml}
        <span class="pk-evo-chip">${evo.badge}</span>
      </div>

      <div>
        <span class="pk-ability">${hasShield ? '🛡 특성: 스포 방어막 ON' : '⚠️ 스포일러 포함 가능'}</span>
      </div>

      <div class="pk-skills">
        <div class="pk-skill">
          <div class="pk-skill-head">
            <span>⚡ ${escapeHtml(card.skill_1_title || '평가 기준 1')}</span>
            <span>50+</span>
          </div>
          <div class="pk-skill-desc">${escapeHtml(card.skill_1_desc || '근거 장면을 입력하세요.')}</div>
        </div>
        <div class="pk-skill">
          <div class="pk-skill-head">
            <span>🔥 ${escapeHtml(card.skill_2_title || '평가 기준 2')}</span>
            <span>80+</span>
          </div>
          <div class="pk-skill-desc">${escapeHtml(card.skill_2_desc || '근거 장면을 입력하세요.')}</div>
        </div>
      </div>

      <div class="pk-footer">
        <span>Illus. ${escapeHtml(card.author_label || '발굴단원')}</span>
        <span>${escapeHtml(card.age_rating || '전체이용가')} · ❤️ ${Number(card.likes_count) || 0}</span>
      </div>
    </div>

    <div class="pk-face pk-back">
      <div class="pk-back-header">
        <strong>📖 ${escapeHtml(card.title || '비평문')}</strong>
        <span class="pk-evo-chip">${evo.label}</span>
      </div>
      <div class="pk-back-essay">${escapeHtml(essayText)}</div>
      <div class="pk-back-footer">
        <span>Illus. ${escapeHtml(card.author_label || '발굴단원')}</span>
        <span>❤️ ${Number(card.likes_count) || 0}</span>
      </div>
    </div>
  `;

  scene.appendChild(cardEl);

  if (flipOnClick) {
    scene.addEventListener('click', () => {
      cardEl.classList.toggle('is-flipped');
    });
  } else if (onOpenDetail) {
    scene.addEventListener('click', () => onOpenDetail(card));
  }

  // Ultra Rare (ex) 마우스 3D 틸트 효과
  if (evo.code === 'ultra') {
    scene.addEventListener('mousemove', e => {
      const rect = scene.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      cardEl.style.transform = `${cardEl.classList.contains('is-flipped') ? 'rotateY(180deg) ' : ''}rotateX(${-y * 14}deg) rotateY(${x * 14}deg)`;
    });
    scene.addEventListener('mouseleave', () => {
      cardEl.style.transform = cardEl.classList.contains('is-flipped') ? 'rotateY(180deg)' : '';
    });
  }

  return scene;
}
