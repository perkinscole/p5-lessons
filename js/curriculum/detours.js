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
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'A star is a tiny circle. Copy your star line and change its first two numbers, which say where it goes. Two are done here.', code: `// below your star line
ellipse(150, 40, 6, 6);
ellipse(230, 100, 4, 4);` },
    { hint: 'Set the thinner outline just before the window, so only the window gets it. Change the numbers to move the window or make a second one.', code: `// below your door (arc) line
strokeWeight(2);
fill('lightyellow');
rect(140, 250, 40, 40);` },
    { hint: 'Draw a circle the same size as the moon and the same color as the sky. Move it a little to one side so it covers part of the moon.', code: `// at the end of draw()
fill('midnightblue');
ellipse(330, 70, 80, 80);` },
  ],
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
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'A note name is a letter and a number. A bigger number is a higher note. Change the name inside the quote marks.', code: `// change your playNote line to this
playNote("E5", 0.2);` },
    { hint: 'The speed is written in six places: two at the top and one in each `if`. Change them all, and keep the minus signs where they are.', code: `// change these two lines at the top
let speedX = 5;
let speedY = 4;

// in the right wall's if
speedX = -5;
// in the left wall's if
speedX = 5;
// in the floor's if
speedY = -4;
// in the ceiling's if
speedY = 4;` },
    { hint: 'Open the Music Maker from Tools, make a tune and name it `tune`. Press **Add to my game**. Then start it once, in `setup()`.', code: `// in setup(), below createCanvas
playMusic(tune);` },
  ],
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
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Draw another sprite and name it `friend`. It needs the same three things as your pal: a variable, a `loadImage` line and an `image` line.', code: `// below your "let palImg;" line
let friendImg;

// inside preload(), below your palImg line
friendImg = loadImage(SPRITES.friend);

// at the end of draw()
image(friendImg, 10, 10, 64, 64);` },
    { hint: '`image` puts the top-left corner of the picture at the mouse. Your pal is 128 wide and tall, and half of 128 is 64. Take that away from both.', code: `// change your image line to this
image(palImg, mouseX - 64, mouseY - 64,
  128, 128);` },
    { hint: 'Add a frame in the Sprite Studio. The frames sit side by side in one picture, so `image` needs four more numbers to pick one. Change the 30 to blink faster or slower.', code: `// change your image line to these
let side = palImg.height;
let blink = floor(frameCount / 30) % 2;
image(palImg, mouseX, mouseY, 128, 128,
  blink * side, 0, side, side);` },
  ],
  reflect: 'What is `preload()` for? What might you see if the picture had not finished loading? Then name one place outside this lesson where getting things ready before you start would be useful.',
});

lesson({
  id: 'x4', title: 'Background Beat', mins: 20, concepts: ['music', 'music as data'],
  hook: 'Every good game has a tune playing under it. Give yours a soundtrack, then open the Music Maker and write your own.',
  starter: `let starY = 0;

function setup() {
  createCanvas(400, 400);
}

function draw() {
  background(20, 20, 50);
  fill(255, 220, 80);
  ellipse(200, starY, 30, 30);

  starY = starY + 2;
  if (starY > 400) {
    starY = 0;
  }
}
`,
  steps: [
    {
      title: 'Get a tune', mins: 3,
      say: 'A song lives in a file of its own. Press **Add the finished file** to get a starter tune called `theme`. You can change it or replace it later.',
      provides: { name: 'theme.js', code: `let theme = {
  tempo: 132,
  lead: "E5 . G5 A5 . G5 E5 . D5 . E5 G5 . E5 C5 .",
  bass: "C3 . C3 . G3 . G3 . A3 . A3 . G3 . G3 .",
  drums: "k . h . s . h . k . h . s . h h",
};
` },
    },
    {
      title: 'Start the music', mins: 4,
      say: '`playMusic` starts a song and keeps it looping. It should start **once**, so it goes in `setup()`, which runs one time. Add this line below `createCanvas`:',
      code: '  playMusic(theme);',
      at: { after: 'createCanvas(400, 400);' },
      check: /playMusic\s*\(\s*theme/,
    },
    {
      title: 'Read your song', mins: 4,
      say: 'Open `theme.js` above your code. A song is just text. `tempo` is how fast it plays. Change `132` to `90` and press Run, then try `180`.',
    },
    {
      title: 'Change a note', mins: 3,
      say: 'In `lead`, each word is one step of the tune. A note name like `E5` plays that note, and a `.` is silence. Change two of the notes to `C5` and press Run.',
    },
    {
      title: 'Write your own', mins: 4, action: 'music',
      say: 'If the Music Maker is open for your class, press **Open Music Maker**, build a beat and a melody, name it `theme`, and press **Add to my game**. If it is closed, keep changing the notes in `theme.js`.',
    },
    {
      title: 'Stop the music', mins: 2,
      say: 'Let the player turn the music off. At the end of `draw()`, add an `if` that asks `mouseIsPressed`, and call `stopMusic()` inside it.',
      reveal: true,
      code: `
  if (mouseIsPressed) {
    stopMusic();
  }`,
      at: { endOf: 'function draw' },
      check: /stopMusic\s*\(/,
      hint: 'It is three lines: if (mouseIsPressed) { on the first, the stop command on the second, and } on the third.',
    },
  ],
  stretch: ['Change the `drums` line: `k` is a kick, `s` is a snare and `h` is a hi-hat.', 'Make the star fall faster and raise the tempo to match.', 'Add a comment at the top of `theme.js` with your name, because you wrote it.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Each letter is one drum hit and each `.` is a rest. Keep 16 of them with a space between each. Try this beat, then change it.', code: `// in theme.js, change the drums line to this
  drums: "k . k . s . h h k . k . s . s s"` },
    { hint: 'Make the number added to `starY` bigger. Then open `theme.js` and make the `tempo` number bigger too, such as 170.', code: `// change your starY line to this
