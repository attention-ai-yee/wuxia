import * as THREE from 'three';

const normalUV = (u, v) => [u, v];
const tau = Math.PI * 2;

// 同一街段的静物合成一份顶点表。以地图给的落点为原点，贴图坐标按原画左上角算。
export class SetMesh {
  constructor(paints, sizes) {
    this.textures = [];
    this.paints = {};
    for (const [name, [key, rect, tint = 1, layer = 1]] of Object.entries(paints)) {
      const [w, h] = sizes[key], [l, t, r, b] = rect;
      const corners = rect.length === 4 ? [l,t, r,t, l,b, r,b] : rect;
      this.paints[name] = {
        key, tint, layer,
        uv: corners.map((n, i) => i % 2 ? 1 - n / h : n / w),
      };
    }
    this.positions = [];
    this.indices = [];
    this.uvs = [];
    this.style = [];
    this.edges = [];
    this.ground = [];
    this.lamps = [];
    this.origin(0, 0, 0);
  }
  origin(x, y, z, face = 1) {
    this.face = face;
    this.x = x;
    this.y = y;
    this.z = z;
  }
  light(x, y, z, r, color, strength) {
    this.lamps.push({ x: this.x + x * this.face, y: this.y + y, z: this.z + z, r, color, strength });
  }
  grid(name, cols, rows, point, tone = 1, uv = normalUV, closed = false) {
    const paint = this.paints[name];
    // 各段共用画材表，只绑定本段用过的原画。
    if (paint.id == null) {
      if (!this.textures.includes(paint.key)) this.textures.push(paint.key);
      paint.id = this.textures.indexOf(paint.key);
    }
    const { id, tint, layer, uv: [a,b,c,d,e,f,g,h] } = paint;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const u = i / cols, v = j / rows;
        const [x, y, z] = point(u, v);
        const [s, t] = uv(u, v);
        const n = this.positions.length / 3;
        this.positions.push(this.x + x * this.face, this.y + y, this.z + z);
        this.ground.push(this.y);
        this.style.push(id, tint * tone, layer);
        this.edges.push(closed ? .5 : u, v);
        this.uvs.push(
          (a + s * (c - a)) * (1 - t) + (e + s * (g - e)) * t,
          (b + s * (d - b)) * (1 - t) + (f + s * (h - f)) * t,
        );
        if (i && j) this.indices.push(n-cols-2, n-1, n, n-cols-2, n, n-cols-1);
      }
    }
  }
  box(name, x, y, z, w, h, d, tone = 1) {
    const a = x - w/2, b = x + w/2, l = z - d/2, r = z + d/2, top = y + h/2;
    this.grid(name, 1, 1, (u,v) => [a+w*u, top-h*v, r], tone);
    this.grid(name, 1, 1, (u,v) => [b-w*u, top-h*v, l], tone);
    this.grid(name, 1, 1, (u,v) => [a, top-h*v, l+d*u], tone);
    this.grid(name, 1, 1, (u,v) => [b, top-h*v, r-d*u], tone);
    this.grid(name, 1, 1, (u,v) => [a+w*u, top, l+d*v], tone);
    this.grid(name, 1, 1, (u,v) => [a+w*u, top-h, r-d*v], tone * .7);
  }
  pole(name, start, end, r, tone = 1, sides = 6) {
    const p = new THREE.Vector3(...start);
    const axis = new THREE.Vector3(...end).sub(p);
    const up = Math.abs(axis.y) < axis.length() * .9 ? new THREE.Vector3(0,1,0) : new THREE.Vector3(0,0,1);
    const a = up.cross(axis).normalize().multiplyScalar(r);
    const b = new THREE.Vector3().crossVectors(axis, a).normalize().multiplyScalar(r);
    this.grid(name, sides, 1, (u,v) => {
      const c = Math.cos(u * tau), s = Math.sin(u * tau);
      return [p.x+axis.x*v+a.x*c+b.x*s, p.y+axis.y*v+a.y*c+b.y*s, p.z+axis.z*v+a.z*c+b.z*s];
    }, tone, normalUV, true);
  }
  // 母线从口沿排到底足，器身纹理在正面展开，背面反向接回。
  turn(name, x, y, z, profile, tone = 1, sides = 10) {
    const rows = profile.length - 1;
    this.grid(name, sides, rows, (u,v) => {
      const [h,r] = profile[Math.round(v * rows)];
      return [x - r*Math.cos(tau*u), y+h, z + r*Math.sin(tau*u)];
    }, tone, (u,v) => [1-Math.abs(u*2-1), v], true);
  }
  build() {
    const geo = new THREE.BufferGeometry();
    geo.setIndex(this.indices);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geo.setAttribute('aPaint', new THREE.Float32BufferAttribute(this.style, 3));
    geo.setAttribute('aEdge', new THREE.Float32BufferAttribute(this.edges, 2));
    geo.setAttribute('aGround', new THREE.Float32BufferAttribute(this.ground, 1));
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return geo;
  }
}
