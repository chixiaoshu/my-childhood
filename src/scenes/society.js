const D = require('../core/draw');
module.exports = { id: 'society', dur: 30, lines: [], sfx: [], draw(ctx, t) { D.fill(ctx, '#333'); D.text(ctx, 'society ' + t.toFixed(1), 640, 360, { size: 40, color: '#fff' }); } };
