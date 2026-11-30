const D = require('../core/draw');
module.exports = { id: 'tv', dur: 38, lines: [], sfx: [], draw(ctx, t) { D.fill(ctx, '#333'); D.text(ctx, 'tv ' + t.toFixed(1), 640, 360, { size: 40, color: '#fff' }); } };
