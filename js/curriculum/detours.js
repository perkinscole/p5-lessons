// DETOURS: short, optional lessons that branch off the trail. The teacher asked for these so that
// students can meet the more interesting drawing commands, sound and pixel art early, by choice,
// without adding to the fifteen core lessons. Each stands alone with its own starter, takes about
// twenty minutes, and never holds anyone back. Where each one branches off is in graph.js
// (SIDE_TRAILS). Monster Maker (t2, in trunk.js) is a detour too.
import { lesson } from './engine.js';

lesson({
  id: 'x1', title: 'Shape Lab', mins: 20, concepts: ['outlines', 'triangles', 'arcs'],
  hook: 'Circles and boxes are only the start. Pick up the commands that make a drawing look sharp: bold outlines, a pointed roof, and a curved door.',
  starter: `function setup() {
  createCanvas(400, 400);
}

function draw() {
  background('midnightblue');

  // house
  fill('tomato');
  rect(120, 220, 160, 140);

  // moon
  fill('lightyellow');
  ellipse(310, 80, 80, 80);
}
`,
  steps: [
    {
      title: 'Thicker outlines', mins: 3,
      say: 'Every shape has a thin outline, called its **stroke**. `strokeWeight` sets how thick it is, for every shape drawn after it. Add this line below `background`:',
      code: '  strokeWeight(6);',
      at: { after: "background('midnightblue');" },
      check: /strokeWeight\s*\(/,
    },
    {
      title: 'Color the outlines', mins: 3,
      say: '`stroke` sets the color of the outline, the same way `fill` sets the color inside. Add this line below `strokeWeight`:',
      code: "  stroke('white');",
      at: { after: 'strokeWeight(6);' },
      check: /stroke\s*\(\s*['"]/,
    },
    {
      title: 'A roof from three corners', mins: 4,
      say: '`triangle` draws a shape with three corners. It takes six numbers: an `x` and a `y` for each corner. Add these lines below the house:',
      code: `  fill('brown');
  triangle(100, 220, 200, 140, 300, 220);`,
      at: { after: 'rect(120, 220, 160, 140);' },
      show: `  fill('brown');
  triangle(100, 220, 200, 140, 300, 220);

100, 220  left corner
200, 140  the top
300, 220  right corner`,
      check: /triangle\s*\(/,
    },
    {
      title: 'An arched door', mins: 4,
      say: '`arc` draws part of an oval. Its first four numbers are the same as an `ellipse`. The last two say where the curve starts and stops, measured in turns: `PI` is half a turn and `TWO_PI` is a whole turn. From `PI` to `TWO_PI` is the top half. Add these lines below the roof:',
      code: `  fill('gold');
  arc(200, 360, 60, 120, PI, TWO_PI);`,
      at: { after: 'triangle(100, 220, 200, 140, 300, 220);' },
      check: /arc\s*\(/,
    },
    {
      title: 'Flip the arc', mins: 2,
      say: 'Change the end of your `arc` line from `PI, TWO_PI` to `0, PI` and press Run. Now you get the bottom half, like a smile. Then change it back.',
    },
    {
      title: 'Turn outlines off', mins: 2,
      say: '`noStroke()` turns the outline off for every shape drawn after it. The moon looks better without one. Add this line above the moon\'s `fill`:',
      code: '  noStroke();',
      at: { before: "fill('lightyellow');" },
      check: /noStroke\s*\(/,
    },
    {
      title: 'Add a star', mins: 2,
      say: 'Add one star to the sky yourself: a tiny `ellipse`, about 6 wide and 6 tall, somewhere near the top left. Put it below the moon so it has no outline either.',
      reveal: true,
      code: '  ellipse(80, 60, 6, 6);',
      at: { after: 'ellipse(310, 80, 80, 80);' },
      check: /ellipse\s*\([\s\S]*ellipse\s*\(/,
      hint: 'You need a second ellipse line, after the moon. Try ellipse( then an x, a y, 6, 6 );',
    },
  ],
  stretch: ['Add five more stars in different places.', 'Give the house a window with `rect`, and a thinner outline with `strokeWeight(2)`.', 'Turn the moon into a crescent: draw a second circle in the sky color, a little to one side.'],
  reflect: 'Which new command changed your picture the most, and why? Then name one place outside this lesson where an outline or a curve would be useful.',
});

lesson({
  id: 'x2', title: 'Sound Check', mins: 20, concepts: ['sound effects', 'events'],
  hook: 'A game with no sound feels flat. Make a ball that plays a sound every time it hits a wall, then swap in sounds you like.',
  starter: `let ballX = 200;
let ballY = 150;
let speedX = 3;
let speedY = 2;

function setup() {
  createCanvas(400, 400);
}

function draw() {
  background(20, 20, 40);
  fill(255, 200, 0);
  ellipse(ballX, ballY, 40, 40);

  ballX = ballX + speedX;
  ballY = ballY + speedY;

  // right wall
  if (ballX > width - 20) {
    speedX = -3;
  }
  // left wall
  if (ballX < 20) {
    speedX = 3;
  }
  // floor
  if (ballY > height - 20) {
    speedY = -2;
  }
  // ceiling
  if (ballY < 20) {
    speedY = 2;
  }
}
`,
  steps: [
    {
      title: 'Listen first', mins: 3, action: 'sounds',
      say: 'Press **Open Sounds** and listen to a few. Each sound has a name, and your code plays a sound by its name.',
    },
    {
      title: 'A sound on the bounce', mins: 4,
      say: '`playSound` plays one sound, by name. It belongs inside an `if`, so it plays only at the moment something happens. Add this line inside the right wall\'s `if`, below `speedX = -3;`:',
      code: '    playSound("bounce");',
      at: { after: 'speedX = -3;' },
      check: /playSound\s*\(/,
    },
    {
      title: 'Why it needs an if', mins: 3,
      say: 'Type `playSound("bounce");` on a new line right below `background` and press Run. `draw()` runs 60 times a second, so the sound starts 60 times a second and turns into a buzz. Delete that line.',
    },
    {
      title: 'The left wall', mins: 3,
      say: 'Each wall can have its own sound. Add this line inside the left wall\'s `if`, below `speedX = 3;`:',
      code: '    playSound("jump");',
      at: { after: 'speedX = 3;' },
      check: /playSound\s*\([\s\S]*playSound\s*\(/,
    },
    {
      title: 'The floor', mins: 3,
      say: 'Give the floor a sound yourself. Inside the floor\'s `if`, add one `playSound` line with a sound name you liked, such as `coin` or `laser`.',
      reveal: true,
      code: '    playSound("coin");',
      at: { after: 'speedY = -2;' },
      check: /playSound\s*\([\s\S]*playSound\s*\([\s\S]*playSound\s*\(/,
      hint: 'You need three playSound lines now. The new one goes below speedY = -2; and the name goes inside quote marks.',
    },
    {
      title: 'Play a note', mins: 2,
      say: '`playNote` plays one musical note. You give it the note\'s name and how many seconds it lasts. Add this line inside the ceiling\'s `if`, below `speedY = 2;`:',
      code: '    playNote("C5", 0.2);',
      at: { after: 'speedY = 2;' },
      check: /playNote\s*\(/,
    },
    {
      title: 'Make it yours', mins: 2, action: 'sounds',
      say: 'Press **Open Sounds** again. Pick a different sound, or make one of your own, and put its name in one of your `playSound` lines.',
    },
  ],
  stretch: ['Change the note on the ceiling to `"E5"` or `"G4"` and hear the difference.', 'Make the ball faster by changing the four speed numbers, and listen to the rhythm change.', 'If Music Maker is open for your class, write a short tune in it and play it in `setup()`.'],
  reflect: 'Why does `playSound` go inside an `if` and not straight into `draw()`? Then name one place outside this lesson where a sound at the right moment would be useful.',
});

lesson({
  id: 'x3', title: 'Pixel Pal', mins: 20, concepts: ['images', 'preload'], spriteName: 'pal',
  hook: 'Trade the plain square for a creature you draw yourself, one pixel at a time, and watch it follow your mouse.',
  starter: `function setup() {
  createCanvas(400, 400);
}

function draw() {
  background(120, 200, 140);

  // pal
  fill(255, 120, 80);
  rect(mouseX, mouseY, 64, 64);
}
`,
  steps: [
    {
      title: 'Draw your pal', mins: 6, action: 'sprites',
      say: 'Press **Open Sprites**. Draw a small creature, or pick one from the library. Name it exactly `pal`, then press **Use in this project**.',
    },
    {
      title: 'Load it first', mins: 5,
      say: 'A picture takes a moment to load. p5 runs a function named `preload()` before anything else and waits for it to finish. Your project\'s pictures are kept in a list called `SPRITES`. Add these lines above `setup()`:',
      code: `let palImg;

function preload() {
  palImg = loadImage(SPRITES.pal);
}
`,
      at: { before: 'function setup() {' },
      check: [/function\s+preload/, /loadImage\s*\(/],
      hint: 'If you see a pink checkerboard, your sprite has a different name. Check that it is called pal.',
    },
    {
      title: 'Show the picture', mins: 4,
      say: '`image` draws a loaded picture. After the picture\'s name come the same four numbers as a `rect`: x, y, width, height. Replace the `rect` line with this one:',
      code: '  image(palImg, mouseX, mouseY, 64, 64);',
      at: { replace: 'rect(mouseX, mouseY, 64, 64);' },
      check: /image\s*\(/,
    },
    {
      title: 'Keep the pixels crisp', mins: 2,
      say: 'A small picture drawn big goes blurry. `noSmooth()` keeps every pixel sharp. Add this line in `setup()`, below `createCanvas`:',
      code: '  noSmooth();',
      at: { after: 'createCanvas(400, 400);' },
      check: /noSmooth\s*\(/,
    },
    {
      title: 'Grow your pal', mins: 3,
      say: 'Make your pal twice as big. In your `image` line, change its width and its height from 64 to 128.',
      reveal: true,
      code: '  image(palImg, mouseX, mouseY, 128, 128);',
      at: { replace: 'image(palImg, mouseX, mouseY, 64, 64);' },
      check: /image\s*\([^)]*128[^)]*128/,
      hint: 'The last two numbers in the image line are its width and height. Change both.',
    },
  ],
  stretch: ['Draw a second sprite and show it in a corner of the canvas.', 'Make your pal sit in the middle of the mouse: take half its size away from `mouseX` and `mouseY`.', 'Give your pal a second frame in the Sprite Studio, like a blink.'],
  reflect: 'What is `preload()` for? What might you see if the picture had not finished loading? Then name one place outside this lesson where getting things ready before you start would be useful.',
});
