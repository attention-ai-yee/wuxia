export const REMEDIES = {
  pill: { name:'金创药', glyph:'药', need:1, price:6, heal:.45, color:[.55,.85,.5], desc:'恢复四成半气血，去除中毒与灼烧。' },
  breath: { name:'回气散', glyph:'气', need:1, price:8, qi:.55, color:[.52,.85,1], desc:'恢复五成半内力。' },
  clear: { name:'解毒丹', glyph:'清', need:2, price:10, life:12, color:[.4,.94,.77], desc:'解毒、散寒、灭火，十二息内不受这三种伤害。' },
  iron: { name:'铁骨膏', glyph:'骨', need:3, price:18, life:14, reduce:.32, advanced:true, color:[.91,.76,.42], desc:'十四息内少受三成二伤害，轻重招命中都不打断动作。' },
  oil: { name:'火油', glyph:'火', need:2, price:16, life:18, advanced:true, color:[1,.48,.22], desc:'十八息内，用普通连招击中敌人可引燃。' },
};
export const MEDICINE_RULE={ cooldown:8, action:.36, wind:.19, walk:.28, regrow:150 };
export const readyRecipe=(s,id)=>!!REMEDIES[id] && (!REMEDIES[id].advanced || !!s.side?.dregs?.done);
export const stock=(s,id)=>id==='pill'?s.pill:(s.meds?.[id] || 0);
