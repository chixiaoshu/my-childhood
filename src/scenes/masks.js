const D = require('../core/draw');
module.exports = { id: 'masks', dur: 32, lines: [], sfx: [], draw(ctx, t) { D.fill(ctx, '#333'); D.text(ctx, 'masks ' + t.toFixed(1), 640, 360, { size: 40, color: '#fff' }); } };
