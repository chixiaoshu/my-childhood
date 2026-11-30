const D = require('../core/draw');
module.exports = { id: 'outside', dur: 35, lines: [], sfx: [], draw(ctx, t) { D.fill(ctx, '#333'); D.text(ctx, 'outside ' + t.toFixed(1), 640, 360, { size: 40, color: '#fff' }); } };
