export const REMEDIES = {
  pill: { name:'金创药', glyph:'药', need:{ sanqi:1 }, price:6, heal:70, color:[.55,.85,.5], desc:'恢复 70 点气血，去除中毒与灼烧。' },
  pill2: { name:'续断膏', glyph:'续', need:{ xuduan:1, gusuibu:1 }, price:18, heal:160, lv:5, color:[.9,.62,.36], desc:'恢复 160 点气血，去除中毒与灼烧。' },
  pill3: { name:'九花玉露丸', glyph:'玉', need:{ rendong:2, huangjing:1, fuling:1 }, price:45, heal:320, lv:10, color:[.72,.86,1], desc:'恢复 320 点气血，去除中毒与灼烧。' },
  breath: { name:'回气散', glyph:'气', need:{ gancao:1 }, price:8, qi:.55, color:[.52,.85,1], desc:'恢复五成半内力。' },
  clear: { name:'解毒丹', glyph:'清', need:{ rendong:1, gancao:1 }, price:10, life:12, color:[.4,.94,.77], desc:'解毒、散寒、灭火，十二息内不受这三种伤害。' },
  iron: { name:'铁骨膏', glyph:'骨', need:{ xuduan:1, gusuibu:1, zirantong:1 }, price:18, life:14, reduce:.32, advanced:true, color:[.91,.76,.42], desc:'十四息内少受三成二伤害，轻重招命中都不打断动作。' },
  oil: { name:'火油', glyph:'火', need:{ shizhi:2 }, price:16, life:18, advanced:true, color:[1,.48,.22], desc:'十八息内，用普通连招击中敌人可引燃。' },
};
export const MEDICINE_RULE={ cooldown:8, action:.36, wind:.19, walk:.28, regrow:150, drop:.05 };
/** 疗伤药从小到大。回复的是固定数值，气血厚了要换更好的药 */
export const HEALS=Object.keys(REMEDIES).filter(id=>REMEDIES[id].heal);
export const readyRecipe=(s,id)=>!!REMEDIES[id] && s.lv>=(REMEDIES[id].lv || 0) && (!REMEDIES[id].advanced || !!s.side?.dregs?.done);
export const stock=(s,id)=>id==='pill'?s.pill:(s.meds?.[id] || 0);
/** 喝哪一档：够补上所缺气血的最小一档；都不够就用手里最好的 */
export const pickHeal=(s,lost=0)=>{
  const have=HEALS.filter(id=>stock(s,id)>0);
  return have.find(id=>REMEDIES[id].heal>=lost) || have.at(-1) || HEALS[0];
};
