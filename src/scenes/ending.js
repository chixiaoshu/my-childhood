const D = require('../core/draw');
module.exports = { id: 'ending', dur: 46, lines: [], sfx: [], draw(ctx, t) { D.fill(ctx, '#333'); D.text(ctx, 'ending ' + t.toFixed(1), 640, 360, { size: 40, color: '#fff' }); } };
