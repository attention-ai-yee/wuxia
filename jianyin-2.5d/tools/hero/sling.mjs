// 先画斜带，再画腰带和衣袖，防止抬手时背带压住前臂。
export function sling(g, hip, dir, lean=0) {
  const side=dir==='side';
  g.save();
  g.translate(...hip);
  g.rotate(lean*Math.PI/180);
  if (dir==='back') g.scale(-1,1);
  g.beginPath();
  g.moveTo(side?-34:-38,-89);
  g.bezierCurveTo(-19,-61,16,-29,side?29:46,0);
  for (const [color,width] of [['#302920',12],['#715436',8],['#9d7c4d',2]]) {
    g.strokeStyle=color;
    g.lineWidth=width;
    g.stroke();
  }
  g.translate(8,-34);
  g.rotate(-.72);
  g.fillStyle='#473426';
  g.fillRect(-7,-5,14,10);
  g.fillStyle='#c69c55';
  g.fillRect(-6,-3,12,6);
  g.restore();
}
