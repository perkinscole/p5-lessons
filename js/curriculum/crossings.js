// THE CROSSINGS: where the three roads meet. Everyone learns a new idea here together.
// A lesson without `starter` continues the student's own game, whichever road they took.
import { inFunction, lesson } from './engine.js';

// Moved from the First Crossing to fourth in the trail, and rewritten, when the teacher asked for
// functions to be taught early and used in every lesson after. Its earlier version is in earlier.js.
lesson({
  id: 'c1', rev: 2, title: 'Forest Maker', mins: 40, concepts: ['functions', 'parameters', 'decomposition', 'top-down design'],
  hook: 'Programs get long fast. Today you learn how programmers keep them easy to read: they break a big job into small ones, give each a name, and write each one as a function.',
  starter: `function setup() {
  createCanvas(400, 400);
}

function draw() {
  background(170, 220, 240);
  noStroke();
  fill(100, 170, 90);
  rect(0, 300, 400, 100);

  fill(110, 70, 40);
  rect(90, 220, 20, 80);
  fill(40, 130, 70);
  ellipse(100, 200, 80, 90);

  fill(200, 120, 90);
  rect(120, 220, 90, 80);
  fill(120, 60, 50);
  triangle(110, 220, 165, 170, 220, 220);
}
`,
  steps: [
    {
      title: 'Find the tree', mins: 2,
      say: 'Press Run. The scene has a tree and a house, but nothing in `draw()` says which lines make which. Find the four lines that draw the tree.',
    },
    {
      title: 'Plan the jobs', mins: 2,
      say: 'Breaking a big job into smaller named jobs is called **decomposition**. This scene has two: draw the tree, and draw the house. Each will be a function named after its job.',
    },
    {
      title: 'Write drawTree', mins: 4,
      say: 'A **function** is a named set of instructions. Write one at the bottom of the file, below the last `}` of `draw()`:',
      code: `function drawTree() {
  fill(110, 70, 40);
  rect(90, 220, 20, 80);
  fill(40, 130, 70);
  ellipse(100, 200, 80, 90);
}`,
      at: { end: true },
      check: /function\s+(?!setup\b|draw\b)\w+\s*\([^)]*\)\s*\{[^}]*ellipse/,
      hint: 'It goes after the very last } in the file, not inside draw().',
    },
    {
      title: 'Call it from draw()', mins: 3,
      say: 'Writing a function draws nothing. It runs when a line **calls** it by name. Take the four tree lines out of `draw()` and put this one line in their place:',
      code: '  drawTree();',
      at: { replace: `  fill(110, 70, 40);
  rect(90, 220, 20, 80);
  fill(40, 130, 70);
  ellipse(100, 200, 80, 90);` },
      check: inFunction(/ellipse/),
      hint: 'The four tree lines are the two with 110, 70, 40 and 90, 220 and the two below them. Leave the ones at the bottom, inside drawTree.',
    },
    {
      title: 'Turn the call off', mins: 2,
      say: 'Put `//` in front of `drawTree();` in `draw()` and press Run. The tree is gone, though its function is still there. Then take the `//` away.',
    },
    {
      title: 'Write drawHouse', mins: 6,
      say: 'Now do the same for the house: a function of its own, and a call in `draw()`.',
      reveal: true,
      edits: [
        { code: `function drawHouse() {
  fill(200, 120, 90);
  rect(120, 220, 90, 80);
  fill(120, 60, 50);
  triangle(110, 220, 165, 170, 220, 220);
}`, at: { end: true } },
        { code: '  drawHouse();', at: { replace: `  fill(200, 120, 90);
  rect(120, 220, 90, 80);
  fill(120, 60, 50);
  triangle(110, 220, 165, 170, 220, 220);` } },
      ],
      show: `// at the bottom of the file:
function drawHouse() {
  fill(200, 120, 90);
  rect(120, 220, 90, 80);
  fill(120, 60, 50);
  triangle(110, 220, 165, 170, 220, 220);
}

// in draw(), replace the house lines:
drawHouse();`,
      check: inFunction(/triangle/),
      hint: 'Cut the four house lines out of draw(). Paste them between the { } of a new function at the bottom. Then call it by name in draw().',
    },
    {
      title: 'Swap two jobs', mins: 3,
      say: 'Now `draw()` reads like a list of jobs. Swap the lines `drawTree();` and `drawHouse();` and press Run. The tree is now in front of the house.',
    },
    {
      title: 'Add a parameter', mins: 4,
      say: 'A **parameter** is a variable in the function\'s `( )`. The call fills it in. Change the four lines to use `x`:',
      edits: [
        { code: 'function drawTree(x) {', at: { replace: 'function drawTree() {' } },
        { code: 'rect(x - 10, 220, 20, 80);', at: { replace: 'rect(90, 220, 20, 80);' } },
        { code: 'ellipse(x, 200, 80, 90);', at: { replace: 'ellipse(100, 200, 80, 90);' } },
        { code: 'drawTree(100);', at: { replace: 'drawTree();' } },
      ],
      show: `// was function drawTree() {
function drawTree(x) {

// was rect(90, 220, 20, 80);
rect(x - 10, 220, 20, 80);

// was ellipse(100, 200, 80, 90);
ellipse(x, 200, 80, 90);

// in draw(), was drawTree();
drawTree(100);`,
      check: [/function\s+(?!setup\b|draw\b)\w+\s*\(\s*\w+/, /ellipse\s*\(\s*[a-zA-Z_]\w*\s*,/],
      hint: 'Four lines change: the function\'s first line, its rect, its ellipse, and the call in draw().',
    },
    {
      title: 'Plant more trees', mins: 3,
      say: 'The function is written once, and each call can plant a tree somewhere else. Add two more calls below the first:',
      code: '  drawTree(260);\n  drawTree(350);',
      at: { after: 'drawTree(100);' },
      check: /(?:\b(?!rect|ellipse|fill|background|text|stroke)[a-z]\w*\s*\(\s*\d+\s*\)\s*;[\s\S]*){3,}/,
    },
    {
      title: 'Name the job first', mins: 2,
      say: 'You can work from the top down: name the job first and write it after. Call `drawCloud`, press Run, and read the error.',
      code: '  drawCloud(90);',
      at: { after: 'drawHouse();' },
      check: /drawCloud\s*\(/i,
    },
    {
      title: 'An empty function', mins: 2,
      say: 'An empty function is enough to make the error go away. The job has a place now, even though it does nothing yet.',
      code: `function drawCloud(x) {
}`,
      at: { end: true },
      check: /function\s+drawCloud\s*\(/i,
    },
    {
      title: 'Fill in the job', mins: 4,
      say: 'Draw a cloud inside your empty function, using `x` to place it.',
      reveal: true,
      code: `function drawCloud(x) {
  fill(255);
  ellipse(x, 70, 70, 30);
  ellipse(x + 25, 60, 50, 30);`,
      at: { replace: 'function drawCloud(x) {' },
      check: /function\s+drawCloud\s*\(\s*(\w+)[^)]*\)\s*\{[^}]*\w+\s*\([^;]*\b\1\b/i,
      hint: 'Start with a white fill. Then draw an ellipse whose first number is x. Add a second one a little to the right, at x + 25.',
    },
    {
      title: 'Bug hunt', mins: 3,
      reveal: true,
      say: 'Press **Add the starter code**. It writes a function that draws a sun, but no sun shows. Find what is missing and add it.',
      edits: [
        { code: `function drawSun() {
  fill(255, 220, 80);
  ellipse(330, 70, 60, 60);
}`, at: { end: true } },
        { code: '  drawSun();', at: { after: 'drawHouse();' } },
      ],
      check: [/function\s+drawSun\b/, /function\s+draw\s*\(\s*\)\s*\{[^}]*\bdrawSun\s*\(/],
      hint: 'The function is fine. Remember what happened when you turned the drawTree call off.',
      skeleton: [
        { code: `// TODO: Bug hunt! No sun shows. Why?
function drawSun() {
  fill(255, 220, 80);
  ellipse(330, 70, 60, 60);
}`, at: { end: true } },
      ],
    },
  ],
  stretch: ['Add a second parameter, `size`, so some trees are bigger than others.', 'Make your clouds drift across the sky.', 'Plan and write a job of your own, such as `drawRock(x)`, and call it three times.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Put `size` after `x`, with a comma between them. Multiply the width and height of the leaves by it. A size of 1 is normal, and 2 is double.', code: `// in place of your drawTree function
function drawTree(x, size) {
  fill(110, 70, 40);
  rect(x - 10, 220, 20, 80);
  fill(40, 130, 70);
  ellipse(x, 200, 80 * size, 90 * size);
}

// in draw(), give each tree a size
drawTree(100, 1);
drawTree(260, 1.4);` },
    { hint: 'Hand `drawCloud` a variable that grows a little every frame, like the saucer did. The function does not change at all.', code: `// at the top
let cloudX = 90;

// in draw(), in place of drawCloud(90);
cloudX = cloudX + 0.5;
drawCloud(cloudX);` },
    { hint: 'Work from the top down. Write the three calls first, then an empty function, then draw one rock inside it using `x`.', code: `// in draw()
drawRock(40);
drawRock(230);
drawRock(380);

// at the bottom of the file
function drawRock(x) {
  fill(130);
  ellipse(x, 310, 40, 24);
}` },
  ],
  reflect: 'What does `draw()` look like now, compared with when you started? Then name one big job outside this lesson that you would break into smaller jobs, and name two of them.',
});

lesson({
  id: 'c2', title: 'Draw Your Hero', mins: 40, concepts: ['images', 'preload', 'sprite sheets', 'modulo'],
  hook: 'Time to retire that rectangle. Today you open the Sprite Studio, draw your own character, and bring it into your game, whichever road you are on.',
  steps: [
    {
      title: 'Make your sprite', mins: 8, action: 'sprites',
      say: 'Open **Sprites** above the editor. Draw your hero, or choose one from the library. Make at least **two frames** if you can, using **Duplicate frame** and changing a small detail like a leg or a wing.\n\nName it exactly `hero`, then press **Use in this project**.',
    },
    {
      title: 'Load it before the game starts', mins: 5,
      say: 'Images take time to download. p5 runs `preload()` first and waits for it to finish before `setup()`. Your project\'s sprites live in a list called `SPRITES`. Add this above `setup()`:',
      code: `let heroImg;

function preload() {
  heroImg = loadImage(SPRITES.hero);
}
`,
      at: { before: 'function setup() {' },
      check: [/function\s+preload/, /loadImage\s*\(/],
      hint: 'If you see a pink checkerboard, your sprite has a different name. Check that it is called hero.',
    },
    {
      title: 'Keep the pixels crisp', mins: 2,
      say: 'Browsers blur small images when they stretch them. `noSmooth()` keeps your pixel art sharp. Add it in `setup()`.',
      code: '  noSmooth();',
      at: { after: 'createCanvas(400, 400);' },
      check: /noSmooth\s*\(/,
    },
    {
      title: 'A drawPlayer function', mins: 6,
      say: 'Use your new function skills. Replace your player `rect` with a call to `drawPlayer()`, and write that function at the bottom. `image(img, x, y, w, h)` works just like `rect`, with one extra argument.',
      edits: [
        { code: 'drawPlayer();', at: { replace: 'rect(playerX, playerY, playerSize, playerSize);' } },
        { code: `function drawPlayer() {
  image(heroImg, playerX, playerY, playerSize, playerSize);
}`, at: { end: true } },
      ],
      show: `// where your rect was:
drawPlayer();

// at the bottom:
function drawPlayer() {
  image(heroImg, playerX, playerY, playerSize, playerSize);
}`,
      check: [/function\s+drawPlayer/, /image\s*\(/],
    },
    {
      title: 'Count in a circle', mins: 3,
      say: '`%` gives what is left over after dividing, so a count wraps around and starts again. Type `text(floor(frameCount / 30) % 4, 10, 60);` at the end of `draw()` and press Run. It counts 0, 1, 2, 3 and starts over. Then delete that line.',
    },
    {
      title: 'Animate it', mins: 8,
      say: 'A **sprite sheet** stores frames side by side. `image` can draw just one slice of it.\n\n`%` wraps the count around, so `floor(frameCount / 8) % frames` counts 0, 1, 0, 1 and so on. Dividing by 8 means it changes every 8 frames. Replace your `image` line:',
      code: `let frameW = heroImg.height;
  let frames = floor(heroImg.width / frameW);
  let f = floor(frameCount / 8) % frames;
  image(heroImg, playerX, playerY, playerSize, playerSize, f * frameW, 0, frameW, frameW);`,
      at: { replace: 'image(heroImg, playerX, playerY, playerSize, playerSize);' },
      check: /%/,
    },
    {
      title: 'Slow the animation', mins: 2,
      say: 'The `8` in `frameCount / 8` is how many frames each picture stays on screen. Change it to `30` and press Run. The hero changes pictures slowly. Then put `8` back.',
    },
    {
      title: 'Check your work', mins: 2,
      say: 'Run your game and try everything again. Does your hero\'s size feel right? Try changing `playerSize`. Good programmers check that nothing broke after a big change.',
    },
    {
      title: 'Use it somewhere new', mins: 4, action: 'sprites',
      say: 'Your hero is not the only thing that could be a picture. Draw a **second sprite** for something else in your game, like a coin, an enemy, or a door. Load it in `preload()` the same way, and show it with `image`. You decide what it is and where it goes.',
    },
  ],
  stretch: ['Only animate while moving, using `keyIsDown`.', 'Flip the sprite when moving left. Look up `scale(-1, 1)`.', 'Draw a second sprite for an enemy or a coin, and load it the same way.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Start `f` at 0, the first picture. Only let it count when an arrow key is held down.', code: `// in drawPlayer(), change your let f line
let f = 0;
if (keyIsDown(LEFT_ARROW) ||
    keyIsDown(RIGHT_ARROW)) {
  f = floor(frameCount / 8) % frames;
}` },
    { hint: '`scale(-1, 1)` mirrors everything drawn after it. Move the starting point to the hero with `translate` first, and draw the picture at 0, 0.', code: `// in drawPlayer(), change the image line
push();
translate(playerX, playerY);
if (keyIsDown(LEFT_ARROW)) {
  translate(playerSize, 0);
  scale(-1, 1);
}
image(heroImg, 0, 0, playerSize, playerSize,
  f * frameW, 0, frameW, frameW);
pop();` },
    { hint: 'Draw a new sprite in **Sprites** and name it `coin`. It needs the same three things as your hero: a variable, a `loadImage` line and an `image` line.', code: `// at the top
let coinImg;

// inside preload()
coinImg = loadImage(SPRITES.coin);

// at the end of draw()
image(coinImg, 300, 200, 30, 30);` },
  ],
  reflect: 'What is `preload()` for? What do you think would happen if `loadImage` ran in `draw()`? Then name one place outside this lesson where loading something before you start would be useful.',
  rubric: [
    { id: 'works', label: 'It runs', levels: ['Crashes or empty', 'Runs with errors', 'Sprite shows in the game', 'Sprite is animated, no bugs found'] },
    { id: 'concept', label: 'Uses the concept', levels: ['No image used', 'Static image', 'Sprite sheet slices used', 'Frames react to gameplay'] },
    { id: 'own', label: 'Original art', levels: ['No sprite', 'Library sprite, unchanged', 'Their own sprite', 'Multiple sprites of their own'] },
  ],
});

lesson({
  id: 'c3', title: 'Critter Zoo', mins: 35, concepts: ['classes', 'objects', 'methods'],
  hook: 'The roads meet again. Your game is full of things that each have data and behavior. Classes bundle those together, so you can make a thousand of anything. Today you build a zoo.',
  starter: `let critters = [];

function setup() {
  createCanvas(400, 400);
  noStroke();
}

function draw() {
  background(235, 245, 220);
}
`,
  steps: [
    {
      title: 'What is a class?', mins: 8,
      say: 'A **class** is a blueprint. The **constructor** runs once for each new object, and `this` means "this particular one". Add this at the bottom:',
      code: `class Critter {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.speedX = random(-2, 2);
    this.speedY = random(-2, 2);
    this.size = random(20, 50);
  }
}`,
      at: { end: true },
      check: /class\s+\w+\s*\{[\s\S]*constructor[\s\S]*this\./,
    },
    {
      title: 'Teach it a method', mins: 6,
      say: 'A **method** is a function that belongs to a class. Add `show()` inside the class, just after the constructor\'s closing brace. Methods do not use the word `function`.',
      code: `
  show() {
    fill(240, 130, 80);
    ellipse(this.x, this.y, this.size, this.size);
    fill(30);
    ellipse(this.x + 6, this.y - 4, 5, 5);
  }`,
      at: { endOf: 'class Critter' },
      check: /^\s*show\s*\(\s*\)\s*\{|^\s*\w+\s*\(\s*\)\s*\{[\s\S]*this\./m,
    },
    {
      title: 'Teach it to move', mins: 6,
      say: 'Add a second method that moves the critter and bounces it off the walls. Every critter uses its own `this.x`, so they all move independently.',
      code: `
  move() {
    this.x = this.x + this.speedX;
    this.y = this.y + this.speedY;
    if (this.x < 0 || this.x > width) {
      this.speedX = this.speedX * -1;
    }
    if (this.y < 0 || this.y > height) {
      this.speedY = this.speedY * -1;
    }
  }`,
      at: { endOf: 'class Critter' },
      check: /this\.\w+\s*=\s*this\.\w+\s*\+/,
    },
    {
      title: 'Make a crowd', mins: 6,
      say: '`new Critter(x, y)` builds one object from the blueprint. `critters.push(thing)` adds a thing to the end of the list. Make ten in `setup()`, and then ask each to move and show itself in `draw()`.',
      edits: [
        { code: `  for (let i = 0; i < 10; i = i + 1) {
    critters.push(new Critter(random(width), random(height)));
  }`, at: { after: 'noStroke();' } },
        { code: `
  for (let i = 0; i < critters.length; i = i + 1) {
    critters[i].move();
    critters[i].show();
  }`, at: { after: 'background(235, 245, 220);' } },
      ],
      show: `// in setup():
for (let i = 0; i < 10; i = i + 1) {
  critters.push(new Critter(random(width), random(height)));
}

// in draw():
for (let i = 0; i < critters.length; i = i + 1) {
  critters[i].move();
  critters[i].show();
}`,
      check: [/new\s+\w+\s*\(/, /\[\s*\w+\s*\]\s*\.\s*\w+\s*\(/],
    },
    {
      title: 'Click to add', mins: 3,
      say: '`mousePressed()` runs once per click. Each click adds one critter to the list, and your loop handles the rest.',
      code: `function mousePressed() {
  critters.push(new Critter(mouseX, mouseY));
}`,
      at: { end: true },
      check: /function\s+mousePressed/,
    },
    {
      title: 'Your own species', mins: 6,
      say: 'Give critters a new **property** of your choice (a color, a mood, a number of legs), set it in the constructor, and use it in `show()`. Each critter should look a little different.',
      reveal: true,
      edits: [
        { code: '    this.hue = random(255);', at: { after: 'this.size = random(20, 50);' } },
        { code: 'fill(this.hue, 130, 80);', at: { replace: 'fill(240, 130, 80);' } },
      ],
      show: `// in the constructor:
this.hue = random(255);

// in show():
fill(this.hue, 130, 80);`,
      check: /fill\s*\([^)]*this\./,
      hint: 'Set this.something in the constructor, then use this.something in fill().',
    },
  ],
  stretch: ['Add a `hungry()` method that changes color over time.', 'Make two different classes, like Critter and Food.', 'Make critters eat each other when they touch.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'A method is a function inside the class. This one changes `this.hue` a little each time, so call it for every critter in the loop.', code: `// add the hungry() part inside your class
class Critter {
  // your constructor, show and move stay
  hungry() {
    this.hue = this.hue - 0.5;
    if (this.hue < 0) {
      this.hue = 255;
    }
  }
}

// in draw(), inside the loop
critters[i].hungry();` },
    { hint: 'Write a second class with its own `constructor` and `show()`. Then push some `new Food(...)` into `foods` in `setup()` and show them with a loop in `draw()`.', code: `// at the top
let foods = [];

// at the bottom
class Food {
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }
  show() {
    fill(240, 200, 60);
    rect(this.x, this.y, 8, 8);
  }
}` },
    { hint: 'Check every pair of critters with a loop inside a loop. When two are close, one grows and `splice` takes the other out of the list.', code: `// at the end of draw()
let c = critters;
for (let a = c.length - 1; a > 0; a = a - 1) {
  for (let b = a - 1; b >= 0; b = b - 1) {
    let gap = dist(c[a].x, c[a].y,
      c[b].x, c[b].y);
    if (gap < 20) {
      c[a].size = c[a].size + 5;
      c.splice(b, 1);
      break;
    }
  }
}` },
  ],
  reflect: 'What in your own game could be a class? What would its properties and methods be? Then name one place outside this lesson where a class would be useful.',
});

lesson({
  id: 'c4', title: 'Title Screens and Endings', mins: 35, concepts: ['game states', 'string comparison'],
  hook: 'Real games have a title screen, a game, and an ending. Today your project gets all three by learning a pattern that every game uses: game states.',
  steps: [
    {
      title: 'One variable to rule them', mins: 2,
      say: 'A game is always in one **state**. A variable can hold it. Add this at the top.',
      code: 'let gameState = "title";\n',
      at: { top: true },
      check: /let\s+\w+\s*=\s*"/,
    },
    {
      title: 'Rename your game loop', mins: 2,
      say: 'All your gameplay now lives in `draw()`. Rename it to `playGame`, because `draw()` is about to get a new job. Your game will stop working for a moment, and that is fine.',
      code: 'function playGame() {',
      at: { replace: 'function draw() {' },
      check: /function\s+playGame/,
    },
    {
      title: 'The new draw()', mins: 7,
      say: 'Now `draw()` is a traffic controller: it checks the state and calls the right function. `else if` asks another question only when the ones before it were false, and the last `else` catches anything left over. Add this at the bottom.',
      code: `function draw() {
  if (gameState === "title") {
    showTitle();
  } else if (gameState === "play") {
    playGame();
    if (won || lost) {
      gameState = "over";
    }
  } else {
    showEnding();
  }
}`,
      at: { end: true },
      check: [/function\s+draw/, /else\s+if/, /===\s*"/],
    },
    {
      title: 'A title screen', mins: 6,
      say: 'Give your game a name and a bold look. `textAlign(CENTER)` centers text at the `x` you give. We switch it back afterward so your score is not affected.',
      code: `function showTitle() {
  background(30, 30, 60);
  fill(255);
  textAlign(CENTER);
  textSize(40);
  text("MY GAME", 200, 160);
  textSize(18);
  text("Click to start", 200, 220);
  textAlign(LEFT);
}`,
      at: { end: true },
      check: /function\s+showTitle/,
    },
    {
      title: 'An ending screen', mins: 6,
      reveal: true,
      say: 'Write a function called `showEnding`. It should clear the screen, say whether the player won or lost, show the score, and say to click to play again.',
      code: `function showEnding() {
  background(20);
  fill(255);
  textAlign(CENTER);
  textSize(36);
  if (won) {
    text("You win!", 200, 160);
  } else {
    text("Game over", 200, 160);
  }
  textSize(20);
  text("Score: " + score, 200, 210);
  text("Click to play again", 200, 250);
  textAlign(LEFT);
}`,
      at: { end: true },
      check: /function\s+showEnding/,
      hint: 'Look back at `showTitle`. Then use `if (won)` and `else` for the two messages.',
    },
    {
      title: 'Click to change state', mins: 4,
      reveal: true,
      say: '`mousePressed()` runs once per click. When the player clicks on any screen except the game, call `resetGame()` and change the state to `"play"`.',
      code: `function mousePressed() {
  if (gameState !== "play") {
    resetGame();
    gameState = "play";
  }
}`,
      at: { end: true },
      check: /function\s+mousePressed/,
      hint: 'Inside `mousePressed`, check `gameState !== "play"`.',
    },
    {
      title: 'Watch the state change', mins: 3,
      say: 'Type `text(gameState, 10, 390);` as the last line inside `draw()` and press Run. It says title. Click, and it says play. Win or lose, and it says over. Then delete that line.',
    },
    {
      title: 'Start somewhere else', mins: 2,
      say: 'Change `let gameState = "title";` to `let gameState = "play";` and press Run. The game starts with no title screen, because `draw()` goes wherever the state says. Then put `"title"` back.',
    },
    {
      title: 'Decorate your screens', mins: 3,
      say: 'Change "MY GAME" to your real title, and draw your hero sprite on the title screen with `image(heroImg, 170, 240, 60, 60)`, using the first frame or the whole sheet.',
    },
  ],
  stretch: ['Add a "pause" state on the P key.', 'Add a "how to play" state between title and game.', 'Keep a best score that lasts between rounds.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'A pause is one more value for `gameState`. The P key switches to it, and `draw()` needs to know what to show while it is paused.', code: `// inside keyPressed()
if (key === "p" && gameState === "play") {
  gameState = "pause";
} else if (gameState === "pause") {
  gameState = "play";
}

// in draw(), change showEnding(); to this
if (gameState === "pause") {
  text("Paused. Press a key.", 120, 200);
} else {
  showEnding();
}` },
    { hint: 'Make a click on the title go to a new state, `"how"`, and not straight to the game. Then tell `draw()` what that state shows.', code: `// in mousePressed(), change the last line
if (gameState === "title") {
  gameState = "how";
} else {
  gameState = "play";
}

// in draw(), change showEnding(); to this
if (gameState === "how") {
  background(30, 30, 60);
  text("Arrows move. Click to go.", 90, 200);
} else {
  showEnding();
}` },
    { hint: '`resetGame()` sets `score` back to 0, so the best score needs a variable of its own that `resetGame()` never touches.', code: `// at the top
let bestScore = 0;

// at the end of playGame()
if (score > bestScore) {
  bestScore = score;
}

// in showEnding(), after the Score line
text("Best: " + bestScore, 200, 280);` },
  ],
  reflect: 'How did this change make your code easier to understand? What other state would your game benefit from? Then name one place outside this lesson where states would be useful.',
});

lesson({
  id: 'c5', title: 'The Leaderboard', mins: 35, concepts: ['algorithms', 'linear search', 'selection sort', 'swapping'],
  hook: 'All the roads meet one last time before the summit. Sorting is one of the most studied problems in computer science. Today you do not call a sort function. You write one, and watch it work.',
  starter: `let scores = [];

function setup() {
  createCanvas(400, 400);
  noStroke();
  for (let i = 0; i < 16; i = i + 1) {
    scores.push(floor(random(10, 380)));
  }
}

function draw() {
  background(25, 25, 45);
  for (let i = 0; i < scores.length; i = i + 1) {
    fill(120, 170, 255);
    rect(i * 25, height - scores[i], 22, scores[i]);
  }
}
`,
  // Reworked like the earlier lessons: a first look at the list, a look at what each new function
  // gives back before it is built on, and one new thing a step where a step added two.
  steps: [
    {
      title: 'Read the list', mins: 2,
      say: 'Press Run. Each bar is one score in the list `scores`, and its height is the score. Type `text(scores[0], 10, 20);` at the end of `draw()` to see the first score as a number. Change the `0` to `1` for the second. Then delete that line.',
    },
    {
      title: 'Search for the best', mins: 5,
      reveal: true,
      say: 'To find the highest score, walk the list and remember the best one seen so far. This is **linear search**. (The `scores.push` line in your starter adds each number to the end of the list.) Press **Add the starter code**, then finish the TODO. The function returns the **index** of the largest value, starting from a given position.',
      code: `function findBest(start) {
  let best = start;
  for (let i = start + 1; i < scores.length; i = i + 1) {
    if (scores[i] > scores[best]) {
      best = i;
    }
  }
  return best;
}`,
      at: { end: true },
      check: /best\s*=\s*i\b/,
      hint: 'Compare scores[i] with scores[best].',
      skeleton: [
        { code: `function findBest(start) {
  let best = start;
  for (let i = start + 1; i < scores.length; i = i + 1) {
    // TODO: If the score at i is bigger than the score at best,
    // then i is the new best.

  }
  return best;
}`, at: { end: true } },
      ],
    },
    {
      title: 'Check it', mins: 2,
      say: '`findBest` gives back a position, not a score. Type `text(findBest(0), 10, 20);` at the end of `draw()` and press Run. Count the bars from 0 to check that the bar at that position is the tallest. Then delete that line.',
    },
    {
      title: 'Swap two items', mins: 4,
      say: 'To swap two values you need a temporary spot, just as you would need a spare cup to swap the drinks in two glasses. Add this helper.',
      code: `function swap(a, b) {
  let temp = scores[a];
  scores[a] = scores[b];
  scores[b] = temp;
}`,
      at: { end: true },
      check: /let\s+\w+\s*=\s*\w+\[\s*\w+\s*\]/,
    },
    {
      title: 'Try a swap', mins: 2,
      say: 'Type `swap(0, 1);` as the last line inside `setup()` and press Run a few times. The first two bars have traded places each time. Then delete that line.',
    },
    {
      title: 'One sorting step', mins: 5,
      reveal: true,
      say: 'Here is **selection sort**: find the best of what is left, swap it to the front, then repeat from the next position. `sortedUpTo` marks how much of the list is finished. Press **Add the starter code**, then write the three lines that do one step.',
      edits: [
        { code: 'let sortedUpTo = 0;', at: { after: 'let scores = [];' } },
        { code: `function sortStep() {
  if (sortedUpTo < scores.length - 1) {
    let best = findBest(sortedUpTo);
    swap(sortedUpTo, best);
    sortedUpTo = sortedUpTo + 1;
  }
}`, at: { end: true } },
      ],
      show: `let sortedUpTo = 0;     // at the top

function sortStep() {
  if (sortedUpTo < scores.length - 1) {
    let best = findBest(sortedUpTo);
    swap(sortedUpTo, best);
    sortedUpTo = sortedUpTo + 1;
  }
}`,
      check: [/\bswap\s*\(\s*\w+\s*,\s*\w+\s*\)\s*;/, /sortedUpTo\s*(?:=\s*sortedUpTo\s*\+|\+=|\+\+)/],
      skeleton: [
        { code: `let sortedUpTo = 0;`, at: { after: 'let scores = [];' } },
        { code: `function sortStep() {
  if (sortedUpTo < scores.length - 1) {
    // TODO 1: Find the best score from sortedUpTo onward, using findBest.

    // TODO 2: Swap it into position sortedUpTo, using swap.

    // TODO 3: One more bar is finished. Add 1 to sortedUpTo.

  }
}`, at: { end: true } },
      ],
    },
    {
      title: 'Run it slowly', mins: 2,
      say: 'Run one step every half second, so you can see each swap. `frameCount % 30 === 0` is true once every 30 frames. Add this after the `background` line in `draw()`:',
      code: `
  if (frameCount % 30 === 0) {
    sortStep();
  }`,
      at: { after: 'background(25, 25, 45);' },
      check: /frameCount\s*%/,
    },
    {
      title: 'Gold bars', mins: 2,
      say: 'Every bar before `sortedUpTo` is finished. Turn those gold so you can watch the sorted part grow. Replace the `fill` line inside the loop with this:',
      code: `if (i < sortedUpTo) {
      fill(255, 210, 80);
    } else {
      fill(120, 170, 255);
    }`,
      at: { replace: 'fill(120, 170, 255);' },
      check: /i\s*<\s*sortedUpTo/,
    },
    {
      title: 'Count the work', mins: 2,
      say: 'How much work does sorting take? Count every time two scores are compared. Add the counter at the top, and the line that adds 1 inside the `findBest` loop.',
      edits: [
        { code: 'let comparisons = 0;', at: { after: 'let sortedUpTo = 0;' } },
        { code: '    comparisons = comparisons + 1;', at: { after: 'for (let i = start + 1; i < scores.length; i = i + 1) {' } },
      ],
      show: `let comparisons = 0;                // at the top
comparisons = comparisons + 1;      // inside findBest's loop`,
      check: /comparisons\s*=\s*comparisons\s*\+\s*1/,
    },
    {
      title: 'Show the count', mins: 2,
      say: 'You cannot see a counter until you print it. Add these lines at the end of `draw()` and watch the number climb. That growth is called an algorithm\'s **complexity**.',
      code: `
  fill(255);
  textSize(16);
  text("Comparisons: " + comparisons, 10, 24);`,
      at: { endOf: 'function draw' },
      check: /text\s*\([^)]*\+/,
    },
    {
      title: 'Bug hunt', mins: 3,
      reveal: true,
      say: 'Press **Add the starter code**. The total should be a number, but it says `NaN`, which means "not a number". Use `console.log` inside the loop to see the last value. Then fix the loop.',
      edits: [
        { code: `function totalScore() {
  let total = 0;
  for (let n = 0; n < scores.length; n = n + 1) {
    total = total + scores[n];
  }
  return total;
}`, at: { end: true } },
        { code: `  fill(255);
  text("Total: " + totalScore(), 10, 44);`, at: { endOf: 'function draw' } },
      ],
      check: /n\s*<\s*scores\.length/,
      hint: 'A list of 16 items has positions 0 to 15. What is at position 16?',
      skeleton: [
        { code: `function totalScore() {
  let total = 0;
  // TODO: Bug hunt! The total says NaN. Add console.log(scores[n]); inside the loop to see why.
  for (let n = 0; n <= scores.length; n = n + 1) {
    total = total + scores[n];
  }
  return total;
}`, at: { end: true } },
        { code: `  fill(255);
  text("Total: " + totalScore(), 10, 44);`, at: { endOf: 'function draw' } },
      ],
    },
    {
      title: 'Predict, then test', mins: 2,
      say: 'If 16 bars takes about 120 comparisons, how many do you predict for 32? Write down your guess. Change the `16` to `32`, and adjust the bar width if needed. Were you right?',
    },
    {
      title: 'Use it somewhere new', mins: 2,
      say: 'Your sort puts the biggest score first. Change it so the **smallest** score ends up first. Decide which line has to change before you touch anything, then test it.',
    },
  ],
  stretch: ['Sort a list of objects with names, and draw a real leaderboard.', 'Look up bubble sort, and try writing that too.', 'Write a search that finds the first score above 300.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Start with a small list where each item has a name and points. To sort it, write `findBest` and `swap` again for this list, comparing `team[i].points`.', code: `// at the top
let team = [
  { name: "Ana", points: 120 },
  { name: "Bo", points: 310 },
  { name: "Cy", points: 75 },
];

// at the end of draw()
for (let i = 0; i < team.length; i = i + 1) {
  let who = team[i];
  text(who.name + " " + who.points, 150,
    80 + i * 24);
}` },
    { hint: 'Bubble sort walks the list and swaps any two neighbors that are in the wrong order. Each walk moves the scores a little closer to sorted.', code: `// at the bottom
function bubbleStep() {
  let last = scores.length - 1;
  for (let i = 0; i < last; i = i + 1) {
    if (scores[i] < scores[i + 1]) {
      swap(i, i + 1);
    }
  }
}

// in draw(), change sortStep(); to this
bubbleStep();` },
    { hint: 'Walk the list like `findBest` does, but stop at the first score that is big enough. Giving back -1 is a common way to say none was found.', code: `// at the bottom
function firstAbove(limit) {
  let count = scores.length;
  for (let i = 0; i < count; i = i + 1) {
    if (scores[i] > limit) {
      return i;
    }
  }
  return -1;
}

// at the end of draw()
text("First: " + firstAbove(300), 10, 64);` },
  ],
  reflect: 'What did you predict for 32 bars? What did you get? Why does doubling the list do more than double the work? Then name one place outside this lesson where sorting would be useful.',
});

lesson({
  id: 'c6', title: 'The Summit: Launch Day', mins: 40, concepts: ['polish', 'particles', 'playtesting', 'publishing'],
  hook: 'You made it. Starting from a blank canvas, you have built a real game, your own version of it. Today you add the shine that makes a game feel great, then publish it to your class Arcade.',
  steps: [
    {
      title: 'Name it for real', mins: 2,
      say: 'If your title screen still says MY GAME, change it now. It is time to commit to a name.',
      code: 'text("MY FINAL GAME", 200, 160);',
      at: { replace: 'text("MY GAME", 200, 160);' },
    },
    {
      title: 'Add the sparks file', mins: 2,
      say: '**Particles** are tiny objects that burst out, fade, and vanish. The hard part is already written for you, in a file of its own. Press **Add the finished file**. Look at the tabs above your code to find it.',
      provides: { name: 'sparks.js', code: `// A finished helper file. You can use it without changing it.
// Beyond the Summit, you can learn to write code like this yourself.

let sparks = [];

class Spark {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = random(-3, 3);
    this.vy = random(-3, 3);
    this.life = 255;
  }

  update() {
    this.x = this.x + this.vx;
    this.y = this.y + this.vy;
    this.life = this.life - 8;
  }

  show() {
    noStroke();
    fill(255, 220, 80, this.life);
    rect(this.x, this.y, 4, 4);
  }
}

// Make a burst of sparks at a spot on the screen.
function burst(x, y) {
  for (let i = 0; i < 25; i = i + 1) {
    sparks.push(new Spark(x, y));
  }
}

// Move and draw every spark. Call this once each frame.
function updateSparks() {
  for (let i = sparks.length - 1; i >= 0; i = i - 1) {
    sparks[i].update();
    sparks[i].show();
    if (sparks[i].life <= 0) {
      sparks.splice(i, 1);
    }
  }
}
` },
      check: /this\.life/,
      hint: 'You only need two things from this file: burst(x, y) and updateSparks().',
    },
    // One new thing a step: remember the old score, burst when it rises, then move the burst.
    {
      title: 'Remember the last score', mins: 1,
      say: 'Every game in the class has a `score`. To tell when it goes up, the game must remember what it was a moment ago. Add this variable at the very top:',
      code: 'let lastScore = 0;\n',
      at: { top: true },
      check: /let\s+lastScore/,
    },
    {
      title: 'Burst on a score', mins: 2,
      say: 'When `score` is bigger than `lastScore`, the player has just scored, so burst! Then `lastScore` catches up. Add this at the end of `playGame`:',
      code: `
  // sparks when the score goes up
  if (score > lastScore) {
    burst(60, 24);
  }
  lastScore = score;
  updateSparks();`,
      at: { endOf: 'function playGame' },
      check: /\bburst\s*\([^)]*\)\s*;/,
      hint: 'It goes inside playGame, just above its closing }.',
    },
    {
      title: 'Move the burst', mins: 2,
      say: 'The two numbers in `burst` are where the sparks appear. Right now that is the top corner, by the score. Change them so the sparks burst from your player.',
      code: '    burst(playerX, playerY);',
      at: { replace: 'burst(60, 24);' },
      check: /\bburst\s*\(\s*player/,
    },
    {
      title: 'Make a plan card', mins: 6,
      reveal: true,
      say: 'Your game needs **one new feature** that no lesson showed you. Press **Add the starter code**, then fill in your plan: what it is, what the player does, and which code you will change.',
      code: `let myPlan = {
  feature: "A shield that blocks one hit",
  player: "Press S to turn it on",
  changes: "A shield variable, a key check, and the place where the player gets hurt",
};`,
      at: { top: true },
      check: [/feature:\s*"(?!TODO)[^"]+"/, /player:\s*"(?!TODO)[^"]+"/, /changes:\s*"(?!TODO)[^"]+"/],
      hint: 'Pick something small enough to finish today. One good feature beats three broken ones.',
      skeleton: [
        { code: `let myPlan = {
  feature: "TODO: What is your new feature?",
  player: "TODO: What does the player do to use it?",
  changes: "TODO: Which variables or functions will you add or change?",
};`, at: { top: true } },
      ],
    },
    {
      title: 'Build your feature', mins: 15, action: 'cards',
      say: 'This is the hardest part of the course, and the best. Nobody is giving you the code, so that is normal. Work in small pieces, and press Run after each one.\n\nStuck for an idea?\n\n- A shield, double jump, or dash\n- A timer that adds pressure\n- A power-up that lasts a few seconds\n- A new enemy, door, or moving hazard\n- A combo that scores more for quick catches\n- Sound: press **Sounds** at the top\n- A screen shake (try `translate(random(-3, 3), random(-3, 3))`)',
    },
    {
      title: 'Playtest and fix', mins: 7,
      say: 'Swap seats with someone from a **different road**. Watch them play without giving hints. Note one thing that confused them, then fix it. Real studios do this constantly.',
    },
    {
      title: 'Publish!', mins: 3, action: 'share',
      say: 'Press **Share to Arcade** at the top, so your class can play your game. Then submit this lesson, and go play what your classmates built.',
    },
  ],
  stretch: ['Play 3 classmates\' games and tell each of them one thing you liked.', 'Read another road\'s code. What did they do differently?', 'Start a sequel!'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Open the Arcade and play three games all the way through. Keep a note for each one, then tell its maker what you wrote.', code: `// at the top of your code, keep notes
// Game 1: I liked
// Game 2: I liked
// Game 3: I liked` },
    { hint: 'Ask a classmate on another road to show you their code. Look for how their player moves and how the game is won.', code: `// at the top of your code, keep notes
// Their road:
// How their player moves:
// How you win:
// One idea I could borrow:` },
    { hint: 'A sequel keeps what worked and adds one new idea. Give your game a new name, then add a stage number that goes up when something happens.', code: `// at the top
let stage = 1;

// in showTitle(), change the title line
text("MY GAME 2", 200, 160);

// at the end of playGame()
text("Stage " + stage, 10, 44);` },
  ],
  reflect: 'Look at your plan card. What changed while you built it, and why? What are you most proud of? Then name one place outside this lesson where testing with a real person would be useful.',
  rubric: [
    { id: 'works', label: 'It runs', levels: ['Crashes or empty', 'Runs with errors', 'Complete game', 'Polished, no bugs found'] },
    { id: 'concept', label: 'Shows learning', levels: ['Few concepts', 'Some concepts', 'Functions, arrays, and classes used well', 'Includes an algorithm of their own'] },
    { id: 'own', label: 'Own feature', levels: ['No new feature', 'Planned, but does not work yet', 'Works and matches the plan', 'Works, and was improved after playtesting'] },
  ],
});
