// THE HIGH ROAD: a side-view platformer, built up one lesson at a time.
import { lesson } from './engine.js';

lesson({
  id: 'p1', title: 'Gravity Is a Number', mins: 35, concepts: ['variables', 'physics simulation'], path: 'platformer',
  hook: 'Welcome to the High Road. Over the coming weeks you will build a whole platformer. It starts with one surprising idea: gravity is just a number you add every frame.',
  starter: `let playerX = 180;
let playerY = 100;
let playerSize = 40;

function setup() {
  createCanvas(400, 400);
}

function draw() {
  background(135, 206, 235);

  // ground
  fill(90, 160, 80);
  noStroke();
  rect(0, 360, 400, 40);

  // player
  fill(230, 80, 80);
  rect(playerX, playerY, playerSize, playerSize);
}
`,
  steps: [
    {
      title: 'Add falling speed', mins: 5,
      say: 'To fall realistically, the player needs a **velocity**: how fast they move each frame. Gravity changes the velocity, and velocity changes the position. Add these below your other variables. `VY` stands for velocity in y.',
      code: 'let playerVY = 0;\nlet gravity = 0.6;',
      at: { after: 'let playerSize = 40;' },
      check: /let\s+\w*[vV][yY]?\w*\s*=/,
    },
    {
      title: 'Make it fall', mins: 6,
      say: 'Every frame, gravity speeds up the fall, then the fall moves the player. Add this at the start of `draw()`, right after `background`. Run it and watch them speed up as they drop.',
      code: `
  // physics
  playerVY = playerVY + gravity;
  playerY = playerY + playerVY;`,
      at: { after: 'background(135, 206, 235);' },
      check: /playerY\s*(?:=\s*playerY\s*\+|\+=)/,
    },
    {
      title: 'Watch the speed grow', mins: 3,
      say: 'You can see the player fall, but not the number that makes them fall. Type `text("playerVY is " + round(playerVY), 10, 24);` at the end of `draw()` and press Run. The number grows every frame. Then delete that line.',
    },
    {
      title: 'Turn gravity down', mins: 2,
      say: 'Change `let gravity = 0.6;` to `let gravity = 0.1;` and press Run. The player drifts down, because less is added to the speed each frame. Then put `0.6` back.',
    },
    {
      title: 'Remember if you can jump', mins: 3,
      reveal: true,
      say: 'Soon the player needs to know whether they are standing on something. Make a variable called `onGround` that starts as `false`. A **boolean** can only be `true` or `false`.',
      code: 'let onGround = false;',
      at: { after: 'let gravity = 0.6;' },
      check: /let\s+onGround|let\s+\w+\s*=\s*(?:true|false)/,
      hint: 'Use `let`, like your other variables, with the value `false`.',
    },
    {
      title: 'Land on the ground', mins: 7,
      reveal: true,
      say: 'The player falls straight through the floor. The ground starts at `y = 360`, and the feet are at `playerY + playerSize`. If the feet pass the ground, put the player back on top, stop the fall, and set `onGround` to `true`.',
      code: `
  // landing on the ground
  if (playerY + playerSize > 360) {
    playerY = 360 - playerSize;
    playerVY = 0;
    onGround = true;
  }`,
      at: { after: 'playerY = playerY + playerVY;' },
      check: /if\s*\([^)]*playerSize[^)]*>/,
      hint: 'Inside an `if`, set `playerY` to `360 - playerSize`, and set `playerVY` to 0.',
    },
    {
      title: 'Up is a minus', mins: 2,
      say: 'Change `let playerVY = 0;` to `let playerVY = -12;` and press Run. The player shoots up first, because a negative velocity makes `y` smaller, and smaller `y` is higher. Then put `0` back.',
    },
    {
      title: 'Jump!', mins: 5,
      say: '`keyPressed()` is a special function p5 calls once each time a key goes down. A jump is one big **negative** velocity, because up means smaller y. Gravity then slowly brings the player back. Add this below `draw()`:',
      code: `function keyPressed() {
  if (key === " " && onGround) {
    playerVY = -12;
    onGround = false;
  }
}`,
      at: { end: true },
      check: [/function\s+keyPressed/, /=\s*-\s*\d/],
      hint: 'Click on the canvas first so it can hear your keys, then press the space bar.',
    },
    {
      title: 'Tune the feel', mins: 2,
      say: 'Change `gravity` and the jump strength until it feels good to you. Floaty? Snappy? Try a moon level at 0.2. Game designers spend ages on exactly this. Pick the values you like best.',
    },
  ],
  stretch: ['Change the player\'s color while in the air.', 'Add a double jump by counting jumps instead of using a boolean.', 'Make a short tap jump lower than a long press. Look up `keyReleased()`.'],
  stretchHelp: [
    { hint: '`onGround` is false while the player is in the air. Use an `if` and an `else` to pick one of two `fill` colors before the player is drawn.', code: `// change your player fill line to this
if (onGround) {
  fill(230, 80, 80);
} else {
  fill(80, 120, 230);
}` },
    { hint: 'Count each jump in a variable. Let the player jump while the count is under 2, and set the count back to 0 when they land.', code: `// at the top
let jumps = 0;

// in draw(), under onGround = true;
jumps = 0;

// change the if in keyPressed() to this
if (key === " " && jumps < 2) {
  playerVY = -12;
  jumps = jumps + 1;
}` },
    { hint: '`keyReleased()` runs once when a key is let go. If the player is still going up then, `playerVY` is below 0. Make it smaller to cut the jump short.', code: `// at the bottom
function keyReleased() {
  if (playerVY < 0) {
    playerVY = playerVY / 2;
  }
}` },
  ],
  reflect: 'Explain in your own words how gravity, velocity, and position connect. Which values did you pick, and why? Then name one place outside this lesson where a value that changes a little every moment would be useful.',
});

