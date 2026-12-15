import type { Yard } from "../rail-yard/yard";
import type { Depot } from "./DeadEndDepot";

// Low-poly station crew. The same joint rig wears six different
// uniforms; positions below are local to the feet, not screen pixels.
const uniforms = [
  { sleeve: "#97502a", cuffs: "#572f21", pants: "#41352a", skin: "#869450" },
  { sleeve: "#d74319", cuffs: "#762b1b", pants: "#493022", skin: "#bf9b46" },
  { sleeve: "#36392c", cuffs: "#bf8438", pants: "#28251e", skin: "#667741" },
  { sleeve: "#82291e", cuffs: "#eda035", pants: "#371f1b", skin: "#91502b" },
  { sleeve: "#44472a", cuffs: "#ffe885", pants: "#28261a", skin: "#919951" },
  { sleeve: "#35231e", cuffs: "#f45525", pants: "#30241c", skin: "#bd5022" },
];
const faces = ["face", "face", "face", "keeper", "switchjack", "stoker"];

function zombie(yard: Yard, game: Depot, index: number, kind: number) {
  const dying = kind < 0;
  const type = Math.abs(kind);
  const { sleeve, cuffs, pants, skin } = uniforms[type - 1];
  const reaction = game.reaction(index);
  const size = game.scale(index) * (dying ? reaction / .32 : 1);
  const gait = game.time() * (type === 2 ? 10 : 5.8) + index * 2.4;
  const stride = Math.sin(gait);
  const x = game.x(index) + stride * .053 * size;
  const z = game.depth(index);
  const bob = Math.abs(stride) * .065;
  const lean = dying ? 0 : reaction * 1.3;
  const headX = x + size * (.065 * Math.cos(gait) - .04);
  const headY = (1.87 + bob + lean / 3) * size;
  const headZ = z + (lean - .08) * size;
  const tilt = stride * .078 + (index % 2 ? -.095 : .07);
  yard.shadow(x, z + .1, 1.58 * size, .85 * size);
  for (const side of [-1, 1]) {
    const step = stride * side;
    const legX = x + side * size * .2;
    const legZ = z + step * size * .16;
    yard.block(pants, legX, .47 * size, legZ, .29 * size, .83 * size, .36 * size, -step * .29);
    yard.block("#26201a", legX, (.135 + Math.max(0, step) * .075) * size, legZ + (step * .11 - .08) * size,
      .32 * size, .26 * size, .52 * size);
    const armX = x + .47 * side * size;
    const armY = (1.35 + bob - step * .12) * size;
    yard.block(sleeve, armX, armY, z - .24 * size, .265 * size, .3 * size, .87 * size, -step * .23);
    yard.block(cuffs, armX, armY - step * .075 * size, z - .61 * size, .29 * size, .33 * size, .14 * size);
    yard.block(skin, armX, armY - step * .13 * size, z - .78 * size, .265 * size, .26 * size, .31 * size);
    yard.block("#515f36", armX - side * .14 * size, armY - step * .13 * size, z - .82 * size, .092 * size, .15 * size, .18 * size);
  }
  yard.block(sleeve, x, (1.15 + bob) * size, z, .77 * size, .83 * size, .48 * size);
  yard.decal("coat", x, (1.15 + bob) * size, z - .245 * size, .77 * size, .83 * size);
  yard.block("#536139", headX, headY, headZ, .78 * size, .77 * size, .67 * size, 0, 0, tilt);
  yard.decal(faces[type - 1], headX, headY, headZ - .34 * size, .78 * size, .77 * size, 0, tilt);
  if (type === 5) {
    yard.block("#30281c", headX, headY + .34 * size, headZ, 1.34 * size, .09 * size, .99 * size);
    yard.block("#62612e", headX, headY + .47 * size, headZ, .71 * size, .22 * size, .65 * size);
    yard.block("#ffc944", x, (1.15 + bob) * size, z - .31 * size, .16 * size, size, .09 * size, 0, 0, -.69);
  } else if (type === 6) {
    for (const side of [-1, 1]) {
      const stackX = headX + side * .53 * size;
      yard.block("#39231e", stackX, headY + .12 * size, headZ + .22 * size, .24 * size, .94 * size, .25 * size);
      yard.block("#f87523", stackX, headY + .51 * size, headZ + .22 * size, .28 * size, .1 * size, .29 * size);
    }
    yard.block(game.warning() ? "#fff486" : "#fe6025", x, (1.1 + bob) * size, z - .32 * size, .55 * size, .32 * size, .13 * size);
  } else if (type === 4) {
    const ringing = game.warning() > 0;
    yard.block("#3a251c", headX, headY + .45 * size, headZ, 1.06 * size, .2 * size, .82 * size);
    for (const side of [-1, 1]) {
      yard.block("#d88426", headX + side * .36 * size, headY + .58 * size, headZ, .15 * size, .43 * size, .18 * size, 0, 0, -side * .22);
      yard.block("#cc762e", x + side * .51 * size, (1.5 + bob) * size, z - .25 * size, .4 * size, .23 * size, .66 * size);
    }
    yard.decal("bell", x, (1.16 + bob) * size, z - .54 * size, .57 * size, .61 * size,
      0, ringing ? Math.sin(game.time() * 10) * .4 : 0);
  } else if (type === 3) {
    yard.block("#29251f", headX, headY + .43 * size, headZ, .87 * size, .24 * size, .75 * size);
    yard.block("#d79634", headX, headY + .36 * size, headZ - .2 * size, .86 * size, .08 * size, .7 * size);
    yard.block("#ffcb51", headX, headY + .47 * size, headZ - .4 * size, .16 * size, .13 * size, .07 * size);
  } else if (type === 2) {
    yard.block("#d43e17", headX, headY + .31 * size, headZ, .81 * size, .14 * size, .72 * size, 0, 0, tilt);
  }
  if (!dying && reaction > 0) {
    yard.decal("flare", headX, headY - .23 * size, headZ - .65 * size, .42 * size, .42 * size, 0, reaction * 4);
  }
}

export function paintDepot(yard: Yard, game: Depot) {
  game.viewport(yard.aspect);
  yard.begin(game.position(), game.eye(), game.viewHeight(), game.horizon(), 0, game.district());
  for (let i = 0; i < game.count(); ++i) {
    const type = game.kind(i);
    if (type) zombie(yard, game, i, type);
  }
  yard.render();
}
