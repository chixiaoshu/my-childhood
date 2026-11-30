const D = require('../core/draw');
module.exports = { id: 'friend', dur: 33, lines: [], sfx: [], draw(ctx, t) { D.fill(ctx, '#333'); D.text(ctx, 'friend ' + t.toFixed(1), 640, 360, { size: 40, color: '#fff' }); } };
