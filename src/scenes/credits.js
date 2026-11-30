const D = require('../core/draw');
module.exports = { id: 'credits', dur: 12, lines: [], sfx: [], draw(ctx, t) { D.fill(ctx, '#333'); D.text(ctx, 'credits ' + t.toFixed(1), 640, 360, { size: 40, color: '#fff' }); } };
