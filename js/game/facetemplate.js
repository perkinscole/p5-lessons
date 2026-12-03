// The mask template for the Face Mask detour: a flat map of the face that ml5's FaceMesh uses.
// Whatever a student draws over the eyes of this picture lands on their own eyes. The teacher's
// own lesson handed this out as a file; here it is drawn from the same data ml5 holds, so it always
// matches the model and nothing has to be fetched.
import { FACE_UV, FACE_TRIANGLES } from './facemap.js';

/** Draw the template on a new canvas, `size` dots square. */
export function faceTemplate(size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  g.fillStyle = '#d6d6d6';
  g.fillRect(0, 0, size, size);
  const at = (n) => [FACE_UV[n][0] / 1000 * size, FACE_UV[n][1] / 1000 * size];
  g.strokeStyle = '#7d7d7d';
  g.lineWidth = Math.max(1, size / 900);
  g.beginPath();
  for (const [a, b, c] of FACE_TRIANGLES) {
    const [ax, ay] = at(a); const [bx, by] = at(b); const [cx, cy] = at(c);
    g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.lineTo(ax, ay);
  }
  g.stroke();
  // Plain labels where a mask most needs lining up.
  g.fillStyle = '#b02a2a';
  g.font = `700 ${Math.round(size / 34)}px sans-serif`;
  g.textAlign = 'center';
  for (const [n, word, dy] of [[159, 'EYE', -0.05], [386, 'EYE', -0.05], [4, 'NOSE', 0.07], [13, 'MOUTH', 0.09], [10, 'FOREHEAD', 0.05], [152, 'CHIN', -0.02]]) {
    const [x, y] = at(n);
    g.fillText(word, x, y + dy * size);
  }
  return canvas;
}

/** Save the template to the student's computer as mask-template.png. */
export function downloadFaceTemplate() {
  faceTemplate().toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mask-template.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, 'image/png');
}
