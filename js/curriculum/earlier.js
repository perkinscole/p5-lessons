// Earlier versions of lessons that were rewritten while classes were using them.
//
// A student keeps the version of a lesson they started: its steps, questions and checks. Answers,
// marks and the place in a lesson are all stored by position, so showing new steps to someone with
// old work dropped them at questions they had never met and called finished steps not done. Work
// says which version it belongs to (see lessonKey in engine.js), and work with no version is the
// first one. The ids here end in the version, like t5@1, and their instructions, questions and key
// ideas are kept under the same name in briefs.js, checks.js and today.js.
//
// Do not edit these, and do not remove one while any student has work in it: the review page needs it.
import { earlier } from './engine.js';

earlier({
  id: 'c1@1', title: 'Forest Maker', mins: 35, concepts: ['functions', 'parameters', 'return values'],
  hook: 'All the roads meet here. Whatever game you are building, you have probably noticed your code getting long. Functions are how programmers name a chunk of code and reuse it. You will use them in your own game next.',
  starter: `function setup() {
  createCanvas(400, 400);
  noLoop();
}

function draw() {
  background(170, 220, 240);
  noStroke();
  fill(100, 170, 90);
  rect(0, 300, 400, 100);

  // one tree
  fill(110, 70, 40);
  rect(90, 220, 20, 80);
  fill(40, 130, 70);
  ellipse(100, 200, 80, 90);
}
`,
  steps: [
    {
      title: 'Name some code', mins: 5,
      say: 'You have been *calling* functions like `rect()` for weeks. Now you will **write** one. Move your tree code into a new function at the bottom:',
      edits: [
        { code: '  drawTree();', at: { replace: `  // one tree
  fill(110, 70, 40);
  rect(90, 220, 20, 80);
  fill(40, 130, 70);
  ellipse(100, 200, 80, 90);` } },
        { code: `function drawTree() {
  fill(110, 70, 40);
  rect(90, 220, 20, 80);
  fill(40, 130, 70);
  ellipse(100, 200, 80, 90);
}`, at: { end: true } },
      ],
      show: `// in draw():
drawTree();

// at the bottom:
function drawTree() {
  fill(110, 70, 40);
  rect(90, 220, 20, 80);
  fill(40, 130, 70);
  ellipse(100, 200, 80, 90);
}`,
      check: /function\s+(?!setup|draw\b)\w+\s*\(/,
      hint: 'Writing a function does nothing by itself. You also have to call it from draw().',
    },
    {
      title: 'A function waits to be called', mins: 2,
      say: 'Writing a function only teaches the computer what to do. Put `//` in front of the `drawTree();` line in `draw()` and press Run. The tree is gone, though its function is still there. Then take the `//` away.',
    },
    {
      title: 'Give it a parameter', mins: 6,
      say: 'Calling `drawTree()` twice just draws the same tree on top of itself. A **parameter** is a variable the caller fills in. Add `x` in the parentheses, and use it in the math. The numbers are relative to `x` now.',
      edits: [
        { code: `function drawTree(x) {
  fill(110, 70, 40);
  rect(x - 10, 220, 20, 80);
  fill(40, 130, 70);
  ellipse(x, 200, 80, 90);
}`, at: { replace: `function drawTree() {
  fill(110, 70, 40);
  rect(90, 220, 20, 80);
  fill(40, 130, 70);
  ellipse(100, 200, 80, 90);
}` } },
        { code: `drawTree(100);
  drawTree(220);`, at: { replace: 'drawTree();' } },
      ],
      show: `function drawTree(x) {
  fill(110, 70, 40);
  rect(x - 10, 220, 20, 80);
  fill(40, 130, 70);
  ellipse(x, 200, 80, 90);
}

// in draw():
drawTree(100);
drawTree(220);`,
      check: /function\s+(?!setup|draw\b)\w+\s*\(\s*\w+/,
    },
    {
      title: 'Change what you pass in', mins: 2,
      say: 'The number in the parentheses of a call is handed to `x`. Change `drawTree(220);` to `drawTree(350);` and press Run. Only that tree moves. Then put `220` back.',
    },
    {
      title: 'More parameters', mins: 5,
      say: 'Add a `size` parameter too, so you can have big trees and small trees. Multiply every measurement by `size`. A size of 1 is normal, and 2 is double.',
      edits: [
        { code: `function drawTree(x, size) {
  fill(110, 70, 40);
  rect(x - 10 * size, 300 - 80 * size, 20 * size, 80 * size);
  fill(40, 130, 70);
  ellipse(x, 300 - 100 * size, 80 * size, 90 * size);
}`, at: { replace: `function drawTree(x) {
  fill(110, 70, 40);
  rect(x - 10, 220, 20, 80);
  fill(40, 130, 70);
  ellipse(x, 200, 80, 90);
}` } },
        { code: `drawTree(100, 1);
  drawTree(220, 1.6);
  drawTree(320, 0.7);`, at: { replace: `drawTree(100);
  drawTree(220);` } },
      ],
      show: `function drawTree(x, size) {
  fill(110, 70, 40);
  rect(x - 10 * size, 300 - 80 * size, 20 * size, 80 * size);
  fill(40, 130, 70);
  ellipse(x, 300 - 100 * size, 80 * size, 90 * size);
}

drawTree(100, 1);
drawTree(220, 1.6);
drawTree(320, 0.7);`,
      check: /function\s+(?!setup|draw\b)\w+\s*\(\s*\w+\s*,\s*\w+/,
    },
    {
      title: 'A function that answers', mins: 5,
      say: 'Some functions **return** an answer rather than drawing anything. This one picks a shade of green from a size. `return` hands the value back to wherever the function was called. Use it in your tree.',
      edits: [
        { code: `function leafGreen(size) {
  return 100 + size * 50;
}`, at: { end: true } },
        { code: 'fill(40, leafGreen(size), 70);', at: { replace: 'fill(40, 130, 70);' } },
      ],
      show: `function leafGreen(size) {
  return 100 + size * 50;
}

// in your tree function:
fill(40, leafGreen(size), 70);`,
      check: /return\s+[^;]+;/,
    },
    {
      title: 'See what comes back', mins: 2,
      say: 'You cannot see what a function returns unless you print it. Type `text(leafGreen(1), 20, 30);` at the end of `draw()` and press Run. It prints 150. Change the `1` to `2` and it prints 200. Then delete that line.',
    },
    {
      title: 'Grow your forest', mins: 4,
      say: 'Write a **second function of your own**, like `drawRock`, `drawHouse`, or `drawCloud`, with at least one parameter. Call it a few times to finish your scene. In your next lesson you will use functions in your own game.',
      reveal: true,
      edits: [
        { code: `function drawCloud(x, y) {
  fill(255);
  ellipse(x, y, 70, 30);
  ellipse(x + 25, y - 8, 50, 30);
}`, at: { end: true } },
        { code: '  drawCloud(90, 60);\n  drawCloud(290, 100);', at: { after: 'drawTree(320, 0.7);' } },
      ],
      show: `function drawCloud(x, y) {
  fill(255);
  ellipse(x, y, 70, 30);
  ellipse(x + 25, y - 8, 50, 30);
}

drawCloud(90, 60);
drawCloud(290, 100);`,
      check: /(?:function\s+(?!setup|draw\b)\w+\s*\(\s*\w+[\s\S]*){3,}/,
      hint: 'You need one more function with a parameter, for 3 in total.',
    },
    {
      title: 'Bug hunt', mins: 4,
      reveal: true,
      say: 'Press **Add the starter code**. Three bushes should appear in three places, but you only see one. The function gets `x` and never uses it. Find it and fix it.',
      edits: [
        { code: `function drawBush(x) {
  fill(50, 140, 80);
  ellipse(x, 310, 50, 36);
}`, at: { end: true } },
        { code: `  drawBush(60);
  drawBush(170);
  drawBush(340);`, at: { endOf: 'function draw' } },
      ],
      check: /ellipse\s*\(\s*x\s*,\s*310/,
      hint: 'Which number in `ellipse` should change from bush to bush?',
      skeleton: [
        { code: `// TODO: Bug hunt! Why do all three bushes land in one spot?
function drawBush(x) {
  fill(50, 140, 80);
  ellipse(60, 310, 50, 36);
}`, at: { end: true } },
        { code: `  drawBush(60);
  drawBush(170);
  drawBush(340);`, at: { endOf: 'function draw' } },
      ],
    },
  ],
  stretch: ['Add a `color` parameter to your tree.', 'Remove `noLoop()`, and make the trees sway using `frameCount`.', 'Use `randomSeed(42)` and `random()` to place a forest of 10 trees.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Add a third name inside the parentheses of `drawTree`. Use it in the `fill` for the leaves, then give every call a color.', code: `// add color to the top line of drawTree
// function drawTree(x, size, color) {

// change the leaf fill line to this
fill(color);

// in draw(), give each tree a color
drawTree(100, 1, 'darkgreen');
drawTree(220, 1.6, 'orange');` },
    { hint: 'Delete the `noLoop();` line so `draw()` repeats. `sin` swings between -1 and 1, so it can push the leaves left and right.', code: `// in drawTree(), above the leaf ellipse
let sway = sin(frameCount / 20) * 6;

// change the leaf ellipse line to this
ellipse(x + sway, 300 - 100 * size,
  80 * size, 90 * size);` },
    { hint: 'A loop can call `drawTree` ten times. `randomSeed(42)` makes `random` pick the same numbers every time, so the forest stays the same.', code: `// in draw(), in place of your drawTree lines
randomSeed(42);
for (let i = 0; i < 10; i = i + 1) {
  drawTree(random(400), random(0.5, 1.5));
}` },
  ],
  reflect: 'Look at your game. Which chunk of code would you turn into a function first, and what would you call it? Then name one place outside this lesson where a function with parameters would be useful.',
});

earlier({
  id: 't5@1', title: 'Bounce House', mins: 35, concepts: ['conditionals', 'comparison'],
  hook: 'Your saucer flew off the edge and never came back. Today your objects learn about walls, and your code starts making decisions.',
  starter: `let ballX = 200;
let ballY = 100;
let speedX = 3;
let speedY = 2;

function setup() {
  createCanvas(400, 400);
}

function draw() {
  background(30, 30, 40);

  ballX = ballX + speedX;
  ballY = ballY + speedY;

  fill(255, 220, 80);
  noStroke();
  ellipse(ballX, ballY, 40, 40);
}
`,
  steps: [
    {
      title: 'Spot the problem', mins: 2,
      say: 'Run it. The ball leaves forever. To stop that, the code has to ask a question every frame: **has the ball passed the wall?**',
    },
    {
      title: 'See where the ball is', mins: 3,
      say: 'You can see the ball, but not the number that places it. Print `ballX` on the canvas and watch it climb past 400, the width of the canvas.',
      code: `
  // show what ballX holds
  fill(255);
  textSize(16);
  text("ballX is " + ballX, 10, 390);`,
      at: { endOf: 'function draw' },
      check: /text\s*\(/,
    },
    {
      title: 'Ask a true or false question', mins: 3,
      say: '`ballX > width` is a question with a `true` or `false` answer, called a **condition**. `>` means greater than, and `width` is the canvas width, provided by p5. Print the answer and watch it flip.',
      code: '  text("past the wall: " + (ballX > width), 10, 370);',
      at: { after: 'text("ballX is " + ballX, 10, 390);' },
      check: /text\s*\([^)]*>\s*width/,
      hint: 'Put the question in its own parentheses: (ballX > width).',
    },
    {
      title: 'A minus sign means backwards', mins: 3,
      say: 'Change `let speedX = 3;` to `let speedX = -3;` and press Run. A positive speed moves the ball right, and a negative speed moves it left. Then put `3` back.',
    },
    {
      title: 'Bounce off the right wall', mins: 5,
      say: 'If the ball is past the right edge, flip its direction. Multiplying speed by `-1` turns 3 into -3, which moves it left.',
      code: `
  if (ballX > width) {
    speedX = speedX * -1;
  }`,
      at: { after: 'ballY = ballY + speedY;' },
      check: /if\s*\([^)]*>[^)]*\)/,
    },
    {
      title: 'All four walls', mins: 5,
      say: 'Now do the other walls yourself. You need **four** checks in all. `<` means less than, and `height` is the canvas height. Remember the top of the canvas is `y = 0`.',
      reveal: true,
      code: `  if (ballX < 0) {
    speedX = speedX * -1;
  }
  if (ballY > height) {
    speedY = speedY * -1;
  }
  if (ballY < 0) {
    speedY = speedY * -1;
  }`,
      at: { before: '  fill(255, 220, 80);' },
      check: /(?:if\s*\([^)]*[<>][^)]*\)[\s\S]*){4,}/,
      hint: 'The left wall is ballX < 0. Which variable and which comparison handle the bottom?',
    },
    {
      title: 'Fix the sinking edge', mins: 2,
      // 23, not 20: the edge is 20 from the center, and the ball moves 3 a frame, so a check at 20
      // still let it sink 3 dots into the wall before it turned. The teacher asked for the offset.
      say: 'Look closely. The ball goes halfway through the wall, because `ballX` is its **center**. Its edge is 20 dots from the center, and it moves 3 dots a frame, so turn it around 23 dots early.',
      code: 'if (ballX > width - 23) {',
      at: { replace: 'if (ballX > width) {' },
      check: /width\s*-\s*\d+/,
      hint: 'Your ball might be a different size. Use half of its width, plus its speed.',
    },
    {
      title: 'The other walls', mins: 2,
      // Shown, not hidden: students did not see that three lines they had already written each had
      // to change, so the card names every wall with its old check and its new one.
      say: 'The other three walls still swallow half the ball. Change the check for each one: three lines you already wrote.',
      edits: [
        { code: 'if (ballX < 23) {', at: { replace: 'if (ballX < 0) {' } },
        { code: 'if (ballY > height - 23) {', at: { replace: 'if (ballY > height) {' } },
        { code: 'if (ballY < 23) {', at: { replace: 'if (ballY < 0) {' } },
      ],
      show: `// left wall: was ballX < 0
if (ballX < 23) {

// bottom wall: was ballY > height
if (ballY > height - 23) {

// top wall: was ballY < 0
if (ballY < 23) {`,
      check: [/<\s*[1-9]\d*[\s\S]*<\s*[1-9]\d*/, /height\s*-\s*\d+/],
      hint: 'The bottom wall works like the right one: height - 23. The left and top walls are at 0, so the ball should turn when it is less than 23.',
    },
    {
      title: 'Change color when it bounces', mins: 4,
      say: 'A condition can do anything, not just flip the speed. Make the ball change color on the bottom half of the canvas. **else** handles the other case:',
      code: `  if (ballY > height / 2) {
    fill(255, 100, 120);
  } else {
    fill(120, 200, 255);
  }`,
      at: { replace: '  fill(255, 220, 80);' },
      check: /\belse\b/,
    },
    {
      title: 'Add a bounce counter', mins: 3,
      say: 'Add a variable that counts bounces off the right wall, and show it with `text`. Inside your if, add 1 to it. This is the same trick every score in every game uses.',
      reveal: true,
      edits: [
        { code: 'let bounces = 0;', at: { after: 'let speedY = 2;' } },
        { code: '    bounces = bounces + 1;', at: { after: 'if (ballX > width - 23) {' } },
        { code: `
  fill(255);
  textSize(18);
  text("Bounces: " + bounces, 10, 26);`, at: { endOf: 'function draw' } },
      ],
      show: `let bounces = 0;      // at the top

bounces = bounces + 1;   // inside your if

text("Bounces: " + bounces, 10, 26);   // in draw()`,
      // A variable that goes up by 1 and is shown with text, in either order. It once counted three
      // text lines with a +, which failed a correct text(bounces, ...) and anyone who had deleted a readout.
      check: /(\w+)\s*(?:=\s*\1\s*\+\s*1\b|\+=\s*1\b|\+\+)[\s\S]*text\s*\([^;]*\b\1\b|text\s*\([^;]*?\b([a-zA-Z_]\w*)\b[^;]*;[\s\S]*\b\2\s*(?:=\s*\2\s*\+\s*1\b|\+=\s*1\b|\+\+)/,
      hint: 'Three lines: make the variable at the top, add 1 to it inside the if, and show it with text.',
    },
    {
      title: 'Bug hunt', mins: 3,
      reveal: true,
      say: 'Press **Add the starter code**. It has a bug: the square should turn red when the mouse is on the right half of the canvas. Find the wrong number and fix it.',
      code: `
  // mouse side light
  if (mouseX > 200) {
    fill(220, 60, 60);
  } else {
    fill(60, 120, 220);
  }
  rect(10, 40, 30, 30);`,
      at: { endOf: 'function draw' },
      check: /mouseX\s*>\s*(?:200|width\s*\/\s*2)/,
      hint: 'The canvas is 400 wide. Where is its middle?',
      skeleton: [
        { code: `
  // TODO: Bug hunt! This square should turn red on the right half of the canvas. It never does.
  if (mouseX > 600) {
    fill(220, 60, 60);
  } else {
    fill(60, 120, 220);
  }
  rect(10, 40, 30, 30);`, at: { endOf: 'function draw' } },
      ],
    },
  ],
  stretch: ['Speed the ball up a little on every bounce.', 'Add a second ball with its own four variables.', 'Make the ball bounce off a paddle at your mouse.', 'Make it look 3D: let `ballZ` change the ball\'s size.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Times -1 turns the ball around at the same speed. Times a slightly bigger number turns it around and makes it a little faster. Try 1.05 too.', code: `// change both of your speedX bounce lines
speedX = speedX * -1.1;

// change both of your speedY bounce lines
speedY = speedY * -1.1;` },
    { hint: 'Make four new variables with new names, and move and draw the second ball with them. One wall is done here. Write three more `if`s for the other walls.', code: `// at the top
let ball2X = 100;
let ball2Y = 300;
let speed2X = -2;
let speed2Y = 3;

// at the end of draw()
ball2X = ball2X + speed2X;
ball2Y = ball2Y + speed2Y;
if (ball2X > width) {
  speed2X = speed2X * -1;
}
ellipse(ball2X, ball2Y, 40, 40);` },
    { hint: 'Draw a paddle that follows `mouseX`. The ball should go up only when it is low enough and between the two ends of the paddle. That is three questions, one inside the next.', code: `// at the end of draw()
rect(mouseX - 40, 350, 80, 10);
if (ballY > 340) {
  if (ballX > mouseX - 40) {
    if (ballX < mouseX + 40) {
      speedY = -2;
    }
  }
}` },
    { hint: 'A ball that is closer looks bigger. `ballZ` is how close the ball is. It bounces between far and near, just like `ballX` bounces between walls, and the size is multiplied by it.', code: `// at the top
let ballZ = 1;
let speedZ = 0.01;
// in draw(), under the other two moves
ballZ = ballZ + speedZ;
if (ballZ > 2) {
  speedZ = speedZ * -1;
}
if (ballZ < 0.5) {
  speedZ = speedZ * -1;
}
// change your ellipse line to this
ellipse(ballX, ballY, 40 * ballZ, 40 * ballZ);` },
  ],
  reflect: 'What question does your right-wall `if` ask, and what happens when the answer is true? Then name one place outside this lesson where an `if` would be useful.',
});

earlier({
  id: 't6@1', title: 'Catch the Star', mins: 40, concepts: ['logical operators', 'random', 'collision'],
  hook: 'Everything so far adds up to this: your first real game. It has a player, a goal, a score, and a way to lose. After today you pick your own path.',
  starter: `let basketX = 200;
let starX = 200;
let starY = 0;

function setup() {
  createCanvas(400, 400);
}

function draw() {
  background(20, 24, 60);

  // basket follows the mouse
  basketX = mouseX;
  fill(200, 140, 80);
  noStroke();
  rect(basketX - 40, 360, 80, 24);

  // falling star
  starY = starY + 4;
  fill(255, 230, 90);
  ellipse(starX, starY, 24, 24);
}
`,
  steps: [
    {
      title: 'Send another star', mins: 4,
      say: 'Only one star falls, and then nothing. When it passes the bottom, put it back at the top in a **random** spot. `random(a, b)` gives a number between a and b.',
      code: `
  if (starY > height) {
    starY = 0;
    starX = random(20, 380);
  }`,
      at: { endOf: 'function draw' },
      check: /random\s*\(/,
    },
    {
      title: 'Squeeze the random range', mins: 3,
      say: 'Change `random(20, 380)` to `random(180, 220)` and press Run. Every star now falls near the middle, because the two numbers are the lowest and highest it can pick. Then put `20, 380` back.',
    },
    {
      title: 'Add a score', mins: 3,
      say: 'Make a variable for the score and display it.',
      edits: [
        { code: 'let score = 0;', at: { after: 'let starY = 0;' } },
        { code: `
  fill(255);
  textSize(20);
  text("Score: " + score, 10, 28);`, at: { endOf: 'function draw' } },
      ],
      show: `let score = 0;    // at the top

text("Score: " + score, 10, 28);    // in draw()`,
      check: /text\s*\([^)]*\+/,
    },
    {
      title: 'Is the star low enough?', mins: 4,
      say: 'Start with one question: has the star fallen as low as the basket? Score a point when it has. Run it and notice the flaw: you score even when the basket is nowhere near.',
      code: `
  if (starY > 350) {
    score = score + 1;
    starY = 0;
    starX = random(20, 380);
  }`,
      at: { before: '  if (starY > height) {' },
      check: /if\s*\(\s*starY\s*>\s*\d+/,
    },
    {
      title: 'Did we catch it?', mins: 6,
      say: 'This is **collision detection**. A catch means *all* of these are true: the star is low enough, **and** it is right of the basket\'s left side, **and** it is left of the right side.\n\n`&&` means **and**: every part must be true.',
      code: '  if (starY > 350 && starX > basketX - 40 && starX < basketX + 40) {',
      at: { replace: '  if (starY > 350) {' },
      check: /if\s*\([^)]*&&[^)]*\)/,
      hint: 'Put && between each of the three comparisons.',
    },
    {
      title: 'Add lives', mins: 5,
      say: 'A missed star should cost something. Add `lives`, subtract one in the "passed the bottom" check, and display it.',
      edits: [
        { code: 'let lives = 3;', at: { after: 'let score = 0;' } },
        { code: '    lives = lives - 1;', at: { after: 'if (starY > height) {' } },
        { code: '  text("Lives: " + lives, 300, 28);', at: { after: 'text("Score: " + score, 10, 28);' } },
      ],
      show: `let lives = 3;           // at the top
lives = lives - 1;       // when the star hits the bottom
text("Lives: " + lives, 300, 28);`,
      check: /(\w+)\s*(?:=\s*\1\s*-|-=|--)/,
    },
    {
      title: 'Game over', mins: 3,
      say: 'The round should end when lives run out. `noLoop()` stops `draw()` from repeating, so everything freezes. Add this at the end of `draw()`:',
      code: `
  if (lives <= 0) {
    textSize(40);
    textAlign(CENTER);
    text("GAME OVER", 200, 200);
    noLoop();
  }`,
      at: { endOf: 'function draw' },
      check: /noLoop\s*\(\s*\)/,
    },
    {
      title: 'Or reach 20 points', mins: 3,
      say: 'The round should also end when the player reaches 20 points. `||` means **or**: the condition is true if either side is true.',
      code: '  if (lives <= 0 || score >= 20) {',
      at: { replace: '  if (lives <= 0) {' },
      check: /\|\|/,
    },
    {
      title: 'Make it get harder', mins: 5,
      say: 'A good game gets harder as you improve. Add a `fallSpeed` variable, use it in place of the `4`, and raise it a little on each catch. Then change the colors and theme so it is your game, not mine.',
      reveal: true,
      edits: [
        { code: 'let fallSpeed = 4;', at: { after: 'let lives = 3;' } },
        { code: 'starY = starY + fallSpeed;', at: { replace: 'starY = starY + 4;' } },
        { code: '    fallSpeed = fallSpeed + 0.3;', at: { after: 'score = score + 1;' } },
      ],
      show: `let fallSpeed = 4;               // at the top
starY = starY + fallSpeed;        // instead of + 4
fallSpeed = fallSpeed + 0.3;      // on each catch`,
      check: /\w+\s*(?:=\s*\w+\s*\+\s*\d*\.\d+|\+=\s*\d*\.\d+)|fallSpeed/i,
      hint: 'Create a variable for the speed, then add a small amount to it inside the catch check.',
    },
    {
      title: 'Bug hunt', mins: 4,
      reveal: true,
      say: 'Press **Add the starter code**, then catch some stars. Your score gets stuck! Add `console.log(score);` above the bug to watch the number below your game. One `=` **sets** a value, and `===` **compares** two values. Fix the `if`.',
      code: `
  // halfway message
  if (score === 5) {
    text("Halfway!", 160, 60);
  }`,
      at: { endOf: 'function draw' },
      check: /score\s*(?:===|==|>=)\s*5/,
      hint: 'Look at what is between `score` and `5` in the `if`.',
      skeleton: [
        { code: `
  // halfway message
  // TODO: Bug hunt! Catch a star and watch your score get stuck. Fix the if.
  if (score = 5) {
    text("Halfway!", 160, 60);
  }`, at: { endOf: 'function draw' } },
      ],
    },
  ],
  stretch: ['Add a bad star (a different color) that costs a life when you catch it.', 'Let players restart: look up `keyPressed()` and `loop()`.', 'Keep and show a best score.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Give the bad star its own two variables and its own catch check, which takes a life away. Then add an `if` that sends it back to the top when it falls past the bottom.', code: `// at the top
let badX = 100;
let badY = 0;

// in draw(), above your first "if" line
badY = badY + 3;
fill(255, 60, 60);
ellipse(badX, badY, 24, 24);
if (badY > 350 && badX > basketX - 40
    && badX < basketX + 40) {
  lives = lives - 1;
  badY = 0;
  badX = random(20, 380);
}` },
    { hint: 'p5 runs a function named `keyPressed()` once each time a key goes down. Put every variable back to its starting number there, then call `loop()` to start `draw()` again.', code: `// at the bottom, below draw()
function keyPressed() {
  score = 0;
  lives = 3;
  fallSpeed = 4;
  starY = 0;
  textAlign(LEFT);
  loop();
}` },
    { hint: 'Make one more variable. Whenever `score` is bigger than it, copy `score` into it. It matters once players can restart, so leave it out of your restart code.', code: `// at the top
let best = 0;

// in draw(), below your "Lives" text line
if (score > best) {
  best = score;
}
text("Best: " + best, 150, 28);` },
  ],
  reflect: 'Write out the catch check in plain English. What is one bug you found in your game? Then name one place outside this lesson where two conditions that must both be true would be useful.',
});