lesson({
  id: 'p2', title: 'Run and Land', mins: 35, concepts: ['keyboard input', 'compound conditions'], path: 'platformer',
  hook: 'Your hero can jump but not go anywhere. Today they learn to run, and they get their first platform to land on.',
  steps: [
    {
      title: 'Run left and right', mins: 5,
      say: '`keyPressed()` fires once per press. For holding a key down, use `keyIsDown()` inside `draw()`, which checks every frame. Add this above `// physics`:',
      code: `  // running
  if (keyIsDown(LEFT_ARROW)) {
    playerX = playerX - 4;
  }
  if (keyIsDown(RIGHT_ARROW)) {
    playerX = playerX + 4;
  }
`,
      at: { before: '// physics' },
      check: /keyIsDown\s*\(/,
    },
    {
      title: 'Change the running speed', mins: 2,
      say: 'The `4` is how far the player moves each frame. Change the `4` in `playerX = playerX + 4;` to `10` and press Run. Running right is now much faster than running left. Then put `4` back.',
    },
    {
      title: 'Stay on the screen', mins: 4,
      reveal: true,
      say: 'Keep the player on the screen. `constrain(value, low, high)` keeps a number inside a range. Use it on `playerX`, after your running code.',
      code: '  playerX = constrain(playerX, 0, width - playerSize);\n',
      at: { before: '// physics' },
      check: /constrain\s*\(/,
      hint: 'The highest `playerX` allowed is `width - playerSize`.',
    },
    {
      title: 'Describe a platform', mins: 5,
      reveal: true,
      say: 'A platform is a rectangle, so it needs four numbers. Make variables named `platX`, `platY`, `platW`, and `platH`. Then draw it just after the ground.',
      edits: [
        { code: 'let platX = 220;\nlet platY = 260;\nlet platW = 120;\nlet platH = 20;', at: { after: 'let onGround = false;' } },
        { code: `
  // platform
  fill(140, 90, 50);
  rect(platX, platY, platW, platH);`, at: { after: 'rect(0, 360, 400, 40);' } },
      ],
      show: `let platX = 220;
let platY = 260;
let platW = 120;
let platH = 20;

// in draw(), after the ground:
fill(140, 90, 50);
rect(platX, platY, platW, platH);`,
      check: /rect\s*\(\s*plat/,
      hint: 'Try 220, 260, 120, and 20. Then use all four in one `rect`.',
    },
    {
      title: 'Airborne by default', mins: 3,
      say: 'The player should count as in the air unless something is holding them up. Set `onGround` to false each frame just before the landing check, and the ground or platform will set it back to true.',
      code: '  onGround = false;',
      at: { before: '// landing on the ground' },
      check: /onGround\s*=\s*false[\s\S]*onGround\s*=\s*true/,
    },
    {
      title: 'Watch onGround flip', mins: 3,
      say: 'You cannot see `onGround`, only what it lets the player do. Type `text("onGround is " + onGround, 10, 24);` at the end of `draw()` and press Run. Jump, and watch it say false in the air and true on the ground. Then delete that line.',
    },
    {
      title: 'Land on the platform', mins: 9,
      say: 'This is the longest condition you have written. A landing needs all of these:\n\n- The player is **falling** (`playerVY >= 0`)\n- The player is horizontally over the platform (two checks)\n- The player\'s feet are at the platform\'s top\n\nBreaking a long condition across lines makes it easier to read. Add it just above `// ground`.',
      code: `  // landing on the platform
  if (playerVY >= 0 &&
      playerX + playerSize > platX &&
      playerX < platX + platW &&
      playerY + playerSize >= platY &&
      playerY + playerSize <= platY + platH + playerVY) {
    playerY = platY - playerSize;
    playerVY = 0;
    onGround = true;
  }
`,
      at: { before: '// ground' },
      check: /if\s*\([\s\S]*?&&[\s\S]*?&&[\s\S]*?&&/,
      hint: 'Try removing the "falling" part, run it, and jump up through the platform to see why it matters.',
    },
    {
      title: 'Why falling matters', mins: 2,
      say: 'Delete the line `if (playerVY >= 0 &&` and type `if (` in its place. Run it and jump up under the platform: the player snaps onto it from below. Put `playerVY >= 0 &&` back, so only a falling player can land.',
    },
    {
      title: 'Pick your theme', mins: 2,
      say: 'This is **your** platformer. Is it a jungle, a castle, a candy world? Change the background, ground, and platform colors to fit your idea. A better hero is coming soon.',
    },
  ],
  stretch: ['Move the platform slowly left and right using a speed variable.', 'Add a second platform with four more variables, and notice how annoying that is. Arrays will fix it soon!', 'Add a run boost while holding Shift.'],
  stretchHelp: [
    { hint: 'Make a speed variable and add it to `platX` every frame. When the platform goes too far one way, flip the speed so it comes back.', code: `// at the top
let platSpeed = 1;

// above // physics
platX = platX + platSpeed;
if (platX < 100 || platX > 280) {
  platSpeed = -platSpeed;
}` },
    { hint: 'Make four new variables and draw a second rectangle with them. Then copy your whole landing `if` and change the four names in the copy.', code: `// at the top
let plat2X = 40;
let plat2Y = 180;
let plat2W = 100;
let plat2H = 20;

// under your platform rect line
rect(plat2X, plat2Y, plat2W, plat2H);` },
    { hint: 'Keep the running speed in a variable. Make it bigger while `keyIsDown(SHIFT)` is true, then use the variable where your two running lines say 4.', code: `// above // running
let runSpeed = 4;
if (keyIsDown(SHIFT)) {
  runSpeed = 8;
}

// in the LEFT_ARROW if
playerX = playerX - runSpeed;

// in the RIGHT_ARROW if
playerX = playerX + runSpeed;` },
  ],
  reflect: 'Pick one line of the platform condition. What goes wrong if you remove it? Then name one place outside this lesson where keeping a number inside limits would be useful.',
});

lesson({
  id: 'p3', title: 'Coins, Spikes, Flags', mins: 40, concepts: ['dist()', 'booleans', 'win and lose'], path: 'platformer',
  hook: 'Right now you have a toy. A game needs something to want and something to fear. Today you add a reward, a danger, and an ending.',
  steps: [
    {
      title: 'Set up game variables', mins: 3,
      say: 'Add these at the top. We start with `won` and `lost` as false. Every part of your game can check them.',
      code: `let score = 0;
let won = false;
let lost = false;
let coinX = 280;
let coinY = 220;
let coinTaken = false;
let spikeX = 120;
let goalX = 360;`,
      at: { after: 'let platH = 20;' },
      check: /let\s+score/,
    },
    {
      title: 'Draw the coin', mins: 3,
      say: 'A coin is a small yellow circle at `coinX`, `coinY`. Add this above `// player`:',
      code: `  // coin
  fill(255, 210, 50);
  ellipse(coinX, coinY, 20, 20);
`,
      at: { before: '// player' },
      check: /ellipse\s*\(\s*coinX/,
    },
    {
      title: 'How far is the coin?', mins: 3,
      say: '`dist(x1, y1, x2, y2)` gives the distance between two points, as one number. Type `text(round(dist(playerX, playerY, coinX, coinY)), 10, 24);` at the end of `draw()` and press Run. Walk toward the coin and watch the number shrink. Then delete that line.',
    },
    {
      title: 'Grab the coin', mins: 7,
      say: 'A small distance means the player is touching the coin. `!` means **not**, so `!coinTaken` is true while the coin is still there. Replace your two coin lines with this, so the coin is drawn and checked only until it is taken:',
      code: `  if (!coinTaken) {
    fill(255, 210, 50);
    ellipse(coinX, coinY, 20, 20);
    if (dist(playerX + playerSize / 2, playerY + playerSize / 2, coinX, coinY) < 30) {
      coinTaken = true;
      score = score + 10;
    }
  }
`,
      at: { replace: '  fill(255, 210, 50);\n  ellipse(coinX, coinY, 20, 20);\n' },
      check: [/dist\s*\(/, /!\s*\w+/],
    },
    {
      title: 'Add a spike', mins: 7,
      say: 'Spikes are triangles sitting on the ground. Touching one sets `lost`. We test a smaller box than the triangle, which feels fairer to players.',
      code: `  // spike
  fill(90);
  triangle(spikeX, 360, spikeX + 30, 360, spikeX + 15, 325);
  if (playerX + playerSize > spikeX + 5 &&
      playerX < spikeX + 25 &&
      playerY + playerSize > 330) {
    lost = true;
  }
`,
      at: { before: '// player' },
      check: /lost\s*=\s*true/,
    },
    {
      title: 'Plant the flag', mins: 7,
      reveal: true,
      say: 'Draw a flag at `goalX`. The player wins only if the coin is taken **and** the player has reached the flag. Set `won` to `true` when both happen.',
      code: `  // goal flag
  fill(60);
  rect(goalX, 280, 6, 80);
  fill(255, 90, 160);
  triangle(goalX + 6, 280, goalX + 6, 305, goalX + 36, 292);
  if (coinTaken && playerX + playerSize > goalX) {
    won = true;
  }
`,
      at: { before: '// player' },
      check: /won\s*=\s*true/,
      hint: 'Join two conditions with `&&`: `coinTaken` and `playerX + playerSize > goalX`.',
    },
    {
      title: 'Show what happened', mins: 6,
      reveal: true,
      say: 'Press **Add the starter code** to show the score. Then finish the TODOs, so the game says when the player wins or loses.',
      code: `
  // score and messages
  fill(0);
  textSize(18);
  text("Score: " + score, 10, 24);
  if (won) {
    text("You made it!", 150, 200);
  }
  if (lost) {
    text("Ouch! Spikes!", 150, 200);
  }`,
      at: { endOf: 'function draw' },
      check: /if\s*\(\s*(?:won|lost)/,
      hint: 'Write `if (won) {`, then use `text` inside it.',
      skeleton: [
        { code: `
  // score and messages
  fill(0);
  textSize(18);
  text("Score: " + score, 10, 24);
  // TODO: If won is true, show a winning message with text().

  // TODO: If lost is true, show a losing message.
`, at: { endOf: 'function draw' } },
      ],
    },
    {
      title: 'Playtest your level', mins: 4,
      say: 'Move the coin, spike, and flag so getting through feels satisfying. Try to beat it. Then ask a neighbor to try it without any hints, and watch what they do.',
    },
  ],
  stretch: ['Add a second coin and require both.', 'Add a moving spike.', 'Make the coin bob up and down using `sin(frameCount * 0.1)`.'],
  stretchHelp: [
    { hint: 'The second coin needs its own true-or-false variable. This draws it and makes the flag ask for both. Copy your `dist` check for the new coin\'s spot.', code: `// at the top
let coin2Taken = false;

// above // spike
if (!coin2Taken) {
  fill(255, 210, 50);
  ellipse(70, 330, 20, 20);
}

// change your goal if to this
if (coinTaken && coin2Taken &&
    playerX + playerSize > goalX) {
  won = true;
}` },
    { hint: 'The spike is drawn from `spikeX`, so change `spikeX` a little every frame. Flip the speed when it has gone far enough.', code: `// at the top
let spikeSpeed = -1;

// under // spike
spikeX = spikeX + spikeSpeed;
if (spikeX < 60 || spikeX > 200) {
  spikeSpeed = -spikeSpeed;
}` },
    { hint: '`sin` gives a number that swings smoothly between -1 and 1. Multiply it to make the swing bigger, then add it to the coin\'s `y`.', code: `// change your coin's ellipse line to this
let bob = sin(frameCount * 0.1) * 8;
ellipse(coinX, coinY + bob, 20, 20);` },
  ],
  reflect: 'What did your playtester do that surprised you? Then name one place outside this lesson where a true-or-false value would be useful.',
});

lesson({
  id: 'p4', title: 'Restart and Repeat', mins: 35, concepts: ['functions', 'for loops'], path: 'platformer',
  hook: 'You have been writing functions since Forest Maker, so now put them to work in your own game. Then you meet the for loop, which lets one line of code draw a hundred things.',
  steps: [
    {
      title: 'Write a resetGame function', mins: 7,
      reveal: true,
      say: 'Right now the only way to replay is to press Run. Use what you learned in Forest Maker: write a function called `resetGame` at the bottom that puts every starting value back. Look at your variables and decide which ones change during play.',
      code: `function resetGame() {
  playerX = 180;
  playerY = 100;
  playerVY = 0;
  score = 0;
  won = false;
  lost = false;
  coinTaken = false;
}`,
      at: { end: true },
      check: /function\s+resetGame/,
      hint: 'Check each variable at the top of your code. If it changes while the game runs, reset it here.',
    },
    {
      title: 'Press R to restart', mins: 4,
      reveal: true,
      say: 'Make the game call `resetGame()` when the player presses R. Put a new `if` inside your `keyPressed()` that checks whether `key === "r"`.',
      code: `  if (key === "r") {
    resetGame();
  }`,
      at: { after: 'function keyPressed() {' },
      check: /resetGame\s*\(\s*\)\s*;/,
    },
    {
      title: 'Your first for loop', mins: 8,
      say: 'A **for loop** repeats code while counting. It has three parts:\n\n`for (start; keep going while; change each time)`\n\nReplace the plain ground rectangle with a row of tiles. Read it as: start `x` at 0, keep going while `x` is under the width, and add 40 each time.',
      code: `for (let x = 0; x < width; x = x + 40) {
    rect(x, 360, 38, 40);
  }`,
      at: { replace: 'rect(0, 360, 400, 40);' },
      check: /for\s*\(\s*let\s+\w+\s*=/,
      hint: 'Separate the three parts with semicolons, not commas.',
    },
    {
      title: 'See the counter', mins: 3,
      say: 'The loop\'s variable `x` holds a different number on each pass. Type `text(x, x + 8, 350);` inside the loop\'s `{ }`, below the `rect` line, and press Run. Each of the tiles shows the value `x` had when it was drawn. Then delete that line.',
    },
    {
      title: 'Change the step', mins: 2,
      say: 'The last part of the loop, `x = x + 40`, is how far `x` jumps each pass. Change the `40` to `80` and press Run. Half as many tiles are drawn. Then put `40` back.',
    },
    {
      title: 'Loop with math', mins: 7,
      reveal: true,
      say: 'Just after `background`, draw a row of 5 clouds with a for loop that counts `i` from 0 to 4. Work out each cloud\'s `x` from `i`, such as `40 + i * 80`. For a zig-zag, add `(i % 2) * 30` to `y`. `%` gives the remainder, so `i % 2` flips between 0 and 1.',
      code: `
  // clouds
  fill(255);
  noStroke();
  for (let i = 0; i < 5; i = i + 1) {
    ellipse(40 + i * 80, 50 + (i % 2) * 30, 70, 30);
  }`,
      at: { after: 'background(135, 206, 235);' },
      check: /(?:for\s*\([\s\S]*){2,}/,
    },
    {
      title: 'Your scenery', mins: 4,
      say: 'Use a loop to add scenery that fits your theme: fence posts, trees, lava bubbles, castle bricks. Change the numbers and watch how the pattern changes.',
    },
  ],
  stretch: ['Use a loop inside a loop to draw a brick wall.', 'Make the clouds drift using `frameCount`.', 'Show a "Press R to try again" message when the game ends.'],
  stretchHelp: [
    { hint: 'The outside loop counts rows and the inside loop counts the bricks in one row. Use both counters to place each brick.', code: `// above // running
fill(170, 90, 70);
for (let row = 0; row < 4; row = row + 1) {
  for (let col = 0; col < 5; col = col + 1) {
    rect(col * 32, 280 + row * 20, 30, 18);
  }
}` },
    { hint: '`frameCount` grows by 1 every frame, so adding it to a cloud\'s `x` slides the cloud along. The `%` sends a cloud back to the left when it leaves.', code: `// change your cloud ellipse line to these
let drift = frameCount * 0.5;
let cx = (40 + i * 80 + drift) % 480;
ellipse(cx - 40, 50 + (i % 2) * 30, 70, 30);` },
    { hint: 'The game has ended when `won` or `lost` is true. Check for either one and draw the words under your other messages.', code: `// at the end of draw()
if (won || lost) {
  text("Press R to try again", 120, 230);
}` },
  ],
  reflect: 'How many lines of code would your ground tiles take without a loop? What would you change to make the tiles half as wide? Then name one place outside this lesson where a loop would be useful.',
});

lesson({
  id: 'p5', title: 'A World of Platforms', mins: 35, concepts: ['arrays', 'objects', 'looping over arrays'], path: 'platformer',
  hook: 'One platform took four variables. A real level needs dozens. Today you learn the data structure that makes big worlds possible.',
  steps: [
    {
      title: 'Meet objects', mins: 6,
      say: 'An **object** bundles related values under one name: `{ x: 220, y: 260 }`. You read them with a dot: `plat.x`.\n\nAn **array** is an ordered list inside `[ ]`. Put them together and you get a list of platforms! Replace your four platform variables with this:',
      code: `let platforms = [
  { x: 220, y: 260, w: 120, h: 20 },
  { x: 40, y: 200, w: 100, h: 20 },
  { x: 220, y: 130, w: 100, h: 20 },
];`,
      at: { replace: 'let platX = 220;\nlet platY = 260;\nlet platW = 120;\nlet platH = 20;' },
      check: /let\s+\w+\s*=\s*\[\s*\{/,
    },
    {
      title: 'Draw them all', mins: 7,
      say: '`platforms.length` is how many items the list has, and `platforms[0]` is the **first**, because counting starts at 0. A loop visits each one in turn. Replace your old `rect` with this:',
      code: `for (let i = 0; i < platforms.length; i = i + 1) {
    let p = platforms[i];
    rect(p.x, p.y, p.w, p.h);
  }`,
      at: { replace: 'rect(platX, platY, platW, platH);' },
      check: /\.length/,
    },
    {
      title: 'Land on any of them', mins: 10,
      reveal: true,
      say: 'Your old landing check only knows about one platform. Wrap it in a loop like the one you just wrote, and use `p.x`, `p.y`, `p.w`, and `p.h` in place of the old variables. Your game will work again when this is done.',
      code: `// landing on the platforms
  for (let i = 0; i < platforms.length; i = i + 1) {
    let p = platforms[i];
    if (playerVY >= 0 &&
        playerX + playerSize > p.x &&
        playerX < p.x + p.w &&
        playerY + playerSize >= p.y &&
        playerY + playerSize <= p.y + p.h + playerVY) {
      playerY = p.y - playerSize;
      playerVY = 0;
      onGround = true;
    }
  }`,
      at: { replace: `// landing on the platform
  if (playerVY >= 0 &&
      playerX + playerSize > platX &&
      playerX < platX + platW &&
      playerY + playerSize >= platY &&
      playerY + playerSize <= platY + platH + playerVY) {
    playerY = platY - playerSize;
    playerVY = 0;
    onGround = true;
  }` },
      check: /(?:\.length[\s\S]*){2,}/,
      hint: 'Copy your drawing loop first. Then move the whole landing check inside it.',
    },
    {
      title: 'Look inside the list', mins: 3,
      say: 'Type `text(platforms.length, 10, 50);` at the end of `draw()` and press Run. It prints 3, the number of platforms. Change `platforms.length` to `platforms[0].y` and it prints the first platform\'s `y`. Then delete that line.',
    },
    {
      title: 'Add one line, get a platform', mins: 4,
      reveal: true,
      say: 'Add a fourth platform by writing one more `{ }` line in your array, with `x`, `y`, `w`, and `h`. Press Run. You added a platform with **one line**, and all your loops handled it automatically. This is why programmers love arrays.',
      code: '  { x: 150, y: 310, w: 60, h: 15 },',
      at: { after: '{ x: 220, y: 130, w: 100, h: 20 },' },
      check: /(?:\{\s*x\s*:[\s\S]*){4,}/,
      hint: 'You need at least 4 platforms in the array. Do not forget the comma at the end of each line.',
    },
    {
      title: 'Design your climb', mins: 5,
      say: 'Rearrange the platforms into a level. The jump reaches about 120 dots high, so plan a route that is possible but takes some skill.',
    },
  ],
  stretch: ['Give each platform a `color` property and use it when drawing.', 'Add a `speed` property to make some platforms move.', 'Add a platform that disappears after you land on it.'],
  stretchHelp: [
    { hint: 'Add `color` to every platform in your list. Then, in the loop that draws them, set the fill from the platform just before its `rect`.', code: `// change each platform in your list like this
let platforms = [
  { x: 220, y: 260, w: 120, h: 20,
    color: "orange" },
];

// in the // platform loop, above rect
fill(p.color);` },
    { hint: 'Give every platform a `speed`, with 0 for the ones that stay still. In the drawing loop, add the speed to `p.x` and flip it at the edges.', code: `// change each platform in your list like this
let platforms = [
  { x: 40, y: 200, w: 100, h: 20, speed: 1 },
];

// in the // platform loop, above rect
p.x = p.x + p.speed;
if (p.x < 0 || p.x + p.w > width) {
  p.speed = -p.speed;
}` },
    { hint: 'Give one platform a `life` number that counts down while the player stands on it. When it reaches 0, move that platform far off the screen.', code: `// change one platform in your list like this
let platforms = [
  { x: 40, y: 200, w: 100, h: 20, life: 30 },
];

// in the landing loop, under onGround = true;
if (p.life > 0) {
  p.life = p.life - 1;
  if (p.life === 0) {
    p.y = 999;
  }
}` },
  ],
  reflect: 'What is the difference between `platforms[0]` and `platforms.length`? Then name one place outside this lesson where a list of things would be useful.',
});

lesson({
  id: 'p6', title: 'Coin Rush', mins: 35, concepts: ['array methods', 'removing while looping'], path: 'platformer',
  hook: 'One coin is a chore, and twenty coins scattered along a route is a reason to explore. Today your list changes as the game runs.',
  steps: [
    {
      title: 'Build the coin list', mins: 7,
      reveal: true,
      say: 'Replace the three old coin variables with a list called `coins`. Start with `let coins = makeCoins();`, then write a function called `makeCoins()` that **returns** a list of at least three `{ x, y }` objects. Now a restart can bring every coin back.',
      code: `let coins = makeCoins();

function makeCoins() {
  return [
    { x: 280, y: 220 },
    { x: 90, y: 160 },
    { x: 270, y: 90 },
  ];
}
`,
      at: { replace: 'let coinX = 280;\nlet coinY = 220;\nlet coinTaken = false;' },
      check: /return\s*\[/,
    },
    {
      title: 'Loop backward and remove', mins: 12,
      say: 'When a coin is collected, it should leave the list. `splice(i, 1)` removes 1 item at position `i`.\n\nHere is a sneaky bug: removing an item slides everything after it down one place, so a forward loop would skip the next coin. Looping **backward** avoids it. Replace your old coin block:',
      code: `// coins
  fill(255, 210, 50);
  for (let i = coins.length - 1; i >= 0; i = i - 1) {
    let c = coins[i];
    ellipse(c.x, c.y, 20, 20);
    if (dist(playerX + playerSize / 2, playerY + playerSize / 2, c.x, c.y) < 30) {
      coins.splice(i, 1);
      score = score + 10;
    }
  }`,
      at: { replace: `// coin
  if (!coinTaken) {
    fill(255, 210, 50);
    ellipse(coinX, coinY, 20, 20);
    if (dist(playerX + playerSize / 2, playerY + playerSize / 2, coinX, coinY) < 30) {
      coinTaken = true;
      score = score + 10;
    }
  }` },
      check: /\.splice\s*\(/,
    },
    {
      title: 'Fix the flag', mins: 4,
      reveal: true,
      say: '`coinTaken` no longer exists, so the flag needs a new rule: you can only win when the list is **empty**. How can you tell that a list is empty? Change the `if` for your flag.',
      code: 'if (coins.length === 0 && playerX + playerSize > goalX) {',
      at: { replace: 'if (coinTaken && playerX + playerSize > goalX) {' },
      check: /\.length\s*===?\s*0/,
    },
    {
      title: 'Fix the restart', mins: 3,
      reveal: true,
      say: 'Your `resetGame` still mentions `coinTaken`. Have it fetch a fresh list instead, using the function you wrote.',
      code: 'coins = makeCoins();',
      at: { replace: 'coinTaken = false;' },
      check: /^\s*\w+\s*=\s*\w+\s*\(\s*\)\s*;/m,
    },
    {
      title: 'Spread them out', mins: 9,
      say: 'Place at least **six** coins so collecting them means visiting your whole level. Add a coins-left counter to the screen using `coins.length`, so players know how many remain.',
      reveal: true,
      edits: [
        { code: `    { x: 180, y: 300 },
    { x: 360, y: 240 },
    { x: 60, y: 330 },`, at: { after: '{ x: 270, y: 90 },' } },
        { code: '  text("Coins left: " + coins.length, 240, 24);', at: { after: 'text("Score: " + score, 10, 24);' } },
      ],
      show: `{ x: 180, y: 300 },    // more coins in makeCoins()

text("Coins left: " + coins.length, 240, 24);`,
      check: /text\s*\([^)]*\.length/,
      hint: 'Use text() with "Coins left: " + coins.length.',
    },
  ],
  stretch: ['Add a big rare coin worth 50 points by giving coins a `value` property.', 'Make spikes into an array too.', 'Use `coins.push()` to spawn a bonus coin when you land on a certain platform.'],
  stretchHelp: [
    { hint: 'Give every coin in `makeCoins()` a `value`, and make one of them 50. Then use `c.value` for the coin\'s size and for the points.', code: `// in makeCoins(), give every coin a value
function makeCoins() {
  return [
    { x: 280, y: 220, value: 10 },
    { x: 90, y: 160, value: 50 },
  ];
}

// in the // coins loop, use the value
let coinSize = 10 + c.value / 2;
ellipse(c.x, c.y, coinSize, coinSize);
score = score + c.value;` },
    { hint: 'Make a list of spike positions. Put your spike code inside a loop that sets `spikeX` to each one in turn, so the same code draws them all.', code: `// at the top
let spikes = [120, 300];

// put this loop around your // spike code
let count = spikes.length;
for (let i = 0; i < count; i = i + 1) {
  spikeX = spikes[i];
  // your spike code goes here
}` },
    { hint: 'In the landing loop, `i` says which platform the player is standing on. Push one new coin the first time it is the platform you picked.', code: `// at the top
let bonusGiven = false;

// in the landing loop, under onGround = true;
if (i === 2 && !bonusGiven) {
  coins.push({ x: 350, y: 100 });
  bonusGiven = true;
}

// inside resetGame()
bonusGiven = false;` },
  ],
  reflect: 'Why does the backward loop avoid skipping coins? Try drawing it on paper with 3 coins. Then name one place outside this lesson where adding to and removing from a list would be useful.',
});

lesson({
  id: 'p7', title: 'Levels as Text', mins: 40, concepts: ['classes', '2D data', 'nested loops'], path: 'platformer',
  hook: 'Pros do not type coordinates for every platform. They paint levels with letters, and a program builds the world. Today your level becomes something you can draw on a keyboard.',
  steps: [
    {
      title: 'A Coin class', mins: 9,
      reveal: true,
      say: 'You built classes at the last Crossing. Write a class called `Coin` at the bottom. Its constructor takes `x` and `y`. Give it a `show()` method that draws the coin, and a `touches()` method that **returns** whether the player is within 30 dots of it.',
      code: `class Coin {
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }

  show() {
    fill(255, 210, 50);
    ellipse(this.x, this.y, 20, 20);
  }

  touches() {
    return dist(playerX + playerSize / 2, playerY + playerSize / 2, this.x, this.y) < 30;
  }
}`,
      at: { end: true },
      check: /class\s+Coin\s*\{/,
      hint: 'Your coin loop already has the drawing and the dist() check. Move them here, and use this.x and this.y.',
    },
    {
      title: 'Draw a level with letters', mins: 7,
      say: 'Each string is a row. Each character is one 40-by-40 tile: `#` is a platform, `c` is a coin, and `.` is empty air. This is a **2D** data structure: a list of rows, each a list of characters. Add this at the top:',
      code: `let level = [
  "..........",
  "..........",
  "...c...c..",
  "..###.###.",
  ".........c",
  "c.......##",
  "##.c......",
  "...##.....",
  "..........",
];
`,
      at: { top: true },
      check: /let\s+\w+\s*=\s*\[\s*"/,
    },
    {
      title: 'Build the world with nested loops', mins: 11,
      say: 'A loop inside a loop visits every tile: the outer one picks a row, and the inner one walks across it. `level[row][col]` reads a single character. Multiply by 40 to turn tile numbers into pixels. Add this at the bottom:',
      code: `function buildLevel() {
  platforms = [];
  coins = [];
  for (let row = 0; row < level.length; row = row + 1) {
    for (let col = 0; col < level[row].length; col = col + 1) {
      let tile = level[row][col];
      if (tile === "#") {
        platforms.push({ x: col * 40, y: row * 40, w: 40, h: 20 });
      }
      if (tile === "c") {
        coins.push(new Coin(col * 40 + 20, row * 40 + 20));
      }
    }
  }
}`,
      at: { end: true },
      check: [/for[\s\S]*for[\s\S]*\[\s*\w+\s*\]\s*\[\s*\w+\s*\]/, /new\s+\w+\s*\(/],
    },
    {
      title: 'Use the class', mins: 5,
      reveal: true,
      say: 'The coins are `Coin` objects now. In your coin loop, replace the drawing line and the `dist` check so each coin handles itself, using `c.show()` and `c.touches()`.',
      edits: [
        { code: `c.show();
    if (c.touches()) {`, at: { replace: `ellipse(c.x, c.y, 20, 20);
    if (dist(playerX + playerSize / 2, playerY + playerSize / 2, c.x, c.y) < 30) {` } },
      ],
      show: `c.show();
if (c.touches()) {`,
      check: /\.\w+\s*\(\s*\)\s*\)\s*\{/,
    },
    {
      title: 'Plug it in', mins: 3,
      reveal: true,
      say: 'Call `buildLevel()` in `setup()`, and again in `resetGame()` in place of `coins = makeCoins();`.',
      edits: [
        { code: '  buildLevel();', at: { replace: '  coins = makeCoins();' } },
        { code: '  buildLevel();', at: { after: 'createCanvas(400, 400);' } },
      ],
      show: `// in setup():
buildLevel();

// in resetGame(), instead of coins = makeCoins();
buildLevel();`,
      check: /(?:^\s*buildLevel\s*\(\s*\)\s*;[\s\S]*){2,}/m,
    },
    {
      title: 'Paint your own level', mins: 5,
      say: 'Change the letters to design your level. No math needed: just move characters around, run it, and try to play it. Make sure every coin can be reached.',
    },
  ],
  stretch: ['Add `^` as a spike tile using an array of spikes.', 'Add `G` to place the goal flag from the map.', 'Make a second level and switch to it when the first is finished.'],
  stretchHelp: [
    { hint: 'Type a `^` in your `level` map. Have `buildLevel()` push a spot into a `spikes` list, then loop over the list in `playGame()` to draw and check each spike.', code: `// at the top
let spikes = [];

// in buildLevel(), under coins = [];
spikes = [];

// in buildLevel(), under the other tile ifs
if (tile === "^") {
  spikes.push({ x: col * 40, y: row * 40 });
}` },
    { hint: 'Type a `G` somewhere in your `level` map. When `buildLevel()` reads that letter, it can set `goalX` from the column it is in.', code: `// in buildLevel(), under the other tile ifs
if (tile === "G") {
  goalX = col * 40;
}` },
    { hint: 'Copy your whole `level` list and name the copy `level2`. When the first level is finished, point `level` at the copy and build the world again.', code: `// under your level list. Then copy the list,
// name the copy level2 and change its rows
let level1 = level;

// in the goal if, in place of won = true;
if (level === level2) {
  won = true;
}
level = level2;
buildLevel();

// inside resetGame(), above buildLevel();
level = level1;` },
  ],
  reflect: 'What is easier about making a level this way? What is harder? Then name one place outside this lesson where a grid of data would be useful.',
});

lesson({
  id: 'p8', title: 'Endless Cliffs', mins: 40, concepts: ['algorithms', 'procedural generation', 'camera'], path: 'platformer',
  hook: 'Time for your first real algorithm. Instead of designing a level, you will write the instructions for generating one, so every play is different and every jump is still possible.',
  steps: [
    {
      title: 'Add a camera', mins: 8,
      say: 'A camera is an illusion: the player stays near the middle of the screen while the world slides. `translate(x, y)` shifts everything drawn after it. `push()` and `pop()` save and restore that shift, so the score stays pinned to the screen.',
      edits: [
        { code: 'let cameraX = 0;', at: { after: 'let onGround = false;' } },
        { code: `
  // camera follows the player
  cameraX = playerX - 150;
  push();
  translate(-cameraX, 0);`, at: { after: 'background(135, 206, 235);' } },
        { code: '  pop();\n', at: { before: '// score and messages' } },
      ],
      show: `let cameraX = 0;           // at the top

// right after background():
cameraX = playerX - 150;
push();
translate(-cameraX, 0);

// just before // score and messages:
pop();`,
      check: [/translate\s*\(/, /push\s*\(\s*\)[\s\S]*pop\s*\(\s*\)/],
    },
    {
      title: 'Unlock the right edge', mins: 3,
      reveal: true,
      say: 'The player is still stuck inside 400 dots. Keep the left limit and remove the right one by replacing your `constrain` line. `max(a, b)` gives whichever is larger.',
      code: 'playerX = max(playerX, 0);',
      at: { replace: 'playerX = constrain(playerX, 0, width - playerSize);' },
      check: /max\s*\(/,
    },
    {
      title: 'Follow the ground', mins: 5,
      reveal: true,
      say: 'Ground tiles need to appear wherever the camera is looking. Change the start of your ground loop so `x` begins at the camera\'s position, snapped to a multiple of 40 using `floor`. Keep going until `cameraX + width`.',
      code: 'for (let x = floor(cameraX / 40) * 40; x < cameraX + width; x = x + 40) {',
      at: { replace: 'for (let x = 0; x < width; x = x + 40) {' },
      check: /floor\s*\(\s*cameraX/,
    },
    {
      title: 'The generator algorithm', mins: 14,
      reveal: true,
      say: 'An **algorithm** is a precise recipe. Ours is a **random walk**: start somewhere, take a random step, then repeat.\n\nThe important part is the **constraints**. Your jump travels about 160 dots across and 120 up, so every gap must stay under 90 and every height change under 70. Press **Add the starter code**, then finish the two TODOs. They are the steps of the walk.',
      code: `function generateWorld() {
  platforms = [];
  coins = [];
  let x = 420;
  let y = 280;
  for (let i = 0; i < 30; i = i + 1) {
    let w = random(80, 140);
    platforms.push({ x: x, y: y, w: w, h: 20 });
    if (random() < 0.6) {
      coins.push(new Coin(x + w / 2, y - 30));
    }
    x = x + w + random(40, 90);
    y = constrain(y + random(-70, 70), 120, 320);
  }
  goalX = x;
}`,
      at: { end: true },
      check: [/random\s*\(/, /\.push\s*\(/, /\bx\s*(?:=\s*x\s*\+|\+=)[^;)]*random/, /\by\s*(?:=|\+=)[^;]*random/],
      hint: 'For TODO 1, your line starts with x = x + w. For TODO 2, you can write y = constrain(y + random(-70, 70), 120, 320);',
      skeleton: [
        { code: `function generateWorld() {
  platforms = [];
  coins = [];
  let x = 420;
  let y = 280;
  for (let i = 0; i < 30; i = i + 1) {
    let w = random(80, 140);
    platforms.push({ x: x, y: y, w: w, h: 20 });
    if (random() < 0.6) {
      coins.push(new Coin(x + w / 2, y - 30));
    }

    // TODO 1: Move x past this platform (add w), and across a random gap of 40 to 90.

    // TODO 2: Change y by a random amount from -70 to 70.
    // Then use constrain() to keep y between 120 and 320.
  }
  goalX = x;
}`, at: { end: true } },
      ],
    },
    {
      title: 'Switch to the generator', mins: 5,
      reveal: true,
      say: 'Call `generateWorld()` everywhere you called `buildLevel()`. Also change the flag so it only cares about reaching the end, since not every coin must be collected.',
      edits: [
        { code: 'generateWorld();', at: { replace: 'buildLevel();' } },
        { code: 'generateWorld();', at: { replace: 'buildLevel();' } },
        { code: 'if (playerX + playerSize > goalX) {', at: { replace: 'if (coins.length === 0 && playerX + playerSize > goalX) {' } },
      ],
      show: `// in setup() and resetGame():
generateWorld();

// the flag check:
if (playerX + playerSize > goalX) {`,
      check: /generateWorld\s*\(\s*\)\s*;/,
    },
    {
      title: 'Lava below!', mins: 5,
      reveal: true,
      say: 'Without danger, you could just walk along the ground. Inside your ground landing check, set `lost` to true if `playerX` is past 420, which is the end of the starting area.',
      code: `    if (playerX > 420) {
      lost = true;
    }`,
      at: { after: 'playerY = 360 - playerSize;' },
      check: /lost\s*=\s*true[\s\S]*lost\s*=\s*true/,
    },
  ],
  stretch: ['Make gaps grow as you travel further, while keeping them possible.', 'Use `randomSeed(n)` so a "daily level" is the same for everyone.', 'Add moving platforms that the generator places sometimes.'],
  stretchHelp: [
    { hint: 'The loop counter `i` is bigger for platforms further along. Add a little of it to each gap, and use `min` to stop a gap growing too wide to jump.', code: `// in generateWorld(), change your
// x = x + w line to these
let gap = random(40, 90) + i * 2;
x = x + w + min(gap, 130);` },
    { hint: '`randomSeed` makes `random` give the same numbers in the same order every time. Seed it with a number made from the date to get a new level each day.', code: `// at the start of generateWorld()
randomSeed(day() + month() * 31);` },
    { hint: 'Give every platform a `sway` number, most of them 0. In the drawing loop, use `sin` to slide a platform left and right by its sway.', code: `// in generateWorld(), change your
// platforms.push line to these
let sway = 0;
if (random() < 0.3) {
  sway = 1;
}
platforms.push({ x: x, y: y, w: w, h: 20,
  sway: sway });

// in the // platform loop, above rect
p.x = p.x + sin(frameCount * 0.05) * p.sway;` },
  ],
  reflect: 'What would break if you removed the constraints from the random walk? Test it and explain what happened. Then name one place outside this lesson where rules that make something new each time would be useful.',
});
