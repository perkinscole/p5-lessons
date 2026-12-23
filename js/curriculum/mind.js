// THE MIND ROAD: a chase game that goes from hand-written rules to machine learning.
// Students control it with a Teachable Machine model, write nearest neighbor themselves,
// and (Beyond) compare that algorithm against a real ml5 neural network.
import { lesson } from './engine.js';

lesson({
  id: 'm1', title: 'The Bot Follows Rules', mins: 35, concepts: ['variables', 'conditionals', 'rule-based AI'], path: 'mind',
  hook: 'Welcome to the Mind Road. You will build a game with a bot that learns how you play. Today it has no learning at all: just rules you write. Finding where rules break down is the first step toward understanding AI.',
  starter: `let playerX = 60;
let playerY = 60;
let playerSize = 30;
let speed = 3;
let botX = 340;
let botY = 340;
let botSpeed = 1.5;

function setup() {
  createCanvas(400, 400);
}

function draw() {
  background(28, 32, 58);

  // player
  fill(90, 220, 200);
  noStroke();
  rect(playerX, playerY, playerSize, playerSize);
}
`,
  steps: [
    {
      title: 'What counts as AI?', mins: 3,
      say: 'Talk with a partner: is the enemy in a video game intelligent? Most game enemies just follow rules a programmer wrote. Machine learning is different: the computer finds its own rules from **examples**. You will build both, and see what each one is good at.',
    },
    {
      title: 'Walk in four directions', mins: 7,
      say: '`keyIsDown()` checks if a key is held, every frame. Up means a **smaller** `y`. Add this above `// player`, then click the canvas so it can hear your keys.',
      code: `  // movement
  if (keyIsDown(LEFT_ARROW)) {
    playerX = playerX - speed;
  }
  if (keyIsDown(RIGHT_ARROW)) {
    playerX = playerX + speed;
  }
  if (keyIsDown(UP_ARROW)) {
    playerY = playerY - speed;
  }
  if (keyIsDown(DOWN_ARROW)) {
    playerY = playerY + speed;
  }
`,
      at: { before: '// player' },
      check: /(?:keyIsDown\s*\([\s\S]*){4,}/,
    },
    {
      title: 'Stay in the arena', mins: 3,
      reveal: true,
      say: 'Keep the player in the arena. `constrain(value, low, high)` keeps a number inside a range. Use it on both `playerX` and `playerY`.',
      code: `  playerX = constrain(playerX, 0, width - playerSize);
  playerY = constrain(playerY, 0, height - playerSize);
`,
      at: { before: '// player' },
      check: /constrain\s*\(/,
      hint: 'The highest value allowed is `width - playerSize`.',
    },
    {
      title: 'Write the bot\'s rules', mins: 8,
      say: 'These four `if` statements are the bot\'s entire brain. Read them aloud: if I am left of the player, move right. Add this above `// player`.',
      code: `  // bot rules
  if (botX < playerX) { botX = botX + botSpeed; }
  if (botX > playerX) { botX = botX - botSpeed; }
  if (botY < playerY) { botY = botY + botSpeed; }
  if (botY > playerY) { botY = botY - botSpeed; }
  fill(240, 90, 110);
  rect(botX, botY, 30, 30);
`,
      at: { before: '// player' },
      check: /if\s*\(\s*botX\s*</,
    },
    {
      title: 'One number sets the pace', mins: 2,
      say: 'Every bot rule moves the bot by `botSpeed`, so that one number decides how fast it is. Change the `1.5` in `let botSpeed = 1.5;` to `4` and press Run. The bot is on you at once. Then put `1.5` back.',
    },
    {
      title: 'See the distance', mins: 4,
      say: '`dist(x1, y1, x2, y2)` gives the distance between two points, as one number. You cannot see that number unless you print it. `text` draws it just above the bot, and `round` drops the decimals. Add this below the line that draws the bot, then walk toward the bot and away, and watch the number.',
      code: `  // how far away is the player?
  fill(255);
  text(round(dist(botX, botY, playerX, playerY)), botX, botY - 6);
`,
      at: { before: '// player' },
      check: /text\s*\(\s*round\s*\(\s*dist\s*\(/,
    },
    {
      title: 'Add a rule of your own', mins: 5,
      say: 'Make the bot behave differently in some situation. For example, it could sprint when it gets close. Use `dist()` to measure how far away the player is, and change `botSpeed`.',
      reveal: true,
      code: `  // my extra rule
  if (dist(botX, botY, playerX, playerY) < 100) {
    botSpeed = 2;
  } else {
    botSpeed = 1.5;
  }

`,
      at: { before: '// bot rules' },
      check: /\{\s*botSpeed\s*=/,
      hint: 'Start with `if (dist(botX, botY, playerX, playerY) < 100) {` and set `botSpeed` to a new number inside. Around 2 is a fair sprint. Add an `else` that sets it back to 1.5.',
    },
    {
      title: 'Beat your own bot', mins: 3,
      say: 'Play until you find a way to fool the bot every time. It can never surprise you, because it only knows the rules you gave it. Could you write rules for everything a person might do?',
    },
  ],
  stretch: ['Give the bot a second mode where it runs away for a few seconds.', 'Add a second bot with different rules.', 'Make the bot move only when you are moving.'],
  stretchHelp: [
    { hint: 'Make a countdown variable. When the bot gets very close, set it to 180, which is about 3 seconds. While it counts down, a speed below zero makes the bot back away.', code: `// at the top
let fleeTime = 0;

// above // bot rules
if (dist(botX, botY, playerX, playerY) < 40) {
  fleeTime = 180;
}
if (fleeTime > 0) {
  fleeTime = fleeTime - 1;
  botSpeed = -2;
}` },
    { hint: 'A second bot needs its own two variables. This one only chases left and right. Change its rules so it acts differently from the first bot.', code: `// at the top
let bot2X = 60;
let bot2Y = 340;

// above // player
if (bot2X < playerX) { bot2X = bot2X + 1; }
if (bot2X > playerX) { bot2X = bot2X - 1; }
fill(255, 170, 90);
rect(bot2X, bot2Y, 30, 30);` },
    { hint: '`keyIsPressed` is true while any key is held down. When it is false, set the bot\'s speed to 0 just before its rules run.', code: `// above // bot rules
if (keyIsPressed === false) {
  botSpeed = 0;
}` },
  ],
  reflect: 'Name one thing that is easy for you but very hard to write rules for, like recognizing a friend\'s face. Name one thing a computer does more easily than you. Why is each one easier for that side? Then name one place outside this lesson where rules written by a person would be useful.',
});

lesson({
  id: 'm2', title: 'Catch and Dodge', mins: 35, concepts: ['collision', 'booleans', 'win and lose'], path: 'mind',
  hook: 'A chase needs stakes. Today you add something to collect, a way to get caught, and an ending. Then you playtest how fair your bot feels.',
  steps: [
    {
      title: 'Game variables', mins: 3,
      say: 'Add these at the top. `won` and `lost` start false, and any part of your game can check them.',
      code: `let score = 0;
let won = false;
let lost = false;
let coinX = 200;
let coinY = 120;`,
      at: { after: 'let botSpeed = 1.5;' },
      check: /let\s+score/,
    },
    {
      title: 'Grab a coin', mins: 8,
      say: '`dist(x1, y1, x2, y2)` gives the distance between two points. When the player reaches the coin, move it somewhere new with `random`. Add this above `// player`.',
      code: `  // coin
  fill(255, 215, 80);
  ellipse(coinX, coinY, 20, 20);
  if (dist(playerX + 15, playerY + 15, coinX, coinY) < 25) {
    score = score + 10;
    coinX = random(30, 370);
    coinY = random(30, 370);
  }
`,
      at: { before: '// player' },
      check: /coinX\s*=\s*random/,
    },
    {
      title: 'Show the score', mins: 3,
      say: 'The score goes up by 10 for each coin, but nobody can see it yet. `text` prints it, and `+` joins the words to the value. Add this at the end of `draw()`, then grab a coin and watch the number.',
      code: `
  // score and messages
  fill(255);
  textSize(18);
  text("Score: " + score, 10, 24);`,
      at: { endOf: 'function draw' },
      check: /text\s*\([^)]*score/,
    },
    {
      title: 'Getting caught', mins: 5,
      reveal: true,
      say: 'Use `dist` to set `lost` to `true` when the bot is closer than 28 to the player.',
      code: `  // caught?
  if (dist(playerX, playerY, botX, botY) < 28) {
    lost = true;
  }
`,
      at: { before: '// player' },
      check: /lost\s*=\s*true/,
      hint: '`dist` takes both spots: `playerX, playerY, botX, botY`.',
    },
    {
      title: 'Watch lost flip', mins: 3,
      say: 'Getting caught sets `lost` to `true`, but nothing on screen shows it. Type `text("lost is " + lost, 10, 50);` at the end of `draw()` and press Run. It says false. Let the bot catch you and it says true, and stays true. Then delete that line.',
    },
    {
      title: 'Win and lose messages', mins: 6,
      reveal: true,
      say: 'Press **Add the starter code**. Then finish the TODOs: winning takes 100 points, and the game should say when the player wins or loses.',
      edits: [
        { code: `  if (score >= 100) {
    won = true;
  }
`, at: { before: '// score and messages' } },
        { code: `  if (won) {
    text("You outran the bot!", 115, 200);
  }
  if (lost) {
    text("Caught!", 165, 200);
  }`, at: { endOf: 'function draw' } },
      ],
      show: `  if (score >= 100) {
    won = true;
  }

  // score and messages
  ...
  if (won) {
    text("You outran the bot!", 115, 200);
  }
  if (lost) {
    text("Caught!", 165, 200);
  }`,
      check: [/won\s*=\s*true/, /if\s*\(\s*lost\b/],
      hint: 'Write `if (score >= 100) {`, then set `won` to `true` inside it. `if (lost) {` is a whole question: `lost` is already true or false.',
      skeleton: [
        { code: `  // TODO: If score is at least 100, set won to true.
`, at: { before: '// score and messages' } },
        { code: `  // TODO: If won is true, show a winning message with text().

  // TODO: If lost is true, show a losing message.
`, at: { endOf: 'function draw' } },
      ],
    },
    {
      title: 'Playtest for fairness', mins: 7,
      say: 'Is it too easy? Too hard? Change `botSpeed` and the starting spots, then ask a neighbor to play without any hints. Watch what they try. Pick a theme too: is this a cat and mouse, a ghost, a robot?',
    },
  ],
  stretch: ['Add a power-up that freezes the bot for 3 seconds.', 'Make the coin worth more the closer the bot is.', 'Add a wall the bot does not know how to get around.'],
  stretchHelp: [
    { hint: 'Draw a power-up and check its distance like the coin. `frameCount` counts frames, about 60 a second, so adding 180 to it marks a time 3 seconds from now.', code: `// at the top
let iceX = 300;
let thawAt = 0;

// above // bot rules
fill(150, 220, 255);
rect(iceX, 80, 16, 16);
if (dist(playerX, playerY, iceX, 80) < 25) {
  thawAt = frameCount + 180;
  iceX = random(30, 370);
}
if (frameCount < thawAt) {
  botSpeed = 0;
}` },
    { hint: 'Measure how far the bot is at the moment you take the coin. A small distance means danger, so give more points. Try your own numbers.', code: `// change score = score + 10; to this
let gap = dist(botX, botY, playerX, playerY);
if (gap < 120) {
  score = score + 20;
} else {
  score = score + 10;
}` },
    { hint: 'Remember where the bot was before it moved. If its move puts it inside the wall, put it back. The bot has no rule for going around.', code: `// above // bot rules
let oldX = botX;
let oldY = botY;

// below the four bot if lines
fill(150);
rect(195, 120, 10, 160);
if (botX > 165 && botX < 205) {
  if (botY > 90 && botY < 280) {
    botX = oldX;
    botY = oldY;
  }
}` },
  ],
  reflect: 'What did your playtester try that surprised you? What rule would you need to add to handle it? Then name one place outside this lesson where checking that something is fair would be useful.',
});

lesson({
  id: 'm3', title: 'Train a Model to See You', mins: 40, concepts: ['machine learning', 'training data', 'classification'], path: 'mind',
  hook: 'Now you hand the job to machine learning. You will teach a model to recognize your gestures from examples, then use it to steer your game with your body. No rules about what a hand looks like. Just examples.',
  steps: [
    {
      title: 'Train your model', mins: 13, action: 'teachable',
      say: 'Open **Teachable Machine** and choose an Image Project with the Standard model. Make five classes, named exactly `left`, `right`, `up`, `down`, and `still`. Use your webcam to record about 30 pictures of a different gesture for each one, then press **Train Model**.\n\nTry it in the preview. When it works, choose **Export Model**, then **Upload my model**, and copy the link it gives you.',
    },
    {
      title: 'Paste in your model\'s link', mins: 2,
      say: 'This variable holds the link to your model. Add it at the top, then paste your link between the quotes. Leave the quotes empty for now if you are not ready, and the arrow keys will keep working.',
      code: 'let MODEL_URL = "";',
      at: { after: 'let botSpeed = 1.5;' },
      check: /let\s+MODEL_URL/,
    },
    {
      title: 'Connect your model', mins: 5,
      say: 'Connecting a model to a game takes some code you will learn later, so it is already written, in a file of its own. Press **Add the finished file**. Then add this line inside `setup()` to start it. After that, a variable called `label` always holds what the model sees.',
      provides: { name: 'model.js', code: `// A finished helper file. You can use it without changing it.
// It connects your Teachable Machine model to your game.

let classifier;
let video;
let label = "still";

// Start the camera and the model. After this, label holds what the model sees.
function startModel(url) {
  if (url === "") {
    return;
  }
  video = createCapture(VIDEO);
  video.size(160, 120);
  video.hide();
  classifier = ml5.imageClassifier(url + "model.json", function () {
    classifier.classifyStart(video, function (results) {
      label = results[0].label;
    });
  });
}
` },
      code: '  startModel(MODEL_URL);',
      at: { after: 'createCanvas(400, 400);' },
      check: [/imageClassifier\s*\(/, /startModel\s*\(\s*MODEL_URL/],
      hint: 'If the camera does not start, check that your browser allows it. The arrow keys still work.',
    },
    {
      title: 'Show what the model sees', mins: 3,
      say: 'Showing the model\'s answer on screen helps you tell a bad model from a bug. Add this just above `// score and messages`.',
      code: `  // what the model sees
  if (video) {
    image(video, 280, 310, 120, 90);
  }
  fill(255);
  textSize(14);
  text("Model says: " + label, 10, 390);

`,
      at: { before: '// score and messages' },
      check: /text\s*\([^)]*label/,
    },
    {
      title: 'Watch the label change', mins: 3,
      say: 'Press Run and hold up each gesture in turn. Watch the words after "Model says:" change. Then step out of the picture. The model still answers, because it always picks one of its five classes, even when none fits.',
    },
    {
      title: 'Steer left with your model', mins: 4,
      say: '`label` holds text, such as "left". `===` asks whether two things are exactly the same, so `label === "left"` is true only while the model says left. `||` means or, so the player now moves left for the key or the gesture. Change the left arrow check to this.',
      code: 'if (keyIsDown(LEFT_ARROW) || label === "left") {',
      at: { replace: 'if (keyIsDown(LEFT_ARROW)) {' },
      check: /\|\|\s*label\s*===?\s*["']left["']/,
    },
    {
      title: 'Steer the other three ways', mins: 5,
      reveal: true,
      say: 'You made the left check listen to the model. Make each of the other three arrow checks also work when `label` names that direction.',
      edits: [
        { code: 'if (keyIsDown(RIGHT_ARROW) || label === "right") {', at: { replace: 'if (keyIsDown(RIGHT_ARROW)) {' } },
        { code: 'if (keyIsDown(UP_ARROW) || label === "up") {', at: { replace: 'if (keyIsDown(UP_ARROW)) {' } },
        { code: 'if (keyIsDown(DOWN_ARROW) || label === "down") {', at: { replace: 'if (keyIsDown(DOWN_ARROW)) {' } },
      ],
      show: `if (keyIsDown(RIGHT_ARROW) || label === "right") {
...
if (keyIsDown(UP_ARROW) || label === "up") {
...
if (keyIsDown(DOWN_ARROW) || label === "down") {`,
      check: /(?:\|\|\s*label\s*===?[\s\S]*){4,}/,
      hint: 'Copy the shape of your left check: `keyIsDown(RIGHT_ARROW) || label === "right"`.',
    },
    {
      title: 'Test it on someone else', mins: 5,
      say: 'Have a partner try your model, without retraining it. Then change the lighting or background behind you. Write down when it fails. A model only knows what its examples showed it, so its mistakes tell you what was missing from your data.',
    },
  ],
  stretch: ['Add a `boost` class that makes you faster while you hold it.', 'Add a gesture that triggers a speed boost.', 'Retrain with examples from three different people, and compare.'],
  stretchHelp: [
    { hint: 'In Teachable Machine, add a class named `boost`, such as holding up a book. Train and export again. Then check for that label before the player moves.', code: `// above // movement
if (label === "boost") {
  speed = 6;
} else {
  speed = 3;
}` },
    { hint: 'Train a class for a quick gesture, such as a wave. A countdown keeps the boost going for 2 seconds after the model sees it.', code: `// at the top
let boostTime = 0;

// above // movement
if (label === "wave") {
  boostTime = 120;
}
if (boostTime > 0) {
  boostTime = boostTime - 1;
  speed = 6;
} else {
  speed = 3;
}` },
    { hint: 'Ask three people to add examples to every class, then train and export again. Let each one play. Watch if the label matches what they do.', code: `// above // score and messages
textSize(40);
text(label, 150, 60);` },
  ],
  reflect: 'Your model is a simplified model of "reading a gesture." What did it pay attention to that it should not have? What did you, the human, have to do that the machine could not do alone? Then name one place outside this lesson where learning from examples would be useful.',
  rubric: [
    { id: 'works', label: 'It runs', levels: ['Crashes or empty', 'Runs, model not connected', 'Model steers the game', 'Model steers it reliably'] },
    { id: 'concept', label: 'Understands training', levels: ['Cannot explain it', 'Describes the steps', 'Explains how examples shape results', 'Improved results by changing the data'] },
    { id: 'own', label: 'Testing', levels: ['Not tested', 'Tested on self only', 'Tested on another person', 'Tested several conditions and explained failures'] },
  ],
});

lesson({
  id: 'm4', title: 'Restart and Repeat', mins: 35, concepts: ['functions', 'for loops'], path: 'mind',
  hook: 'You have been writing functions since Forest Maker, so now put them to work in your own game. Then you meet the for loop, which draws a hundred things from one line.',
  steps: [
    {
      title: 'Write a resetGame function', mins: 7,
      reveal: true,
      say: 'Use what you learned in Forest Maker: write a function called `resetGame` at the bottom that puts every starting value back. Look at your variables and decide which ones change during play.',
      code: `function resetGame() {
  playerX = 60;
  playerY = 60;
  botX = 340;
  botY = 340;
  score = 0;
  won = false;
  lost = false;
}`,
      at: { end: true },
      check: /function\s+resetGame/,
      hint: 'Check each variable at the top of your code. If it changes while the game runs, reset it here.',
    },
    {
      title: 'Press R to restart', mins: 4,
      reveal: true,
      say: 'p5 calls `keyPressed()` once per key press. Write your own `keyPressed()` at the bottom that calls `resetGame()` when `key === "r"`.',
      code: `function keyPressed() {
  if (key === "r") {
    resetGame();
  }
}`,
      at: { end: true },
      check: [/function\s+keyPressed/, /resetGame\s*\(\s*\)\s*;/],
    },
    {
      title: 'Your first for loop', mins: 8,
      say: 'A **for loop** repeats code while counting. It has three parts:\n\n`for (start; keep going while; change each time)`\n\nDraw a row of markers along the top of the arena. Add this just below `background`.',
      code: `
  // arena lights
  fill(70, 80, 130);
  noStroke();
  for (let x = 10; x < width; x = x + 40) {
    ellipse(x, 8, 8, 8);
  }`,
      at: { after: 'background(28, 32, 58);' },
      check: /for\s*\(\s*let\s+\w+\s*=/,
      hint: 'Separate the three parts with semicolons, not commas.',
    },
    {
      title: 'See the counter', mins: 3,
      say: 'The loop\'s variable `x` holds a different number on each pass. Type `text(x, x, 30);` inside the loop\'s `{ }`, below the `ellipse` line, and press Run. Each of the lights shows the value `x` had when it was drawn. Then delete that line.',
    },
    {
      title: 'Change the step', mins: 2,
      say: 'The last part of the loop, `x = x + 40`, is how far `x` jumps each pass. Change the `40` to `80` and press Run. Half as many lights are drawn. Then put `40` back.',
    },
    {
      title: 'Loop with math', mins: 7,
      reveal: true,
      say: 'Below your lights, use a for loop to scatter 40 small floor dots. Try an `x` of `(i * 97) % 400` and a `y` of `(i * 53) % 400`. `%` gives the remainder, which wraps big numbers back onto the canvas, so the pattern looks random but is not.',
      code: `
  // floor dots
  fill(50, 56, 95);
  for (let i = 0; i < 40; i = i + 1) {
    ellipse((i * 97) % 400, (i * 53) % 400, 4, 4);
  }`,
      at: { after: 'ellipse(x, 8, 8, 8);\n  }' },
      check: /(?:for\s*\([\s\S]*){2,}/,
    },
    {
      title: 'Your scenery', mins: 4,
      say: 'Use a loop to add scenery that fits your theme. Change the numbers and watch how the pattern changes.',
    },
  ],
  stretch: ['Use a loop inside a loop to draw a grid.', 'Make the dots pulse using `frameCount`.', 'Show "Press R to try again" when the game ends.'],
  stretchHelp: [
    { hint: 'Put one loop inside another. The outer loop steps across the screen. For each step, the inner loop goes all the way down.', code: `// above // movement
fill(60, 70, 120);
for (let gx = 0; gx < 400; gx = gx + 40) {
  for (let gy = 0; gy < 400; gy = gy + 40) {
    rect(gx, gy, 4, 4);
  }
}` },
    { hint: '`frameCount % 30` counts from 0 to 29 again and again. Use it to make a size that grows and snaps back, and draw the dots at that size.', code: `// above // floor dots
let pulse = 3 + (frameCount % 30) / 6;

// change the floor dots ellipse line to this
ellipse((i * 97) % 400, (i * 53) % 400,
  pulse, pulse);` },
    { hint: 'The game is over when `won` or `lost` is true. Check for either one, then show the message under the others.', code: `// at the end of draw()
if (won || lost) {
  textSize(16);
  text("Press R to try again", 120, 230);
}` },
  ],
  reflect: 'How does `resetGame` make your code easier to change? What does each of the three parts of a for loop do? Then name one place outside this lesson where a loop would be useful.',
});

lesson({
  id: 'm5', title: 'A Bot That Remembers', mins: 40, concepts: ['arrays', 'objects', 'nearest neighbor'], path: 'mind',
  hook: 'Time to write a machine learning algorithm yourself. Your bot will remember what you did in every spot, and then guess what you will do next by finding the most similar moment. That idea is called nearest neighbor.',
  steps: [
    {
      title: 'A list of memories', mins: 4,
      say: 'An **array** is an ordered list inside `[ ]`. Each memory will be an **object**, which bundles values under one name: `{ x: 10, y: 20, move: "left" }`. Choosing what to record is how you describe a moment to a computer. Add these at the top.',
      code: 'let memories = [];\nlet lastMove = "";',
      at: { after: 'let MODEL_URL = "";' },
      check: /let\s+memories\s*=\s*\[\s*\]/,
    },
    {
      title: 'Notice each move', mins: 5,
      reveal: true,
      say: 'Whenever the player moves, store the direction in `lastMove`. Add one line inside each of your four movement checks, using `"left"`, `"right"`, `"up"`, or `"down"`.',
      edits: [
        { code: '    lastMove = "left";', at: { after: 'playerX = playerX - speed;' } },
        { code: '    lastMove = "right";', at: { after: 'playerX = playerX + speed;' } },
        { code: '    lastMove = "up";', at: { after: 'playerY = playerY - speed;' } },
        { code: '    lastMove = "down";', at: { after: 'playerY = playerY + speed;' } },
      ],
      show: `playerX = playerX - speed;
lastMove = "left";      // and the same for right, up, and down`,
      check: /(?:lastMove\s*=\s*"\w+"[\s\S]*){4,}/,
    },
    {
      title: 'Record a memory', mins: 6,
      say: '`push` adds an item to the end of a list. Every 15 frames, if the player has moved, save where they were and what they did. `frameCount % 15 === 0` is true once every 15 frames. Add this above `// bot rules`.',
      code: `  // remember what the player does
  if (frameCount % 15 === 0 && lastMove !== "") {
    memories.push({ x: playerX, y: playerY, move: lastMove });
    lastMove = "";
  }

`,
      at: { before: '// bot rules' },
      check: /memories\.push\s*\(\s*\{/,
    },
    {
      title: 'Count them', mins: 2,
      say: 'Type `text(memories.length, 10, 60);` at the end of `draw()` and press Run. Walk around and watch the number climb, one for each memory saved. Stand still and it stops. Then delete that line.',
    },
    {
      title: 'See the memories', mins: 5,
      reveal: true,
      say: 'Draw a small dot for every memory, using a for loop that runs to `memories.length`. Read each one with `memories[i]`. Put it just above `// player`. Then play, and watch your habits appear on the floor.',
      code: `  // show the memories
  fill(120, 130, 220);
  for (let i = 0; i < memories.length; i = i + 1) {
    ellipse(memories[i].x + 15, memories[i].y + 15, 6, 6);
  }
`,
      at: { before: '// player' },
      check: /memories\s*\[\s*\w+\s*\]/,
    },
    {
      title: 'Write nearest neighbor', mins: 10,
      reveal: true,
      say: 'Here is the algorithm: look through every memory, find the one where the player was closest to where they are now, and guess they will do the same thing again. Press **Add the starter code**, then finish the TODO.',
      code: `function predictMove() {
  let closest = null;
  let closestDist = Infinity;
  for (let i = 0; i < memories.length; i = i + 1) {
    let d = dist(playerX, playerY, memories[i].x, memories[i].y);
    if (d < closestDist) {
      closestDist = d;
      closest = memories[i];
    }
  }
  if (closest === null) {
    return "";
  }
  return closest.move;
}`,
      at: { end: true },
      skeleton: [{ code: `function predictMove() {
  let closest = null;
  let closestDist = Infinity;
  for (let i = 0; i < memories.length; i = i + 1) {
    let d = dist(playerX, playerY, memories[i].x, memories[i].y);
    // TODO: If d is smaller than closestDist, this memory is the new closest.
    // Update both closestDist and closest.

  }
  if (closest === null) {
    return "";
  }
  return closest.move;
}`, at: { end: true } }],
      check: [/closestDist\s*=\s*d\b/, /closest\s*=\s*memories\s*\[/],
      hint: 'This is the same "best so far" idea as finding a high score.',
    },
    {
      title: 'Get a guess', mins: 2,
      say: 'Type `text(predictMove(), 10, 60);` at the end of `draw()` and press Run. Walk to a place you have been before. It prints the move the bot expects from you there. Then delete that line.',
    },
    {
      title: 'Let the bot use it', mins: 6,
      reveal: true,
      say: 'Instead of chasing where you are, the bot should head for where it predicts you will be. Replace the four chase rules. Make `targetX` and `targetY` start at the player, shift them 60 dots in the guessed direction, and chase that point.',
      code: `  let guess = predictMove();
  let targetX = playerX;
  let targetY = playerY;
  if (guess === "left") { targetX = playerX - 60; }
  if (guess === "right") { targetX = playerX + 60; }
  if (guess === "up") { targetY = playerY - 60; }
  if (guess === "down") { targetY = playerY + 60; }
  if (botX < targetX) { botX = botX + botSpeed; }
  if (botX > targetX) { botX = botX - botSpeed; }
  if (botY < targetY) { botY = botY + botSpeed; }
  if (botY > targetY) { botY = botY - botSpeed; }`,
      at: { replace: `  if (botX < playerX) { botX = botX + botSpeed; }
  if (botX > playerX) { botX = botX - botSpeed; }
  if (botY < playerY) { botY = botY + botSpeed; }
  if (botY > playerY) { botY = botY - botSpeed; }` },
      check: /predictMove\s*\(\s*\)\s*;/,
      hint: 'If guess is "", the target simply stays on the player, which is the old behavior.',
    },
  ],
  stretch: ['Use the 3 nearest memories, and take the most common move.', 'Forget old memories once the list passes 200.', 'Also record where the bot is, and see if predictions change.'],
  stretchHelp: [
    { hint: '`sort` puts a copy of the list in order, nearest first. If the second and third agree, they win the vote. Then call `predictThree()` where the bot calls `predictMove()`.', code: `// at the bottom
function predictThree() {
  let near = memories.slice();
  near.sort(function (a, b) {
    let da = dist(playerX, playerY, a.x, a.y);
    let db = dist(playerX, playerY, b.x, b.y);
    return da - db;
  });
  if (near.length < 3) { return ""; }
  if (near[1].move === near[2].move) {
    return near[1].move;
  }
  return near[0].move;
}` },
    { hint: '`shift()` removes the first item in a list, which is the oldest memory. Do it each time the list is too long.', code: `// below your memories.push line
if (memories.length > 200) {
  memories.shift();
}` },
    { hint: 'Give each memory two more properties for the bot\'s place. Then add the bot\'s distance when you measure how close a memory is.', code: `// change your memories.push line to this
memories.push({
  x: playerX, y: playerY,
  bx: botX, by: botY, move: lastMove
});

// in predictMove(), below the let d line
d = d + dist(botX, botY,
  memories[i].bx, memories[i].by);` },
  ],
  reflect: 'What attributes did you record about each moment? What did you leave out, and how might that make the bot\'s guesses worse? Then name one place outside this lesson where guessing from the most similar past example would be useful.',
});

lesson({
  id: 'm6', title: 'A Real Neural Network', mins: 35, concepts: ['neural networks', 'training', 'comparing algorithms'], path: 'mind',
  hook: 'Your bot already learns by looking things up. A neural network learns differently: it adjusts thousands of numbers until it fits your data. Today you train one on your own gameplay, and find out which approach predicts you better.',
  steps: [
    {
      title: 'Two ways to learn', mins: 4,
      say: 'Nearest neighbor keeps every example and searches them each time. A neural network studies the examples once during **training**, then answers quickly without them. Predict which will guess your moves better, and write down why.',
    },
    {
      title: 'Build and train the network', mins: 10,
      say: '`addData` gives it one example: the inputs, and the right answer. `normalizeData` scales the numbers so they are easier to learn from. `train` runs through the examples 30 times, each pass called an **epoch**. Add these variables at the top and this function at the bottom.',
      edits: [
        { code: 'let brain;\nlet brainReady = false;\nlet brainGuess = "";', at: { after: 'let lastMove = "";' } },
        { code: `function trainBrain() {
  if (memories.length < 20) {
    return;
  }
  brain = ml5.neuralNetwork({ task: "classification" });
  for (let i = 0; i < memories.length; i = i + 1) {
    let m = memories[i];
    brain.addData([m.x, m.y], [m.move]);
  }
  brain.normalizeData();
  brain.train({ epochs: 30 }, whenTrained);
}

function whenTrained() {
  brainReady = true;
}`, at: { end: true } },
      ],
      show: `let brain;               // at the top
let brainReady = false;
let brainGuess = "";

// at the bottom:
function trainBrain() {
  if (memories.length < 20) {
    return;
  }
  brain = ml5.neuralNetwork({ task: "classification" });
  for (let i = 0; i < memories.length; i = i + 1) {
    let m = memories[i];
    brain.addData([m.x, m.y], [m.move]);
  }
  brain.normalizeData();
  brain.train({ epochs: 30 }, whenTrained);
}

function whenTrained() {
  brainReady = true;
}`,
      check: [/neuralNetwork\s*\(/, /\.train\s*\(/],
    },
    {
      title: 'Press T to train', mins: 3,
      reveal: true,
      say: 'Call `trainBrain()` when the player presses T. Add a new `if` inside your `keyPressed()`. Play until you have 20 or more memory dots, then press T.',
      code: `  if (key === "t") {
    trainBrain();
  }`,
      at: { after: 'function keyPressed() {' },
      check: /key\s*===?\s*"t"/,
    },
    {
      title: 'Ask the network', mins: 6,
      say: 'Asking takes a moment, so `classify` calls a function when the answer is ready. We ask four times a second. Add the `if` inside your memory block, right after the line that checks `frameCount % 15`, and the function at the bottom.',
      edits: [
        { code: `  if (brainReady && frameCount % 15 === 0) {
    brain.classify([playerX, playerY], gotGuess);
  }
`, at: { before: '// remember what the player does' } },
        { code: `function gotGuess(results) {
  brainGuess = results[0].label;
}`, at: { end: true } },
      ],
      show: `if (brainReady && frameCount % 15 === 0) {
  brain.classify([playerX, playerY], gotGuess);
}

// at the bottom:
function gotGuess(results) {
  brainGuess = results[0].label;
}`,
      check: /\.classify\s*\(/,
    },
    {
      title: 'Keep score for both', mins: 6,
      reveal: true,
      say: 'Which algorithm is better? Count it. Create `tests`, `nearestRight`, and `brainRight`, all 0, at the top. Just before you push a new memory, compare each algorithm\'s guess with `lastMove`, the move that really happened. Only count once the network is ready.',
      edits: [
        { code: 'let tests = 0;\nlet nearestRight = 0;\nlet brainRight = 0;', at: { after: 'let brainGuess = "";' } },
        { code: `    if (brainReady) {
      tests = tests + 1;
      if (predictMove() === lastMove) { nearestRight = nearestRight + 1; }
      if (brainGuess === lastMove) { brainRight = brainRight + 1; }
    }`, at: { before: 'memories.push({ x: playerX' } },
      ],
      show: `let tests = 0;           // at the top
let nearestRight = 0;
let brainRight = 0;

// just before memories.push:
if (brainReady) {
  tests = tests + 1;
  if (predictMove() === lastMove) { nearestRight = nearestRight + 1; }
  if (brainGuess === lastMove) { brainRight = brainRight + 1; }
}`,
      check: /brainRight\s*(?:=\s*brainRight\s*\+|\+=|\+\+)/,
    },
    {
      title: 'Declare a winner', mins: 6,
      reveal: true,
      say: 'Show both scores on screen above `// score and messages` using `text()`. Then play for two minutes. Compare the scores with the prediction you wrote down. Would the winner still win with less data?',
      code: `  fill(255);
  textSize(14);
  text("Nearest: " + nearestRight + "  Network: " + brainRight + "  of " + tests, 10, 44);

`,
      at: { before: '// score and messages' },
      check: /text\s*\([^)]*brainRight/,
    },
  ],
  stretch: ['Try 10 epochs and 100 epochs. What changes?', 'Add `score` as a third input. Does it help?', 'Let the bot use whichever algorithm has the better score so far.'],
  stretchHelp: [
    { hint: 'Change the number of epochs, train with T, and watch the Network count. Setting the counts back to 0 after training makes each test fair.', code: `// in trainBrain(), change the train line
brain.train({ epochs: 10 }, whenTrained);

// inside whenTrained()
tests = 0;
nearestRight = 0;
brainRight = 0;` },
    { hint: 'Each memory must hold the score too. The network needs the same three numbers when it learns and when it guesses, so change all three places.', code: `// change your memories.push line to this
memories.push({
  x: playerX, y: playerY,
  pts: score, move: lastMove
});

// in trainBrain(), change addData to this
brain.addData([m.x, m.y, m.pts], [m.move]);

// change your brain.classify line to this
brain.classify(
  [playerX, playerY, score], gotGuess);` },
    { hint: 'You already count how often each one is right. Compare the two counts, and switch the bot\'s guess when the network is ahead.', code: `// change let guess = predictMove(); to this
let guess = predictMove();
if (brainRight > nearestRight) {
  guess = brainGuess;
}` },
  ],
  reflect: 'Which algorithm won, and by how much? Name one reason you might still choose the other one, such as speed, memory, or being able to explain its answer. Then name one place outside this lesson where comparing two methods with evidence would be useful.',
});

lesson({
  id: 'm7', title: 'Rival Bots', mins: 40, concepts: ['classes', 'objects', 'abstraction'], path: 'mind',
  hook: 'One rule-following bot and one learning bot, side by side. Classes let you build many bots from one blueprint, and see which kind is harder to escape.',
  steps: [
    {
      title: 'A Bot class', mins: 12,
      reveal: true,
      say: 'You built classes at the last Crossing. Write a class called `Bot` at the bottom. Its constructor takes `x`, `y`, and `smart`, which is true or false. Give it an `update()` method that chases the player, using `predictMove()` only if `smart` is true. Give it a `show()` method that draws smart bots in a different color.',
      code: `class Bot {
  constructor(x, y, smart) {
    this.x = x;
    this.y = y;
    this.smart = smart;
  }

  update() {
    let targetX = playerX;
    let targetY = playerY;
    if (this.smart) {
      let guess = predictMove();
      if (guess === "left") { targetX = playerX - 60; }
      if (guess === "right") { targetX = playerX + 60; }
      if (guess === "up") { targetY = playerY - 60; }
      if (guess === "down") { targetY = playerY + 60; }
    }
    if (this.x < targetX) { this.x = this.x + 1; }
    if (this.x > targetX) { this.x = this.x - 1; }
    if (this.y < targetY) { this.y = this.y + 1; }
    if (this.y > targetY) { this.y = this.y - 1; }
  }

  show() {
    if (this.smart) {
      fill(200, 120, 255);
    } else {
      fill(255, 170, 90);
    }
    rect(this.x, this.y, 26, 26);
  }
}`,
      at: { end: true },
      check: /class\s+Bot\s*\{[\s\S]*constructor/,
      hint: 'Your bot rules already have this logic. Change botX to this.x, and use a speed of 1 so a crowd stays fair.',
    },
    {
      title: 'Make the rivals', mins: 6,
      reveal: true,
      say: 'Create an empty list called `rivals` at the top. In `setup()`, use `new Bot(...)` to add one smart bot and one that is not. Classes must be used after the code has loaded, which is why this happens in `setup()`.',
      edits: [
        { code: 'let rivals = [];', at: { after: 'let lastMove = "";' } },
        { code: '  rivals.push(new Bot(40, 340, true));\n  rivals.push(new Bot(340, 40, false));', at: { after: 'createCanvas(400, 400);' } },
      ],
      show: `let rivals = [];       // at the top

// in setup():
rivals.push(new Bot(40, 340, true));
rivals.push(new Bot(340, 40, false));`,
      check: /new\s+Bot\s*\(/,
    },
    {
      title: 'Run the rivals', mins: 8,
      reveal: true,
      say: 'Above `// player`, loop over `rivals`. Ask each one to `update()` and `show()`. If one touches the player, set `lost` to true.',
      code: `  // rivals
  for (let i = 0; i < rivals.length; i = i + 1) {
    rivals[i].update();
    rivals[i].show();
    if (dist(rivals[i].x, rivals[i].y, playerX, playerY) < 26) {
      lost = true;
    }
  }
`,
      at: { before: '// player' },
      check: /rivals\s*\[\s*\w+\s*\]\s*\.\s*update\s*\(/,
    },
    {
      title: 'Fix the restart', mins: 4,
      reveal: true,
      say: 'In `resetGame`, empty `rivals` and build them again, so they start from their corners. Notice that `memories` stays: the bots keep what they learned between rounds.',
      code: `  rivals = [];
  rivals.push(new Bot(40, 340, true));
  rivals.push(new Bot(340, 40, false));`,
      at: { after: '  score = 0;' },
      check: /function\s+resetGame[\s\S]*rivals\s*=\s*\[\s*\]/,
    },
    {
      title: 'Which one catches you?', mins: 10,
      say: 'Play several rounds and keep a tally of which bot catches you. Does the smart bot get better as more dots appear? Change the balance of smart and simple bots until the game feels good. Then try playing in a completely new pattern, and see what happens to the smart bot.',
    },
  ],
  stretch: ['Give each bot its own speed property.', 'Make bots that use the neural network instead.', 'Add a bot that learns only from the last 30 memories.'],
  stretchHelp: [
    { hint: 'Add a property in the constructor, so each bot gets its own. Then use it in `update()` in place of each 1.', code: `// inside the Bot constructor
this.speed = random(0.5, 2);

// in update(), change each 1 like this
if (this.x < targetX) {
  this.x = this.x + this.speed;
}` },
    { hint: 'The network\'s latest guess is kept in `brainGuess`. Let a smart bot use it once the network is trained. Press T in the game to train.', code: `// in Bot update(), below the let guess line
if (brainReady) {
  guess = brainGuess;
}` },
    { hint: '`slice(-30)` gives a copy of the last 30 items in a list. Swap it in while this bot guesses, then put the full list back.', code: `// in setup() and in resetGame()
rivals.push(new Bot(200, 340, "recent"));

// in Bot update(), below the let guess line
if (this.smart === "recent") {
  let all = memories;
  memories = memories.slice(-30);
  guess = predictMove();
  memories = all;
}` },
  ],
  reflect: 'What happened to the smart bot when you changed how you played? What does that tell you about AI systems trained on old data? Then name one place outside this lesson where a blueprint that makes many things would be useful.',
});

lesson({
  id: 'm8', title: 'Is It Fair?', mins: 40, concepts: ['evaluating models', '2D arrays', 'AI ethics'], path: 'mind',
  hook: 'People use machine learning to decide things that matter. Saying "it works" is not enough: you need to know where it fails, and who gets hurt when it does. Today you measure your model the way professionals do.',
  steps: [
    {
      title: 'Accuracy can hide things', mins: 5,
      say: 'Imagine a model that is right 95% of the time. Now imagine the 5% are nearly all one group of people. A single number hid the problem. A **confusion table** shows what the model guessed against what really happened, so you can see exactly where it goes wrong.',
    },
    {
      title: 'A table in a list of lists', mins: 5,
      say: 'A **2D array** is a list of lists: one row for each real move, one column for each guess. Add this at the top.',
      code: `let MOVES = ["left", "right", "up", "down"];
let confusion = [
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
];`,
      at: { after: 'let lastMove = "";' },
      check: /let\s+confusion\s*=\s*\[\s*\[/,
    },
    {
      title: 'Count each guess', mins: 8,
      reveal: true,
      say: 'Write a function called `recordGuess(actual, guessed)` at the bottom. Use `MOVES.indexOf()` to turn each word into a row or column number. If the guess is not in the list, `indexOf` gives -1, so stop there. Otherwise add 1 to `confusion[row][col]`.',
      code: `function recordGuess(actual, guessed) {
  let row = MOVES.indexOf(actual);
  let col = MOVES.indexOf(guessed);
  if (row === -1 || col === -1) {
    return;
  }
  confusion[row][col] = confusion[row][col] + 1;
}`,
      at: { end: true },
      check: /confusion\s*\[\s*\w+\s*\]\s*\[\s*\w+\s*\]\s*(?:=|\+\+|\+=)/,
    },
    {
      title: 'Collect the results', mins: 4,
      reveal: true,
      say: 'Just before you push a new memory, call `recordGuess` with the move that really happened and what `predictMove()` guessed.',
      code: '    recordGuess(lastMove, predictMove());',
      at: { before: 'memories.push({ x: playerX' },
      check: /recordGuess\s*\(\s*\w+\s*,\s*\w+\s*\(/,
    },
    {
      title: 'Draw the table', mins: 10,
      reveal: true,
      say: 'A loop inside a loop visits every cell. Press **Add the starter code**, then finish the TODO so each cell shows its count. The diagonal, where row equals column, is where the guess was right.',
      code: `  // confusion table
  textSize(11);
  for (let row = 0; row < 4; row = row + 1) {
    for (let col = 0; col < 4; col = col + 1) {
      if (row === col) {
        fill(120, 240, 170);
      } else {
        fill(255);
      }
      text(confusion[row][col], 290 + col * 26, 60 + row * 18);
    }
  }

`,
      at: { before: '// score and messages' },
      skeleton: [{ code: `  // confusion table
  textSize(11);
  for (let row = 0; row < 4; row = row + 1) {
    for (let col = 0; col < 4; col = col + 1) {
      if (row === col) {
        fill(120, 240, 170);
      } else {
        fill(255);
      }
      // TODO: Use text() to draw confusion[row][col].
      // Put it at x = 290 + col * 26 and y = 60 + row * 18.

    }
  }

`, at: { before: '// score and messages' } }],
      check: /text\s*\(\s*confusion\s*\[/,
    },
    {
      title: 'Who does it fail for?', mins: 8,
      say: 'Play, then read your table: which move does it confuse most? Now swap seats. The bot learned from you, so how well does it predict your partner?\n\nThen go back to your Teachable Machine model. Test it with people who look different from you, or in different light. Discuss who a system like this would work poorly for, if it were used for something important like unlocking a door or grading a test.',
    },
  ],
  stretch: ['Calculate and display accuracy as a percentage.', 'Compare the tables for nearest neighbor and your neural network.', 'Find a news story about an AI system that treated people unfairly.'],
  stretchHelp: [
    { hint: 'Right guesses sit on the diagonal, where row and column match. Add those up, add up every cell, then divide one by the other.', code: `// above // confusion table
let right = 0;
let total = 0;
for (let r = 0; r < 4; r = r + 1) {
  right = right + confusion[r][r];
  for (let c = 0; c < 4; c = c + 1) {
    total = total + confusion[r][c];
  }
}
if (total > 0) {
  let pct = round(100 * right / total);
  text("Accuracy: " + pct + "%", 280, 140);
}` },
    { hint: 'Copy down the table as it is now. Make this change, run again, and press T after 20 memories. The new table shows the network\'s guesses.', code: `// change your recordGuess line to this
if (brainReady) {
  recordGuess(lastMove, brainGuess);
}` },
    { hint: 'Search for "AI bias" with a topic like hiring or face recognition. Ask who was treated unfairly and why. These labels show which move your own bot gets wrong most.', code: `// below // confusion table
textSize(11);
fill(255);
for (let n = 0; n < 4; n = n + 1) {
  text(MOVES[n], 250, 60 + n * 18);
}` },
  ],
  reflect: 'If a school used a model like yours to make a real decision, who could be harmed by its mistakes? What would you want checked before it was used? Then name one place outside this lesson where measuring who a system fails for would be useful.',
});
