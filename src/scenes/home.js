const D = require('../core/draw');
module.exports = { id: 'home', dur: 41, lines: [], sfx: [], draw(ctx, t) { D.fill(ctx, '#333'); D.text(ctx, 'home ' + t.toFixed(1), 640, 360, { size: 40, color: '#fff' }); } };
