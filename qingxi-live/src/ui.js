// HUD、直按瞬发招式栏、江湖行记与市井 NPC 对话

import { HOTBAR_DEFS } from './combat.js';

const SLOT_ICONS = {
  sword: `<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="#241e18" stroke-width="1.8" stroke-linecap="round"><path d="M5 23 L10 18 M8 15 L13 20 M11 17 L23 5 L21 3 L9 15" fill="#dfe6e8"/></svg>`,
  dart: `<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="#241e18" stroke-width="1.6"><path d="M5 19 L17 7 L14 14 Z" fill="#dce3e5"/><path d="M11 23 L23 11 L20 18 Z" fill="#dce3e5"/></svg>`,
  sweep: `<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="#241e18" stroke-width="2.6" stroke-linecap="round"><path d="M5 21 A14 14 0 0 1 22 7"/><path d="M9 22 A11 11 0 0 1 23 11" stroke="#b23228" stroke-width="1.5"/></svg>`,
  dash: `<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="#2f7e7c" stroke-width="2" stroke-linecap="round"><path d="M5 18 Q13 18 22 9"/><path d="M7 12 Q14 12 20 6"/><path d="M10 22 Q16 21 23 15"/></svg>`,
  gourd: `<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="#3a2617" stroke-width="1.7"><circle cx="14" cy="18" r="6" fill="#d8a24a"/><circle cx="14" cy="9.5" r="3.6" fill="#d8a24a"/><path d="M12 5 L16 5 M11 13 L17 13" stroke="#b23228" stroke-width="2"/></svg>`,
  caltrop: `<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="#241e18" stroke-width="1.8" stroke-linecap="round"><path d="M14 5 L14 23 M6 19 L22 9 M6 9 L22 19"/><circle cx="14" cy="14" r="2.2" fill="#463e37"/></svg>`,
};

const WEATHER_LABELS = { autumn: '秋阳', rain: '夜雨', mist: '江雾' };
const SWORD_NAMES = ['凡铁', '精钢', '青霜'];

export class WuxiaUI {
  constructor(state, audio, callbacks) {
    this.state = state;
    this.audio = audio;
    this.callbacks = callbacks;

    this.elHpFill = document.getElementById('hp-fill');
    this.elQiFill = document.getElementById('qi-fill');
    this.elHpText = document.getElementById('hp-text');
    this.elQiText = document.getElementById('qi-text');
    this.elSilver = document.getElementById('silver-val');
    this.elHerb = document.getElementById('herb-val');
    this.elDart = document.getElementById('dart-val');
    this.elSword = document.getElementById('sword-tier');
    this.elWeatherBtn = document.getElementById('btn-weather');
    this.elBgmBtn = document.getElementById('btn-bgm');
    this.elRegionName = document.getElementById('region-name');
    this.elBanner = document.getElementById('region-banner');
    this.elBannerTitle = document.getElementById('region-banner-title');
    this.elBannerSub = document.getElementById('region-banner-sub');
    this.elQuestList = document.getElementById('quest-list');
    this.elRepSeal = document.getElementById('reputation-seal');
    this.elHotbar = document.getElementById('hotbar');
    this.elSlotLabel = document.getElementById('active-slot-label');
    this.elInteract = document.getElementById('interact-prompt');
    this.elInteractText = document.getElementById('interact-text');
    this.elEscortHud = document.getElementById('escort-hud');
    this.elEscortFill = document.getElementById('escort-hp-fill');
    this.elEscortPct = document.getElementById('escort-progress-text');
    this.elDialogue = document.getElementById('dialogue-box');
    this.elDlgSpeaker = document.getElementById('dialogue-speaker');
    this.elDlgRole = document.getElementById('dialogue-role');
    this.elDlgText = document.getElementById('dialogue-text');
    this.elDlgActions = document.getElementById('dialogue-actions');
    this.elToast = document.getElementById('toast-container');

    this.slotEls = [];
    this.bannerTimer = null;
    this._cache = {};
    this._buildHotbar();
    this._bindButtons();
  }

