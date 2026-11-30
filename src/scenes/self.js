const D = require('../core/draw');
module.exports = { id: 'self', dur: 37, lines: [], sfx: [], draw(ctx, t) { D.fill(ctx, '#333'); D.text(ctx, 'self ' + t.toFixed(1), 640, 360, { size: 40, color: '#fff' }); } };