starY = starY + 4;

// in theme.js, make the tempo number bigger` },
    { hint: 'A line that starts with `//` is a comment. The computer skips it, so you can write anything there. Put it on the first line of the file.', code: `// at the top of theme.js, with your own name
// Tune by Sam` },
  ],
  reflect: 'Why does `playMusic` go in `setup()` and not in `draw()`? Then name one place outside this lesson where starting something once, and letting it repeat, would be useful.',
});

// The teacher taught this one as a class project the year before: design a mask as a picture, and
// have ml5's FaceMesh stretch it over your face. Here the hard part (the camera, the model and the
// stretching) is a finished helper file, and the student's code places things by point number.
// It needs a 3D canvas (WEBGL), because that is what can stretch a picture over triangles.
lesson({
  id: 'x5', title: 'Face Mask', mins: 30, concepts: ['machine learning', 'keypoints', 'images'],
  hook: 'A machine learning model can find your face and 468 points on it, live. Pin shapes to your nose and eyes, then design a mask and wear it on camera.',
  starter: `function setup() {
  createCanvas(400, 300, WEBGL);
}

function draw() {
  background(30, 30, 50);
}
`,
  steps: [
    {
      title: 'Add the face file', mins: 3,
      say: 'Finding a face takes **machine learning**: a model that has studied thousands of faces. The code that runs it is already written, in a file of its own. Press **Add the finished file**.',
      provides: { name: 'face.js', code: `// A finished helper file. You can use it without changing it.
// It uses machine learning (ml5 FaceMesh) to find 468 points on a face.

let faceModel;
let faceCam;
let faces = [];

// Turn on the camera and the face finder. Call this once, in setup().
function startFace() {
  faceCam = createCapture(VIDEO);
  faceCam.size(320, 240);
  faceCam.hide();
  faceModel = ml5.faceMesh({ maxFaces: 1 }, function () {
    // The model is fetched from the internet. If that did not work, say so and stop here.
    if (faceModel.model === null) {
      print("The face finder could not load. Check the internet connection and press Run again.");
      return;
    }
    faceModel.detectStart(faceCam, function (results) {
      faces = results;
    });
  });
  if (faceModel.ready && faceModel.ready.catch) {
    faceModel.ready.catch(function () {});
  }
}

// Draw the camera picture like a mirror. Call this first in draw().
function showCamera() {
  translate(-width / 2, -height / 2);
  background(30, 30, 50);
  push();
  translate(width, 0);
  scale(-1, 1);
  image(faceCam, 0, 0, width, height);
  pop();
}

// True when the model can see a face.
function faceFound() {
  return faces.length > 0;
}

// How far across point number n is. Off the screen when no face is seen.
function faceX(n) {
  if (!faceFound()) {
    return -500;
  }
  return width - faces[0].keypoints[n].x * (width / faceCam.width);
}

// How far down point number n is.
function faceY(n) {
  if (!faceFound()) {
    return -500;
  }
  return faces[0].keypoints[n].y * (height / faceCam.height);
}

// Stretch a picture over the whole face, one small triangle at a time.
function drawMask(img) {
  if (!faceFound()) {
    return;
  }
  let corners = faceModel.getTriangles();
  let spots = faceModel.getUVCoords();
  push();
  noStroke();
  textureMode(NORMAL);
  texture(img);
  beginShape(TRIANGLES);
  for (let i = 0; i < corners.length; i = i + 1) {
    for (let j = 0; j < 3; j = j + 1) {
      let n = corners[i][j];
      vertex(faceX(n), faceY(n), spots[n][0], spots[n][1]);
    }
  }
  endShape();
  pop();
}
` },

    },
    {
      title: 'Start the camera', mins: 3,
      say: '`startFace()` turns on the camera and loads the model. It only needs to happen once, so it goes in `setup()`. Add this line below `createCanvas`:',
      code: '  startFace();',
      at: { after: 'createCanvas(400, 300, WEBGL);' },
      check: /startFace\s*\(/,
      hint: 'If a button says Open the camera window, press it and choose Allow.',
    },
    {
      title: 'Show yourself', mins: 2,
      say: '`showCamera()` draws what the camera sees, flipped like a mirror. Replace the `background` line in `draw()` with this:',
      code: 'showCamera();',
      at: { replace: 'background(30, 30, 50);' },
      check: /showCamera\s*\(/,
    },
    {
      title: 'Find your nose', mins: 4,
      say: 'The model marks 468 points on your face, and each has a number. Point 4 is the tip of your nose. `faceX(4)` and `faceY(4)` say where it is right now. Add these lines at the end of `draw()`:',
      code: `
  noStroke();
  fill(255, 40, 40);
  ellipse(faceX(4), faceY(4), 36, 36);`,
      at: { endOf: 'function draw' },
      check: /faceX\s*\(\s*4\s*\)/,
    },
    {
      title: 'Try other points', mins: 2,
      say: 'Change both `4`s to `10` and press Run: the dot jumps to your forehead. Try `152` for your chin. Then change them back to `4`.',
    },
    {
      title: 'Something for the eyes', mins: 3,
      say: 'Draw a shape on each eye yourself. Your eyes are points 159 and 386. Use `faceX` and `faceY` with each number, the way the nose does.',
      reveal: true,
      code: `  ellipse(faceX(159), faceY(159), 24, 24);
  ellipse(faceX(386), faceY(386), 24, 24);`,
      at: { after: 'ellipse(faceX(4), faceY(4), 36, 36);' },
      check: [/face[XY]\s*\(\s*159\s*\)/, /face[XY]\s*\(\s*386\s*\)/],
      hint: 'Copy the nose line twice. In one copy use 159, in the other use 386.',
    },
    {
      title: 'Get the template', mins: 2, action: 'facemap',
      say: 'A mask is a picture. The model needs it drawn on a **template**: a flat map of a face. Whatever you draw over the eyes of the map lands on your eyes. Press **Download the mask template**.',
    },
    {
      title: 'Design your mask', mins: 5,
      say: 'Open the template in a drawing app, such as Canva. Draw your mask on top of it, lined up with the eyes, nose and mouth. Then delete the template layer and download your design as a PNG with a transparent background, named `mask`.',
    },
    {
      title: 'Load your mask', mins: 4,
      say: 'Press **+ Images or files** above your code and choose your `mask` picture. Then load it before the sketch starts. Add these lines above `setup()`:',
      code: `let maskImg;

function preload() {
  maskImg = loadImage(SPRITES.mask);
}
`,
      at: { before: 'function setup() {' },
      check: [/function\s+preload/, /loadImage\s*\(/],
      hint: 'If you see a pink checkerboard, your picture has a different name. Look at its name beside your code tabs, and use that name after SPRITES.',
    },
    {
      title: 'Wear it', mins: 2,
      say: '`drawMask` stretches your picture over your face, using all 468 points. Add this line in `draw()`, below `showCamera();`:',
      code: '  drawMask(maskImg);',
      at: { after: 'showCamera();' },
      check: /drawMask\s*\(/,
    },
  ],
  stretch: ['Make the nose grow when you open your mouth: points 13 and 14 are your lips.', 'Design a second mask and switch between them with the mouse.', 'Draw a small mask in the Sprite Studio and load it the same way, for a pixel look.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Point 14 is lower than point 13, so `faceY(14) - faceY(13)` is the gap between your lips. Add that gap to the size of the nose.', code: `// change your nose line to these
let gap = faceY(14) - faceY(13);
let nose = 36 + gap * 2;
ellipse(faceX(4), faceY(4), nose, nose);` },
    { hint: 'Add a second picture named `mask2` and load it like the first. Then let an `if` choose which one to draw while the mouse is held down.', code: `// below your "let maskImg;" line
let mask2Img;

// inside preload()
mask2Img = loadImage(SPRITES.mask2);

// change your drawMask line to this
if (mouseIsPressed) {
  drawMask(mask2Img);
} else {
  drawMask(maskImg);
}` },
    { hint: 'Open Sprites from Tools, draw a mask and name it `pixelmask`. Press **Use in this project**. Then load that name in place of `mask`.', code: `// inside preload(), change the line to this
maskImg = loadImage(SPRITES.pixelmask);` },
  ],
  reflect: 'The model was never told where your nose is. How do you think it learned to find one? Then name one place outside this lesson where a computer finding a face or a hand would be useful.',
});
