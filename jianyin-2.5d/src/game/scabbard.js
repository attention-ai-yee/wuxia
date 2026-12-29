// 剑柄沿用原画，覆盖刃部时保留护手和剑穗。鞘口、束箍与鞘尾用旧铜色。
export function sheathe(g, sword) {
  g.drawImage(sword,0,0);
  const edge='#241e18';
  const lacquer=g.createLinearGradient(20,0,44,0);
  lacquer.addColorStop(0,'#272424');
  lacquer.addColorStop(.32,'#66503b');
  lacquer.addColorStop(.47,'#46362c');
  lacquer.addColorStop(1,'#251e1a');
  g.fillStyle=lacquer;
  g.strokeStyle=edge;
  g.lineWidth=3;
  g.beginPath();
  g.moveTo(22,6);
  g.lineTo(42,6);
  g.lineTo(45,290);
  g.lineTo(19,290);
  g.closePath();
  g.fill();
  g.stroke();
  for (const [top,height] of [[5,19],[33,4],[172,9],[186,4],[253,8],[274,16]]) {
    g.fillStyle=edge;
    g.fillRect(18,top,28,height);
    g.fillStyle='#bc9455';
    g.fillRect(20,top+1,24,height-2);
    g.fillStyle='#806638';
    g.fillRect(35,top+1,9,height-2);
  }
  g.fillStyle='#8d3824';
  g.fillRect(21,196,22,13);
}