  _buildHotbar() {
    this.elHotbar.innerHTML = '';
    this.slotEls = HOTBAR_DEFS.map((def, idx) => {
      const div = document.createElement('div');
      div.className = 'hotbar-slot';
      div.title = def.title;
      div.innerHTML = `
        <span class="slot-num">${def.keyLabel}</span>
        ${SLOT_ICONS[def.id]}
        <span class="slot-name">${def.name}</span>
        <span class="slot-count"></span>
        <div class="slot-cd"></div>
      `;
      div.addEventListener('mouseenter', () => this.showSlotHint(idx));
      div.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onCastSlot?.(idx);
      });
      this.elHotbar.appendChild(div);
      return {
        root: div,
        count: div.querySelector('.slot-count'),
        cd: div.querySelector('.slot-cd'),
        name: div.querySelector('.slot-name'),
      };
    });
    this.showSlotHint(0);
  }

  _bindButtons() {
    this.elWeatherBtn.addEventListener('click', () => this.callbacks.onCycleWeather());
    this.elBgmBtn.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.elBgmBtn.textContent = muted ? '乐关' : '乐开';
    });
    document.getElementById('btn-help').addEventListener('click', () => {
      document.getElementById('help-modal').classList.toggle('hidden');
    });
    document.getElementById('help-close-btn').addEventListener('click', () => {
      document.getElementById('help-modal').classList.add('hidden');
    });
    document.getElementById('dialogue-close').addEventListener('click', () => this.closeDialogue());
  }

  showSlotHint(idx) {
    const p = this.state.player;
    const def = HOTBAR_DEFS[Math.max(0, Math.min(HOTBAR_DEFS.length - 1, idx))];
    this.elSlotLabel.textContent =
      idx === 2 && p.swordSkillUpgraded
        ? '按 2 瞬发：青溪剑舞，消耗内息打出周身双弧干墨斩！'
        : def.title;
  }

  showRegionBanner(region) {
    this.elRegionName.textContent = region.name;
    this.elBannerTitle.textContent = region.name;
    this.elBannerSub.textContent = region.sub;
    this.elBanner.classList.remove('hidden');
    this.elBanner.style.opacity = '1';
    if (this.bannerTimer) clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => {
      this.elBanner.style.opacity = '0';
      setTimeout(() => this.elBanner.classList.add('hidden'), 460);
    }, 2200);
  }

  showToast(msg) {
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = msg;
    this.elToast.appendChild(div);
    setTimeout(() => div.remove(), 2650);
  }

  setInteractPrompt(text) {
    if (this._cache.interact === text) return;
    this._cache.interact = text;
    if (!text) {
      this.elInteract.classList.add('hidden');
      return;
    }
    this.elInteractText.textContent = text;
    this.elInteract.classList.remove('hidden');
  }

  openNpcDialogue(npc) {
    const p = this.state.player;
    const q = this.state.quests;
    this.state.dialogueOpen = true;
    this.elDialogue.classList.remove('hidden');
    this.elSlotLabel.classList.add('hidden');
    this.elDlgSpeaker.textContent = npc.name;
    this.elDlgRole.textContent = npc.role;
    this.elDlgActions.innerHTML = '';

    const addBtn = (label, onClick, primary = false) => {
      const btn = document.createElement('button');
      btn.className = 'dialogue-btn' + (primary ? ' primary' : '');
      btn.textContent = label;
      btn.addEventListener('click', () => {
        onClick();
        this.update();
      });
      this.elDlgActions.appendChild(btn);
    };

    if (npc.id === 'innkeeper') {
      this.elDlgText.textContent =
        '沈少侠请坐！昨夜赤沙寨的贼人又在石拱桥东头劫道，听竹林里还藏着暗弓。出门前不妨满上一壶杏花酿，气血舒畅了再过江！';
      addBtn(
        '歇脚饮酒（回满气血与酒葫芦 · 10两）',
        () => {
          if (p.silver < 10) return this.showToast('银两不足 10 两');
          p.silver -= 10;
          p.hp = p.maxHp;
          p.qi = p.maxQi;
          p.gourdCharges = p.maxGourd;
          this.audio.playDrink();
          this.showToast('饮罢杏花酿，气血与酒葫芦已尽数补满！');
          this.closeDialogue();
        },
        true
      );
      addBtn('打听赤沙寨弱点', () => {
        this.elDlgText.textContent =
          '嘘——赤沙寨双哨塔西门守得严，但南面木栅栏被山洪冲开了一道缺口，从回春谷北上还能绕后奇袭雷震天！';
      });
    } else if (npc.id === 'apothecary') {
      this.elDlgText.textContent =
        '听竹林和回春谷生有上好灵药。少侠若采得青溪草与竹心莲，可卖给老夫换银两，也能留 3 株拿去回春谷向苏女医讨教剑诀。';
      addBtn(
        `出售全部草药（当前 ${p.herbs} 株，每株 15 两）`,
        () => {
          if (p.herbs <= 0) return this.showToast('行囊中尚无草药，可过桥进听竹林采集');
          const gain = p.herbs * 15;
          p.silver += gain;
          p.herbs = 0;
          this.audio.playPickup();
          this.showToast(`售出草药，得银两 +${gain}`);
          this.closeDialogue();
        },
        true
      );
      addBtn('抓副金创药（回满气血 · 12两）', () => {
        if (p.silver < 12) return this.showToast('银两不足');
        p.silver -= 12;
        p.hp = p.maxHp;
        this.audio.playDrink();
        this.showToast('敷上金创药，伤势痊愈！');
        this.closeDialogue();
      });
    } else if (npc.id === 'blacksmith') {
      const nextCost = p.swordTier === 0 ? 45 : p.swordTier === 1 ? 95 : 0;
      const nextName = p.swordTier === 0 ? '精钢直剑（威力大增）' : p.swordTier === 1 ? '青霜名剑（锋芒绝伦）' : '';
      this.elDlgText.textContent =
        p.swordTier < 2
          ? `沈少侠这口剑该淬火了！备齐银两，老陈替你重铸【${nextName}】，柳叶飞镖和铁蒺藜也管够。`
          : '这口青霜剑已是老陈毕生得意之作！暗器用完了尽管来补。';
      if (p.swordTier < 2) {
        addBtn(
          `淬火重铸：${nextName}（${nextCost}两）`,
          () => {
            if (p.silver < nextCost) return this.showToast(`银两不足，还差 ${nextCost - p.silver} 两`);
            p.silver -= nextCost;
            p.swordTier += 1;
            this.audio.playParry();
            this.showToast(`锻剑功成！获得【${SWORD_NAMES[p.swordTier]}直剑】！`);
            this.closeDialogue();
          },
          true
        );
      }
      addBtn('补充柳叶飞镖 ×12（15两）', () => {
        if (p.silver < 15) return this.showToast('银两不足');
        p.silver -= 15;
        p.darts += 12;
        this.audio.playPickup();
        this.showToast('柳叶飞镖 +12');
      });
      addBtn('补充铁蒺藜 ×4（12两）', () => {
        if (p.silver < 12) return this.showToast('银两不足');
        p.silver -= 12;
        p.caltrops += 4;
        this.audio.playPickup();
        this.showToast('铁蒺藜 +4');
      });
    } else if (npc.id === 'escort_master') {
      if (q.escortDone) {
        this.elDlgText.textContent =
          '沈少侠好身手！药镖已安稳送到苏女医手里。若能再挑了东北赤沙寨的雷震天，青溪渡便可彻底太平！';
      } else if (this.state.escort && this.state.escort.active) {
        this.elDlgText.textContent = '药镖车已启程！请少侠贴身护送穿过石拱桥与听竹林，直抵东南回春谷草庐。';
      } else {
        this.elDlgText.textContent =
          '少侠来得正好！这车救命药材急需送往东南方的【回春谷】，奈何赤沙寨贼人封了青溪石桥。若少侠愿护镖同行，镖局奉上 90 两酬银！';
        addBtn(
          '接下护镖委托（立即发车）',
          () => {
            this.callbacks.onStartEscort();
            this.closeDialogue();
          },
          true
        );
      }
    } else if (npc.id === 'town_guard') {
      this.elDlgText.textContent =
        '青溪镇界内有我等护院把守，赤沙贼寇不敢追进镇来。少侠若在桥东力战不敌，按右键或空格踩轻功撤回石桥西头便是！';
    } else if (npc.id === 'physician') {
      this.elDlgText.textContent = q.herbQuestDone
        ? '多谢沈少侠相助！谷中草药已足，少侠在外若负伤，随时回草庐免费调息，酒葫芦我也替你添满。'
        : `少侠一路辛苦。听竹林生有灵药，若能采来 3 株草药（当前 ${p.herbs}/3），我愿免费为你调息，并将家传【青溪剑舞】诀窍相授！`;
      addBtn(
        '免费疗伤调息（回满血气与酒葫芦）',
        () => {
          p.hp = p.maxHp;
          p.qi = p.maxQi;
          p.gourdCharges = p.maxGourd;
          this.audio.playDrink();
          this.showToast('苏女医施针调息，气血内息尽复！');
        },
        true
      );
      if (!q.herbQuestDone) {
        addBtn('交付 3 株草药 · 领悟【青溪剑舞】', () => {
          if (p.herbs < 3) return this.showToast(`草药不足，还差 ${3 - p.herbs} 株（去听竹林采集）`);
          p.herbs -= 3;
          q.herbQuestDone = true;
          p.swordSkillUpgraded = true;
          this.slotEls[2].name.textContent = '剑舞';
          this.audio.playLearn();
          this.showToast('习得绝学【青溪剑舞】！按 2 键直接打出周身双弧干墨斩！');
          this.showSlotHint(2);
          this.closeDialogue();
        });
      }
    } else if (npc.id === 'scholar') {
      this.elDlgText.textContent =
        '“秋水连天青溪渡，一剑横江竹影寒。”少侠好气度！听说回春谷飞瀑旁藏着一只旧剑匣，有缘人方能寻得。';
    } else if (npc.id === 'granny') {
      this.elDlgText.textContent =
        '孩子过桥可得小心些！那群赤沙寨的贼人专爱抢药车，还好咱们镇南头有座木栈桥，也能绕去回春谷哩。';
    }

    addBtn('告辞', () => this.closeDialogue());
  }

  closeDialogue() {
    this.state.dialogueOpen = false;
    this.elDialogue.classList.add('hidden');
    this.elSlotLabel.classList.remove('hidden');
  }

  update() {
    // 脏检查缓存：仅在数值实际变化时才操作 DOM，彻底消除每帧 60 次 DOM 重绘卡顿！
    const p = this.state.player;
    const q = this.state.quests;
    const c = this._cache;

    const hpStr = `${Math.ceil(p.hp)}/${p.maxHp}`;
    if (c.hp !== hpStr) {
      c.hp = hpStr;
      this.elHpFill.style.width = `${Math.max(0, (p.hp / p.maxHp) * 100)}%`;
      this.elHpText.textContent = hpStr;
    }
    const qiInt = Math.floor(p.qi);
    const qiStr = `${qiInt}/${p.maxQi}`;
    if (c.qi !== qiStr) {
      c.qi = qiStr;
      this.elQiFill.style.width = `${Math.max(0, (p.qi / p.maxQi) * 100)}%`;
      this.elQiText.textContent = qiStr;
    }

    if (c.silver !== p.silver) {
      c.silver = p.silver;
      this.elSilver.textContent = p.silver;
    }
    if (c.herbs !== p.herbs) {
      c.herbs = p.herbs;
      this.elHerb.textContent = p.herbs;
    }
    if (c.darts !== p.darts) {
      c.darts = p.darts;
      this.elDart.textContent = p.darts;
      this.slotEls[1].count.textContent = p.darts;
    }
    if (c.swordTier !== p.swordTier) {
      c.swordTier = p.swordTier;
      this.elSword.textContent = SWORD_NAMES[p.swordTier];
    }
    if (c.weather !== this.state.weather) {
      c.weather = this.state.weather;
      this.elWeatherBtn.textContent = WEATHER_LABELS[this.state.weather];
    }

    const gourdStr = `${p.gourdCharges}/${p.maxGourd}`;
    if (c.gourd !== gourdStr) {
      c.gourd = gourdStr;
      this.slotEls[4].count.textContent = gourdStr;
    }
    if (c.caltrops !== p.caltrops) {
      c.caltrops = p.caltrops;
      this.slotEls[5].count.textContent = p.caltrops;
    }

    for (let i = 0; i < HOTBAR_DEFS.length; i++) {
      const pct = Math.round(Math.min(1, p.cooldowns[i] / HOTBAR_DEFS[i].cd) * 100);
      const ck = `cd_${i}`;
      if (c[ck] !== pct) {
        c[ck] = pct;
        this.slotEls[i].cd.style.height = `${pct}%`;
      }
      const isAct = p.lastCastFlash > 0 && p.lastCastSlot === i;
      const ak = `act_${i}`;
      if (c[ak] !== isAct) {
        c[ak] = isAct;
        this.slotEls[i].root.classList.toggle('active', isAct);
      }
    }

    const escActive = Boolean(this.state.escort && this.state.escort.active);
    if (c.escActive !== escActive) {
      c.escActive = escActive;
      this.elEscortHud.classList.toggle('hidden', !escActive);
    }
    if (escActive) {
      const escKey = `${this.state.escort.hp}_${this.state.escort.progress}`;
      if (c.escKey !== escKey) {
        c.escKey = escKey;
        this.elEscortFill.style.width = `${(this.state.escort.hp / this.state.escort.maxHp) * 100}%`;
        this.elEscortPct.textContent = `路程 ${this.state.escort.progress}%`;
      }
    }

    const questKey = `${q.herbQuestDone}_${q.escortDone}_${q.bossDefeated}_${Math.min(3, p.herbs)}`;
    if (c.questKey !== questKey) {
      c.questKey = questKey;
      const doneCount = (q.escortDone ? 1 : 0) + (q.herbQuestDone ? 1 : 0) + (q.bossDefeated ? 1 : 0);
      this.elRepSeal.textContent = doneCount >= 3 ? '青溪剑侠' : doneCount === 2 ? '名动渡口' : doneCount === 1 ? '重诺游侠' : '初入江湖';
      this.elQuestList.innerHTML = `
        <li class="${q.herbQuestDone ? 'done' : ''}">· 听竹采药：采3株交回春谷苏女医（${Math.min(3, p.herbs)}/3）</li>
        <li class="${q.escortDone ? 'done' : ''}">· 青溪护镖：威远镖局接镖护送至回春谷</li>
        <li class="${q.bossDefeated ? 'done' : ''}">· 剿灭赤沙：闯东北赤沙寨斩匪首雷震天</li>
      `;
    }
  }
}
