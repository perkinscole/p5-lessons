// BASE CAMP: everyone takes these six lessons together before the first fork.
import { inFunction, lesson } from './engine.js';

lesson({
  id: 't1', title: 'Hello, Canvas', mins: 40, concepts: ['coordinates', 'code blocks', 'function calls', 'color'],
  hook: 'Every game you have ever played is a grid of tiny dots. Today you learn to tell the computer exactly where to put them, and you draw your first scene.',
  starter: `function setup() {
  createCanvas(400, 400);
}

function draw() {
  background('skyblue');
}
`,
  steps: [
    {
      title: 'Meet the grid', mins: 5,
      say: 'Press **Run**. Run makes the computer read your code from the top line to the bottom and do what each line says. The blue square is your **canvas**, 400 dots wide and 400 tall. Press **Grid** above your code to see the numbers, and move your mouse over the canvas to read any spot.\n\nThe two numbers for a spot are its **coordinates**, written `(x, y)`. The `x` coordinate is **horizontal**: it counts dots across from the left. The `y` coordinate is **vertical**: it counts dots down from the **top**, so bigger `y` means lower down. In math class `y` goes up, so this feels backward at first. Everyone trips on it, and the Grid is there to check.',
    },
    {
      title: 'Where your code lives', mins: 4,
      say: 'Find `function draw() {` on line 5 and its closing `}` on line 7. Your drawing code goes **between** them.\n\nA **function** is a named set of instructions. The `{` opens it and the `}` closes it, like the front and back covers of a book. Everything between them belongs to that function. Those lines are pushed in two spaces so you can see what belongs where.\n\nThis sketch has two functions. `setup()` runs once, at the start. `draw()` runs over and over to paint the picture.\n\nEvery `{` needs its own `}`. If one goes missing, or a line lands outside them, nothing runs.',
      show: `function draw() {   { opens it
  background(...);  inside
}                   } closes it`,
    },
    {
      title: 'How a line of code is built', mins: 5,
      say: 'Every drawing line is built the same way: a **name**, then `( )` holding numbers split by **commas**, then a `;` to end it.\n\nEvery `(` needs a `)`, just as every `{` needs a `}`.\n\nComputers are picky about these marks. One missing comma or bracket, and nothing runs.',
      show: `createCanvas(400, 400);

createCanvas  the name
( )           hold numbers
,             between numbers
;             ends the line`,
    },
    {
      title: 'Add a sun', mins: 5,
      say: 'Each drawing command is a **function call**: a name, then numbers in parentheses. These numbers are called **arguments**.\n\n`ellipse(x, y, width, height)` draws a circle or oval. Add this line inside `draw()`, below `background`:',
      code: '  ellipse(340, 60, 70, 70);',
      at: { after: "background('skyblue');" },
      show: `  ellipse(340, 60, 70, 70);

340  x: how far from the left
 60  y: how far down from the top
 70  width
 70  height`,
      check: /ellipse\s*\(/,
      hint: 'It needs to go between the { and } of draw(), after the background line.',
    },
    {
      title: 'Add the ground', mins: 5,
      say: '`rect(x, y, width, height)` draws a rectangle from its **top-left corner**. Add a strip of ground along the bottom of the canvas.',
      code: '  rect(0, 320, 400, 80);',
      at: { after: 'ellipse(340, 60, 70, 70);' },
      show: `  rect(0, 320, 400, 80);

  0  x: its left edge
320  y: its top edge
400  width
 80  height`,
      check: /rect\s*\(/,
    },
    // After the first classes' feedback, "Add color" (two lines at once: "I don't know what to write")
    // became one line a step, and the open "Draw a character" (the most help requests in the lesson)
    // became a body, a head and an arm with the line shown, then one arm the student writes.
    {
      title: 'Color the sun', mins: 3,
      say: '`fill` sets the color for every shape drawn after it, like dipping a brush in paint. You give it a color name inside quote marks: `fill(\'yellow\')`. The quote marks tell the computer the word is a color name and not a command. Add this line above the sun:',
      // Named colors come first. Colors as three numbers wait until a number is needed (t4).
      palette: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'black', 'white', 'gray', 'skyblue'],
      code: "  fill('yellow');",
      at: { before: 'ellipse(340, 60, 70, 70);' },
      check: /fill\s*\(/,
    },
    {
      title: 'Color the ground', mins: 2,
      say: 'The ground is yellow too, because `fill` stays on until you change it. Add a second `fill` above the ground to make it green. Then try other names from the list.',
      palette: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'black', 'white', 'gray', 'skyblue'],
      code: "  fill('green');",
      at: { before: 'rect(0, 320, 400, 80);' },
      check: /fill\s*\([\s\S]*fill\s*\(/,
      hint: 'You need two fill lines: one above the sun and one above the ground.',
    },
    {
      title: 'Give it a body', mins: 2,
      say: 'Now build a character out of shapes, one at a time. The body is a `rect` in its own color. It stands on the ground: its top is at 240 and it is 80 tall, so its feet are at 320. Add these lines below the ground:',
      code: `  fill('purple');
  rect(180, 240, 40, 80);`,
      at: { after: 'rect(0, 320, 400, 80);' },
      check: /rect\s*\([\s\S]*rect\s*\(/,
      hint: 'There should be two rect lines now: the ground and the body.',
    },
    {
      title: 'Give it a head', mins: 2,
      say: 'The head is an `ellipse`. An ellipse is placed by its **middle**, so its `x` of 200 puts it over the middle of the body. Add this line below the body:',
      code: '  ellipse(200, 215, 50, 50);',
      at: { after: 'rect(180, 240, 40, 80);' },
      check: /ellipse\s*\([\s\S]*ellipse\s*\(/,
      hint: 'There should be two ellipse lines now: the sun and the head.',
    },
    {
      title: 'Add an arm', mins: 2,
      say: '`line(x1, y1, x2, y2)` draws a straight line between two spots. The first two numbers are where it starts and the last two are where it ends. Add this arm below the head:',
      code: '  line(180, 260, 150, 290);',
      at: { after: 'ellipse(200, 215, 50, 50);' },
      show: `  line(180, 260, 150, 290);

180, 260  where it starts
150, 290  where it ends`,
      check: /line\s*\(/,
    },
    {
      title: 'The other arm', mins: 2,
      say: 'Write the second arm yourself. It is one more `line`, on the right side of the body: it starts at x 220, y 260 and ends at x 250, y 290. Guess, press Run, and fix. That loop is how programmers actually work.',
      reveal: true,
      code: '  line(220, 260, 250, 290);',
      at: { after: 'line(180, 260, 150, 290);' },
      check: /line\s*\([\s\S]*line\s*\(/,
      hint: 'Copy the shape of your first arm: line( then four numbers with commas, then ); Start it at 220, 260.',
    },
    {
      title: 'Read the error', mins: 3,
      say: 'Your code works, so there is no error yet. Make one on purpose: delete the `)` from one of your lines and press Run. Read the message under your game: it names the line and what is missing. Put the `)` back.\n\nErrors do not mean you failed. They are the computer asking you a question, and you will see them every day from now on.',
    },
  ],
  stretch: ['Change the numbers and colors to make the character your own.', 'Add a cloud made of three overlapping ellipses.', 'Use `triangle(x1, y1, x2, y2, x3, y3)` to draw a mountain behind your character.', 'Add a house or a tree to the scene.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Pick one shape and change it. A color name goes inside the quote marks. The last two numbers of a `rect` or an `ellipse` are its width and height.', code: `// change your body and head lines to these
fill('teal');
rect(180, 220, 40, 100);
ellipse(200, 195, 50, 50);` },
    { hint: 'Draw three white ellipses in a row, close enough to touch. Make the middle one a little higher and bigger.', code: `// below your sun line
fill('white');
ellipse(80, 80, 60, 40);
ellipse(110, 70, 70, 50);
ellipse(140, 80, 60, 40);` },
    { hint: 'A triangle needs three corners, and each corner is an `x` and a `y`. Draw it right after the background, so everything else is drawn on top of it.', code: `// below your background line
fill('gray');
triangle(40, 320, 160, 120, 280, 320);` },
    { hint: 'A house is a `rect` with a `triangle` roof on top. Start with these, then add a door with one more `rect`.', code: `// at the end of draw()
fill('tan');
rect(40, 250, 90, 70);
fill('brown');
triangle(30, 250, 85, 200, 140, 250);` },
  ],
  reflect: 'Where is (0, 0) on your canvas? To move a shape lower down, which number do you change, and does it get bigger or smaller? Then name one place outside this lesson where coordinates would be useful.',
});

lesson({
  id: 't2', title: 'Monster Maker', mins: 35, concepts: ['color', 'sequence'],
  hook: 'Time to add color. You will build a monster and discover that the order of your code decides what sits in front of what.',
  starter: `function setup() {
  createCanvas(400, 400);
}

function draw() {
  background(40, 30, 70);

  // monster body
  ellipse(200, 220, 220, 240);
}
`,
  steps: [
    // Reworked like the lessons around it: one new thing a step, an experiment after each idea,
    // and a guided last step before the open one.
    {
      title: 'Mix a color', mins: 4,
      say: 'Screens mix **red, green, and blue** light, each from 0 to 255. `fill(r, g, b)` sets the color for every shape drawn after it, like dipping a brush in paint. Add it above the body:',
      code: '  fill(120, 220, 90);',
      mixer: [120, 220, 90],
      at: { before: 'ellipse(200, 220, 220, 240);' },
      check: /fill\s*\(/,
    },
    {
      title: 'Change the mix', mins: 2,
      mixer: [180, 80, 220],
      say: 'Change the three numbers in your `fill` to `180, 80, 220` and press Run. More red and blue with less green makes purple. Then try three numbers of your own.',
    },
    {
      title: 'White eyes', mins: 4,
      say: 'One number in `fill` makes a gray: 0 is black and 255 is white. Add two white eyes below the body:',
      code: `
  // eyes
  fill(255);
  ellipse(160, 180, 60, 60);
  ellipse(240, 180, 60, 60);`,
      at: { after: 'ellipse(200, 220, 220, 240);' },
      check: [/fill\s*\(\s*255\s*\)/, /(?:ellipse\s*\([^)]*\)[\s\S]*){3,}/],
      hint: 'fill() with one number is a gray: 0 is black and 255 is white.',
    },
    {
      title: 'Pupils on top', mins: 4,
      say: 'The computer runs your code **top to bottom**, one line at a time. This is called **sequence**. A shape drawn later paints over the ones before it, so the dark pupils come **after** the white eyes:',
      code: `  fill(20);
  ellipse(160, 185, 24, 24);
  ellipse(240, 185, 24, 24);`,
      at: { after: 'ellipse(240, 180, 60, 60);' },
      check: /(?:ellipse\s*\([^)]*\)[\s\S]*){5,}/,
    },
    {
      title: 'Break the order on purpose', mins: 4,
      say: 'Cut your body `ellipse` line and paste it **below** the eyes. Run it. The eyes vanish, because the body painted over them. Now put it back so the eyes show again.',
    },
    {
      title: 'A mouth', mins: 5,
      say: '`arc(x, y, w, h, start, stop)` draws part of an oval. Angles use `PI`, where a half circle is `PI`, so `0` to `PI` is the bottom half: a smile. Add this at the end of `draw()`:',
      code: `
  // mouth
  fill(200, 40, 60);
  arc(200, 270, 110, 80, 0, PI);`,
      at: { endOf: 'function draw' },
      check: /arc\s*\(/,
    },
    {
      title: 'A bold outline', mins: 4,
      say: '`stroke` colors a shape\'s outline and `strokeWeight` sets how thick it is. `noStroke()` turns outlines off again. Put the first two lines above the mouth\'s `fill`, and `noStroke();` below the `arc`.',
      edits: [
        { code: '  stroke(20);\n  strokeWeight(6);', at: { before: 'fill(200, 40, 60);' } },
        { code: '  noStroke();', at: { after: 'arc(200, 270, 110, 80, 0, PI);' } },
      ],
      show: `  stroke(20);
  strokeWeight(6);
  fill(200, 40, 60);
  arc(200, 270, 110, 80, 0, PI);
  noStroke();`,
      check: [/stroke\s*\(/, /noStroke\s*\(/],
    },
    {
      title: 'Give it horns', mins: 4,
      say: '`triangle` draws a shape from three corners: an `x` and a `y` for each. Add two horns at the end of `draw()`:',
      code: `
  // horns
  fill(240, 200, 80);
  triangle(120, 130, 150, 120, 110, 60);
  triangle(280, 130, 250, 120, 290, 60);`,
      at: { endOf: 'function draw' },
      check: /triangle\s*\([\s\S]*triangle\s*\(/,
    },
    {
      title: 'Make it yours', mins: 4,
      say: 'Add one more feature of your own, so this monster looks like **nobody else\'s**: teeth, spots, a third eye, whatever you like. Then change its colors.',
      reveal: true,
      code: `
  // a third eye
  fill(255);
  ellipse(200, 130, 36, 36);`,
      at: { endOf: 'function draw' },
      check: /(?:(?:ellipse|rect|triangle|arc|line|quad)\s*\([^)]*\)[\s\S]*){9,}/,
      hint: 'You need 9 or more shapes in total. Add one more shape at the end of draw().',
    },
  ],
  stretch: ['Use `fill(r, g, b, alpha)` with a fourth number to make see-through spots.', 'Give your monster a background scene.', 'Use `rectMode(CENTER)` and see what changes.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'The fourth number in `fill` says how solid the color is: 255 is solid and 0 is invisible. Try a number in between, then draw spots on the body.', code: `// at the end of draw()
fill(255, 255, 0, 120);
ellipse(130, 270, 40, 40);
ellipse(275, 250, 30, 30);` },
    { hint: 'Anything drawn right after `background` ends up behind the monster. Start with a moon and some ground, then add things of your own.', code: `// below your background line
fill(255, 250, 200);
ellipse(330, 70, 60, 60);
fill(20, 15, 40);
rect(0, 340, 400, 60);` },
    { hint: 'A `rect` is usually placed by its top-left corner. After `rectMode(CENTER)` the first two numbers are its middle. Run this, then delete the `rectMode` line and run again.', code: `// in setup(), below createCanvas
rectMode(CENTER);

// at the end of draw()
fill(240, 200, 80);
rect(200, 95, 120, 20);` },
  ],
  reflect: 'What happened when you moved the body below the eyes? What does that tell you about how the computer reads your code? Then name one place outside this lesson where doing things in a set order would be useful.',
});

lesson({
  id: 't3', title: 'It Moves!', mins: 35, concepts: ['variables', 'the draw loop'],
  hook: 'So far your drawings sit still. Today you give the computer a memory, and your scene comes alive.',
  starter: `function setup() {
  createCanvas(400, 400);
}

function draw() {
  background('navy');

  // flying saucer
  fill('lightblue');
  ellipse(50, 120, 90, 30);
  fill('lightgreen');
  ellipse(50, 108, 40, 30);

  // how many times draw() has run
  fill('white');
  text(frameCount, 10, 390);
}
`,
  steps: [
    {
      // Half the students said draw() runs once. The starter now counts its runs on screen, so
      // "about 60 times a second" is something they watch, not something they are told.
      title: 'Why draw() matters', mins: 3,
      say: '`setup()` runs **once**. `draw()` runs over and over, about **60 times every second**. Each pass paints a new frame, and a game is just a very fast flipbook.\n\nThe saucer never moves because its numbers never change. We need a number that *can* change.',
    },
    {
      title: 'A name for a number', mins: 4,
      say: 'A **variable** is a name that holds a value. Think of a labeled box: the label is the name, and the value sits inside. The computer remembers it for you.\n\n`let` makes a new variable, `saucerX` is its name, and `= 50` puts 50 in it. It goes at the very top, **outside** any function, so it is made once and remembered from frame to frame.',
      code: 'let saucerX = 50;\n',
      at: { top: true },
      check: /\blet\s+\w+\s*=/,
    },
    {
      title: 'Use the name', mins: 2,
      say: 'Wherever you write `saucerX`, the computer looks in the box and uses the value it finds. Right now that is 50, so the saucer looks the same.',
      code: 'ellipse(saucerX, 120, 90, 30);',
      at: { replace: 'ellipse(50, 120, 90, 30);' },
      check: /ellipse\s*\(\s*[a-zA-Z_]\w*\s*,/,
    },
    {
      title: 'Use it again', mins: 2,
      say: 'The saucer is two shapes. When both use `saucerX`, the two shapes share **one** number.',
      code: 'ellipse(saucerX, 108, 40, 30);',
      at: { replace: 'ellipse(50, 108, 40, 30);' },
      check: /ellipse\s*\(\s*[a-zA-Z_]\w*\s*,[\s\S]*ellipse\s*\(\s*[a-zA-Z_]\w*\s*,/,
    },
    {
      title: 'One name, one change', mins: 3,
      say: 'Change the `50` in your `let` line to `300` and press Run. Both shapes move together, because both use `saucerX`. You changed one number in one place, and everything that uses the name followed. Then put `50` back.\n\nThis is the first reason programmers use variables: a value that is used in many places is written once.',
    },
    {
      title: 'See what it holds', mins: 3,
      say: 'You cannot see inside a variable unless you ask. `text(value, x, y)` draws a value on the canvas. Programmers print values like this all the time to check what the computer is remembering.',
      code: '  text(saucerX, 10, 24);',
      at: { endOf: 'function draw' },
      check: /text\s*\([^;]*saucerX/,
    },
    {
      title: 'Change it every frame', mins: 5,
      say: 'Now change the value while the program runs. Read `=` as **"becomes"**: saucerX *becomes* its old value plus 2. `draw()` runs 60 times a second, so the value grows 60 times a second, and the saucer flies. Watch the number on screen climb.\n\nThis is the second reason for variables: a value that changes over time needs a name, so the computer can remember it between frames.',
      code: '  saucerX = saucerX + 2;',
      at: { endOf: 'function draw' },
      check: /(\w+)\s*=\s*\1\s*[+\-*/]|\w+\s*[+\-*/]=|\w+\+\+/,
      hint: 'The form is: myVariable = myVariable + 2;',
    },
    {
      // Where a variable is made decides how long it lasts. The teacher asked for more on this, so it
      // gets an experiment of its own: one moved line, and the saucer visibly stops.
      title: 'Where a variable lives', mins: 3,
      say: 'A variable made at the top, outside every function, is made **once** when the program starts. It lasts the whole time, and `setup()` and `draw()` can both use it.\n\nA variable made inside `draw()` is made again every time `draw()` runs, 60 times a second. It starts over at 50 each frame, so adding 2 never builds up. It also cannot be used outside `draw()`.',
    },
    {
      title: 'Try removing background()', mins: 2,
      say: 'Comment out `background` by putting `//` in front of it, then Run. You get a smear, because old frames never get painted over. Now remove the `//`. Clearing and redrawing every frame is how all animation works.',
    },
    {
      title: 'A second variable', mins: 2,
      say: 'Now add a second moving thing: a meteor that falls. It needs its own variable. Make it at the top, below your first one.',
      // It starts at 40, not 0, so the whole meteor shows: at 0 only half of it peeked over the top
      // edge, and this step had the most help requests in the lesson.
      code: 'let meteorY = 40;',
      at: { after: 'let saucerX' },
      check: /\blet[\s\S]+\blet\s+\w+/,
    },
    {
      title: 'Use it in a shape', mins: 3,
      say: 'Use `meteorY` as the `y` of a new circle. Add this at the end of `draw()`. The meteor sits near the top, because `meteorY` is 40 and never changes.',
      code: `  fill('orange');
  ellipse(300, meteorY, 24, 24);`,
      at: { endOf: 'function draw' },
      check: /ellipse\s*\(\s*\d+\s*,\s*[a-zA-Z_]\w*\s*,/,
    },
    {
      title: 'Make it fall', mins: 3,
      say: 'The meteor needs the same kind of line that moves the saucer. Type this line at the end of `draw()`. It makes `meteorY` become its old value plus 3.',
      // The line is shown. It was hidden behind the saucer's line as a model, and students copied
      // the saucer line: the teacher asked for the meteor's own line on the card.
      code: '  meteorY = meteorY + 3;',
      at: { after: 'ellipse(300, meteorY, 24, 24);' },
      check: /meteorY\s*(?:=\s*meteorY\s*[+\-*/]|[+\-*/]=|\+\+)/,
      hint: 'Copy the shape of your saucer line. Use `meteorY` in both places, and 3 where the saucer has 2.',
    },
  ],
  stretch: ['Make something grow by putting a variable in the width of an ellipse.', 'Make the background slowly change color using a variable.', 'Add a third variable for the saucer\'s speed, and use it in place of the 2.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Do the same three things as the saucer: make a variable at the top, use it as a width, and add to it at the end of `draw()`.', code: `// at the top
let size = 10;

// at the end of draw()
ellipse(200, 300, size, 40);
size = size + 1;` },
    { hint: 'One number inside `background` is a shade of grey: 0 is black and 255 is white. Put a variable there and make it grow.', code: `// at the top
let shade = 0;

// change your background line to this
background(shade);

// at the end of draw()
shade = shade + 1;` },
    { hint: 'Make the variable at the top. Then find the line that adds 2 to `saucerX` and write the new name where the 2 is.', code: `// at the top
let speed = 2;

// change your saucer line to this
saucerX = saucerX + speed;` },
  ],
  reflect: 'What three things did you do with `saucerX`? Name one thing in a game you play that must be a variable, and say why.',
});

lesson({
  id: 't4', title: 'Puppet Master', mins: 30, concepts: ['input', 'expressions'],
  hook: 'A game needs a player. Today your program starts listening, and you build a creature that follows you around.',
  starter: `function setup() {
  createCanvas(400, 400);
}

function draw() {
  background('beige');

  // creature
  fill('orange');
  ellipse(200, 200, 100, 100);
  fill('white');
  ellipse(180, 190, 30, 30);
  ellipse(220, 190, 30, 30);
}
`,
  steps: [
    {
      title: 'Variables p5 gives you', mins: 6,
      say: 'Last lesson you **made** `saucerX` with `let`, and **you** changed it with `=`. `mouseX` and `mouseY` are variables too, but p5 makes them and p5 changes them, every frame, to match where the mouse is. They are called **built-in** variables. You never write `let mouseX`. You only use them. Replace the body\'s position so it follows the mouse:',
      code: 'ellipse(mouseX, mouseY, 100, 100);',
      at: { replace: 'ellipse(200, 200, 100, 100);' },
      check: /mouseX/,
    },
    {
      title: 'Do math in the arguments', mins: 7,
      say: 'The eyes got left behind. Anywhere a number goes, you can write an **expression**, which is math the computer works out. Keep the eyes 20 dots to each side of the body and 10 above it:',
      edits: [
        { code: 'ellipse(mouseX - 20, mouseY - 10, 30, 30);', at: { replace: 'ellipse(180, 190, 30, 30);' } },
        { code: 'ellipse(mouseX + 20, mouseY - 10, 30, 30);', at: { replace: 'ellipse(220, 190, 30, 30);' } },
      ],
      show: `ellipse(mouseX - 20, mouseY - 10, 30, 30);
ellipse(mouseX + 20, mouseY - 10, 30, 30);`,
      check: /mouse[XY]\s*[-+]/,
    },
    {
      title: 'Check the mouse with if', mins: 7,
      say: 'Time for your first **if**. The question goes in the `( )` right after `if`. The code inside the `{ }` runs only when the answer is true. `mouseIsPressed` is true while the button is held down. Add this so the creature opens its mouth on a click:',
      code: `
  if (mouseIsPressed) {
    fill('darkred');
    ellipse(mouseX, mouseY + 25, 40, 30);
  }`,
      at: { endOf: 'function draw' },
      check: /if\s*\(\s*mouseIsPressed/,
    },
    {
      title: 'Show a number on screen', mins: 4,
      say: '`text(what, x, y)` draws words. Show the coordinates, the same way you showed `saucerX` last lesson. Move the mouse and watch p5 change the two values for you. Checking what your variables hold like this is called **debugging**.',
      code: `
  fill('black');
  textSize(16);
  text("x: " + mouseX + "  y: " + mouseY, 10, 24);`,
      at: { endOf: 'function draw' },
      check: /text\s*\(/,
    },
    // The open last step ("the last part writing code that's required is a bit confusing") became a
    // line that is shown, then one change the student makes.
    {
      title: 'A color from numbers', mins: 3,
      say: 'A color can also be written as three numbers, for how much **red, green, and blue** light to mix, each from 0 to 255. A name like `\'beige\'` can never change, but a number can. Replace the background line so the red part follows the mouse:',
      code: 'background(mouseX / 2, 235, 200);',
      mixer: [200, 235, 200],
      mixerFor: 'background',
      at: { replace: "background('beige');" },
      check: /background\s*\([^)]*mouse/,
    },
    {
      title: 'Your creature, your rules', mins: 3,
      say: 'Make the creature\'s size follow the mouse too. Find the body, the first `ellipse`. Change its width and height from `100` to `mouseY / 2`, then move the mouse up and down.',
      reveal: true,
      code: 'ellipse(mouseX, mouseY, mouseY / 2, mouseY / 2);',
      at: { replace: 'ellipse(mouseX, mouseY, 100, 100);' },
      check: /ellipse\s*\([^,]+,[^,]+,[^,]*mouse/,
      hint: 'The body line is ellipse(mouseX, mouseY, 100, 100); Change both 100s.',
    },
  ],
  stretch: ['Make the pupils look toward the mouse.', 'Add a hat that only appears when the mouse is on the right half of the canvas.', 'Use `pmouseX` to draw a trail.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Draw a black pupil on each eye. Add a small number that grows with `mouseX`, so the pupils slide right as the mouse goes right. Then do the same with `mouseY`.', code: `// above your "if (mouseIsPressed)" line
fill('black');
ellipse(mouseX - 25 + mouseX / 40,
  mouseY - 10, 12, 12);
ellipse(mouseX + 15 + mouseX / 40,
  mouseY - 10, 12, 12);` },
    { hint: 'The canvas is 400 wide, so the right half is where `mouseX` is more than 200. Ask that in an `if` and draw the hat inside it.', code: `// below your two white eye lines
if (mouseX > 200) {
  fill('purple');
  rect(mouseX - 25, mouseY - 60, 50, 30);
}` },
    { hint: 'The line shows for only a moment, because `background` wipes the canvas every frame. To keep the trail, move your `background` line into `setup()`. The creature will leave a trail too.', code: `// at the end of draw()
stroke('white');
strokeWeight(8);
line(pmouseX, pmouseY, mouseX, mouseY);
stroke('black');
strokeWeight(1);` },
  ],
  reflect: 'Who changes `mouseX`: you or p5? Who changed `saucerX` last lesson? What is the same about the two? Then name one place outside this lesson where input from a person would be useful.',
});

// Rewritten around functions: draw() is a list of jobs and every job is a function. The version
// before is in earlier.js, for students who had started it.
lesson({
  id: 't5', rev: 2, title: 'Bounce House', mins: 40, concepts: ['conditionals', 'comparison', 'decomposition', 'the game loop'],
  hook: 'Right now a ball would fly off the edge and never come back. Today your code learns to make decisions, and you build it one small job at a time.',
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
      title: 'Plan the jobs', mins: 2,
      say: 'Break the program into jobs before you write any code: move the ball, bounce the ball, draw the ball. Each becomes a function: `moveBall`, `bounceBall` and `drawBall`.',
    },
    {
      title: 'Write moveBall', mins: 4,
      say: 'Two lines in `draw()` move the ball. Give that job its own function at the bottom of the file, and call it where the lines were:',
      edits: [
        { code: '  moveBall();', at: { replace: `  ballX = ballX + speedX;
  ballY = ballY + speedY;
` } },
        { code: `function moveBall() {
  ballX = ballX + speedX;
  ballY = ballY + speedY;
}`, at: { end: true } },
      ],
      show: `// in draw(), replace the two lines:
moveBall();

// at the bottom of the file:
function moveBall() {
  ballX = ballX + speedX;
  ballY = ballY + speedY;
}`,
      check: inFunction(/ballX\s*(?:=\s*ballX\s*\+|\+=)/),
      hint: 'Cut the two lines out of draw(). They belong inside the { } of moveBall, below the end of draw().',
    },
    {
      title: 'Write drawBall', mins: 3,
      say: 'Do the same for the lines that draw the ball: a function of their own, and a call in `draw()`.',
      reveal: true,
      edits: [
        { code: '  drawBall();', at: { replace: `  fill(255, 220, 80);
  noStroke();
  ellipse(ballX, ballY, 40, 40);` } },
        { code: `function drawBall() {
  noStroke();
  fill(255, 220, 80);
  ellipse(ballX, ballY, 40, 40);
}`, at: { end: true } },
      ],
      show: `// in draw(), replace the three:
drawBall();

// at the bottom of the file:
function drawBall() {
  noStroke();
  fill(255, 220, 80);
  ellipse(ballX, ballY, 40, 40);
}`,
      check: inFunction(/ellipse\s*\(\s*ballX/),
      hint: 'It works like moveBall. Three lines move this time: fill, noStroke and ellipse.',
    },
    {
      title: 'See its number', mins: 3,
      say: 'You can see the ball, but not the number that places it. Showing numbers is one more job, so it gets a function too:',
      edits: [
        { code: '  showNumbers();', at: { after: 'drawBall();' } },
        { code: `function showNumbers() {
  fill(255);
  textSize(16);
  text("ballX is " + ballX, 10, 390);
}`, at: { end: true } },
      ],
      show: `// in draw(), below drawBall();
showNumbers();

// at the bottom of the file:
function showNumbers() {
  fill(255);
  textSize(16);
  text("ballX is " + ballX, 10, 390);
}`,
      check: inFunction(/text\s*\(/),
    },
    {
      title: 'True or false?', mins: 2,
      say: '`ballX > width` is a question with a `true` or `false` answer, called a **condition**. Print the answer inside `showNumbers()` and watch it flip.',
      code: '  text("past the wall: " + (ballX > width), 10, 370);',
      at: { after: 'text("ballX is " + ballX, 10, 390);' },
      check: /text\s*\([^)]*>\s*(?:width|400)/,
      hint: 'Put the question in its own parentheses: (ballX > width).',
    },
    {
      title: 'Go backwards', mins: 2,
      say: 'Change `let speedX = 3;` to `let speedX = -3;` and press Run. A positive speed moves the ball right, and a negative speed moves it left. Then put `3` back.',
    },
    {
      title: 'Call bounceBall first', mins: 2,
      say: 'Work from the top down. Call the job in `draw()`, then give it an empty function so the program still runs:',
      edits: [
        { code: '  bounceBall();', at: { after: 'moveBall();' } },
        { code: `function bounceBall() {
}`, at: { end: true } },
      ],
      show: `// in draw(), below moveBall();
bounceBall();

// at the bottom of the file:
function bounceBall() {
}`,
      check: /function\s+(?!setup\b|draw\b|moveBall\b|drawBall\b|showNumbers\b)\w+\s*\(/,
    },
    {
      title: 'The right wall', mins: 4,
      say: 'Fill in the job. If the ball is past the right edge, flip its direction. Multiplying speed by `-1` turns 3 into -3, which moves it left.',
      code: `  if (ballX > width) {
    speedX = speedX * -1;
  }`,
      at: { after: 'function bounceBall() {' },
      check: inFunction(/if\s*\(\s*ballX\s*>/, /speedX\s*(?:=|\*=)/),
      hint: 'The three lines go between the { and the } of bounceBall.',
    },
    {
      title: 'Fix the sinking edge', mins: 2,
      // 23, not 20: the edge is 20 from the center, and the ball moves 3 a frame, so a check at 20
      // still let it sink 3 dots into the wall before it turned. The teacher asked for the offset.
      say: 'Look closely. The ball goes halfway through the wall, because `ballX` is its **center**. Its edge is 20 dots from the center, and it moves 3 dots a frame, so turn it around 23 dots early.',
      code: 'if (ballX > width - 23) {',
      at: { replace: 'if (ballX > width) {' },
      check: /(?:width|400)\s*-\s*\d+|>\s*37\d/,
      hint: 'Your ball might be a different size. Use half of its width, plus its speed.',
    },
    {
      title: 'The other walls', mins: 5,
      say: 'Now do the left, bottom and top walls yourself, inside `bounceBall()`. You need **four** checks in all, each one 23 dots early.',
      reveal: true,
      code: `
  if (ballX < 23) {
    speedX = speedX * -1;
  }
  if (ballY > height - 23) {
    speedY = speedY * -1;
  }
  if (ballY < 23) {
    speedY = speedY * -1;
  }`,
      at: { endOf: 'function bounceBall' },
      check: [/ballX\s*<=?\s*\d+/, /ballY\s*>=?\s*(?:height|\d+)/, /ballY\s*<=?\s*\d+/, /speedY\s*(?:=\s*-|=\s*speedY\s*\*|\*=)/],
      hint: 'The left wall is ballX < 23. The bottom wall works like the right one, with ballY and height - 23. The top and bottom flip speedY.',
    },
    {
      title: 'Change its color', mins: 3,
      say: 'A condition can do anything, not just flip the speed. Only one job changes: `drawBall`. **else** handles the other case:',
      code: `  if (ballY > height / 2) {
    fill(255, 100, 120);
  } else {
    fill(120, 200, 255);
  }`,
      at: { replace: '  fill(255, 220, 80);' },
      check: /\belse\b/,
    },
    {
      title: 'Count the bounces', mins: 4,
      say: 'Count the bounces off the right wall and show the count. The counting goes inside your right-wall `if`. Showing it is a new job, so write a new function and call it.',
      reveal: true,
      edits: [
        { code: 'let bounces = 0;', at: { after: 'let speedY = 2;' } },
        { code: '    bounces = bounces + 1;', at: { after: 'if (ballX > width - 23) {' } },
        { code: '  showBounces();', at: { after: 'showNumbers();' } },
        { code: `function showBounces() {
  fill(255);
  textSize(18);
  text("Bounces: " + bounces, 10, 26);
}`, at: { end: true } },
      ],
      show: `// at the top:
let bounces = 0;

// inside your right-wall if:
bounces = bounces + 1;

// in draw():
showBounces();

// at the bottom of the file:
function showBounces() {
  fill(255);
  textSize(18);
  text("Bounces: " + bounces, 10, 26);
}`,
      // A variable that goes up by 1 and is shown with text, in either order.
      check: /(\w+)\s*(?:=\s*\1\s*\+\s*1\b|\+=\s*1\b|\+\+)[\s\S]*text\s*\([^;]*\b\1\b|text\s*\([^;]*?\b([a-zA-Z_]\w*)\b[^;]*;[\s\S]*\b\2\s*(?:=\s*\2\s*\+\s*1\b|\+=\s*1\b|\+\+)/,
      hint: 'Four pieces: make the variable at the top, add 1 to it inside the if, write a function that shows it with text, and call that function in draw().',
    },
    {
      title: 'Bug hunt', mins: 2,
      reveal: true,
      say: 'Press **Add the starter code**. It has a bug: the square should turn red when the mouse is on the right half of the canvas. Find the wrong number and fix it.',
      edits: [
        { code: '  drawLight();', at: { after: 'showBounces();' } },
        { code: `function drawLight() {
  if (mouseX > 200) {
    fill(220, 60, 60);
  } else {
    fill(60, 120, 220);
  }
  rect(10, 40, 30, 30);
}`, at: { end: true } },
      ],
      check: /mouseX\s*>=?\s*(?:200|width\s*\/\s*2)/,
      hint: 'The canvas is 400 wide. Where is its middle?',
      skeleton: [
        { code: '  drawLight();', at: { endOf: 'function draw' } },
        { code: `// TODO: Bug hunt! This square should turn red on the right half of the canvas. It never does.
function drawLight() {
  if (mouseX > 600) {
    fill(220, 60, 60);
  } else {
    fill(60, 120, 220);
  }
  rect(10, 40, 30, 30);
}`, at: { end: true } },
      ],
    },
  ],
  stretch: ['Speed the ball up a little on every bounce.', 'Add a second ball, in its own function.', 'Add a paddle at your mouse that the ball bounces off.', 'Make it look 3D: let `ballZ` change the ball\'s size.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Times -1 turns the ball around at the same speed. Times a slightly bigger number turns it around and makes it a little faster. Try 1.05 too.', code: `// in bounceBall(), change both speedX lines
speedX = speedX * -1.1;

// and both speedY lines
speedY = speedY * -1.1;` },
    { hint: 'Make four new variables, then a new function that moves, bounces and draws the second ball. One wall is done here. Write three more `if`s for the others.', code: `// at the top
let twoX = 100;
let twoY = 300;
let twoSpeedX = -2;
let twoSpeedY = 3;
// at the bottom (call it in draw() too)
function moveSecondBall() {
  twoX = twoX + twoSpeedX;
  twoY = twoY + twoSpeedY;
  if (twoX > width) {
    twoSpeedX = twoSpeedX * -1;
  }
  ellipse(twoX, twoY, 40, 40);
}` },
    { hint: 'The ball should go up only when it is low enough and between the two ends of the paddle. That is three questions, one inside the next.', code: `// at the bottom (call it in draw() too)
function drawPaddle() {
  rect(mouseX - 40, 350, 80, 10);
  if (ballY > 340) {
    if (ballX > mouseX - 40) {
      if (ballX < mouseX + 40) {
        speedY = -2;
      }
    }
  }
}` },
    { hint: 'A ball that is closer looks bigger. `ballZ` is how close it is. It bounces between far and near, and the size is multiplied by it.', code: `// at the top
let ballZ = 1;
let speedZ = 0.01;
// in moveBall(), under the other two lines
ballZ = ballZ + speedZ;
if (ballZ > 2) {
  speedZ = speedZ * -1;
}
if (ballZ < 0.5) {
  speedZ = speedZ * -1;
}
// in drawBall(), change your ellipse line
ellipse(ballX, ballY, 40 * ballZ, 40 * ballZ);` },
  ],
  reflect: 'What question does your right-wall `if` ask, and which function is it in? Then name one place outside this lesson where an `if` would be useful.',
});

// Rewritten around functions: every step adds a job to the list in draw(). The version before is in
// earlier.js, for students who had started it.
lesson({
  id: 't6', rev: 2, title: 'Catch the Star', mins: 40, concepts: ['logical operators', 'random', 'collision', 'return values'],
  hook: 'Everything so far adds up to this: your first real game. It has a player, a goal, a score, and a way to lose. You will plan it as a list of jobs and write them one at a time.',
  starter: `let basketX = 200;
let starX = 200;
let starY = 0;

function setup() {
  createCanvas(400, 400);
}

function draw() {
  background(20, 24, 60);
  moveBasket();
  dropStar();
}

function moveBasket() {
  basketX = mouseX;
  noStroke();
  fill(200, 140, 80);
  rect(basketX - 40, 360, 80, 24);
}

function dropStar() {
  starY = starY + 4;
  fill(255, 230, 90);
  ellipse(starX, starY, 24, 24);
}
`,
  steps: [
    {
      title: 'Plan the game', mins: 2,
      say: 'Two jobs are written: `moveBasket` and `dropStar`. The game still needs four more: check for a miss, check for a catch, show the score, and check for game over. You will add them to the list in `draw()` one at a time.',
    },
    {
      title: 'Check for a miss', mins: 4,
      say: 'Only one star falls, and then nothing. When it passes the bottom, that is a miss, and a new star should start. Name that second job now and write it next.',
      edits: [
        { code: '  checkMiss();', at: { after: 'dropStar();' } },
        { code: `function checkMiss() {
  if (starY > height) {
    resetStar();
  }
}`, at: { end: true } },
      ],
      show: `// in draw(), below dropStar();
checkMiss();

// at the bottom of the file:
function checkMiss() {
  if (starY > height) {
    resetStar();
  }
}`,
      check: inFunction(/if\s*\(\s*starY\s*>=?\s*(?:height|\d+)/),
    },
    {
      title: 'Write resetStar', mins: 3,
      say: 'Now write the job you named. It puts the star back at the top in a **random** spot. `random(a, b)` gives a number between a and b.',
      code: `function resetStar() {
  starY = 0;
  starX = random(20, 380);
}`,
      at: { end: true },
      check: inFunction(/random\s*\(/),
    },
    {
      title: 'Squeeze the random range', mins: 2,
      say: 'Change `random(20, 380)` to `random(180, 220)` and press Run. Every star now falls near the middle, because the two numbers are the lowest and highest it can pick. Then put `20, 380` back.',
    },
    {
      title: 'Show the score', mins: 3,
      say: 'Make a variable for the score, and a job that shows it.',
      edits: [
        { code: 'let score = 0;', at: { after: 'let starY = 0;' } },
        { code: '  showScore();', at: { after: 'checkMiss();' } },
        { code: `function showScore() {
  fill(255);
  textSize(20);
  text("Score: " + score, 10, 28);
}`, at: { end: true } },
      ],
      show: `// at the top:
let score = 0;

// in draw(), below checkMiss();
showScore();

// at the bottom of the file:
function showScore() {
  fill(255);
  textSize(20);
  text("Score: " + score, 10, 28);
}`,
      check: inFunction(/text\s*\([^;]*score/i),
    },
    {
      title: 'Check for a catch', mins: 4,
      say: 'Start with one question: has the star fallen as low as the basket? Score a point when it has, and use `resetStar()` again. Run it and notice the flaw: you score even when the basket is nowhere near.',
      edits: [
        { code: '  checkCatch();', at: { before: '  checkMiss();' } },
        { code: `function checkCatch() {
  if (starY > 350) {
    score = score + 1;
    resetStar();
  }
}`, at: { end: true } },
      ],
      show: `// in draw(), above checkMiss();
checkCatch();

// at the bottom of the file:
function checkCatch() {
  if (starY > 350) {
    score = score + 1;
    resetStar();
  }
}`,
      check: inFunction(/score\s*(?:=\s*score\s*\+|\+=|\+\+)/),
    },
    {
      title: 'A function that answers', mins: 4,
      say: 'Some functions do a job. Others **answer a question**. `return` hands the answer back to the line that called. This one answers `true` or `false`:',
      edits: [
        { code: '  if (isCaught()) {', at: { replace: '  if (starY > 350) {' } },
        { code: `function isCaught() {
  return starY > 350;
}`, at: { end: true } },
      ],
      show: `// in checkCatch(), change the if:
if (isCaught()) {

// at the bottom of the file:
function isCaught() {
  return starY > 350;
}`,
      check: inFunction(/return\s+[^;]*starY/),
    },
    {
      title: 'Did we catch it?', mins: 4,
      say: 'This is **collision detection**. A catch means *all* of these are true: the star is low enough, **and** it is right of the basket\'s left side, **and** it is left of the right side.\n\n`&&` means **and**: every part must be true.',
      code: '  return starY > 350 && starX > basketX - 40 && starX < basketX + 40;',
      at: { replace: '  return starY > 350;' },
      check: /(?:return|if)\b[^;{]*&&[^;{]*&&/,
      hint: 'Put && between each of the three comparisons.',
    },
    {
      title: 'Lose a life', mins: 3,
      say: 'A missed star should cost something. Two jobs you already wrote each get one new line: `checkMiss` takes a life away, and `showScore` shows how many are left.',
      edits: [
        { code: 'let lives = 3;', at: { after: 'let score = 0;' } },
        { code: '    lives = lives - 1;', at: { after: 'if (starY > height) {' } },
        { code: '  text("Lives: " + lives, 300, 28);', at: { after: 'text("Score: " + score, 10, 28);' } },
      ],
      show: `// at the top:
let lives = 3;

// in checkMiss(), above resetStar();
lives = lives - 1;

// in showScore(), below the score line:
text("Lives: " + lives, 300, 28);`,
      check: /(\w+)\s*(?:=\s*\1\s*-|-=|--)/,
    },
    {
      title: 'Check for game over', mins: 3,
      say: 'The round should end when lives run out. `noLoop()` stops `draw()` from repeating, so everything freezes. It is the last job in the plan:',
      edits: [
        { code: '  checkGameOver();', at: { after: 'showScore();' } },
        { code: `function checkGameOver() {
  if (lives <= 0) {
    textSize(40);
    textAlign(CENTER);
    text("GAME OVER", 200, 200);
    noLoop();
  }
}`, at: { end: true } },
      ],
      show: `// in draw(), below showScore();
checkGameOver();

// at the bottom of the file:
function checkGameOver() {
  if (lives <= 0) {
    textSize(40);
    textAlign(CENTER);
    text("GAME OVER", 200, 200);
    noLoop();
  }
}`,
      check: inFunction(/noLoop\s*\(\s*\)/),
    },
    {
      title: 'Or reach 20 points', mins: 2,
      say: 'The round should also end when the player reaches 20 points. `||` means **or**: the condition is true if either side is true.',
      code: '  if (lives <= 0 || score >= 20) {',
      at: { replace: '  if (lives <= 0) {' },
      check: /\|\|/,
    },
    {
      title: 'Make it get harder', mins: 3,
      say: 'A good game gets harder as you improve. Give the speed a variable, and write a small function, with a name you choose, that raises it a little. Call it on every catch.',
      reveal: true,
      edits: [
        { code: 'let fallSpeed = 4;', at: { after: 'let lives = 3;' } },
        { code: 'starY = starY + fallSpeed;', at: { replace: 'starY = starY + 4;' } },
        { code: '    speedUp();', at: { after: 'score = score + 1;' } },
        { code: `function speedUp() {
  fallSpeed = fallSpeed + 0.3;
}`, at: { end: true } },
      ],
      show: `// at the top:
let fallSpeed = 4;

// in dropStar(), in place of + 4:
starY = starY + fallSpeed;

// in checkCatch(), when you score:
speedUp();

// at the bottom of the file:
function speedUp() {
  fallSpeed = fallSpeed + 0.3;
}`,
      check: [/starY\s*(?:=\s*starY\s*\+|\+=)\s*[a-zA-Z_]/, /\b(?!starY\b|score\b)([a-zA-Z_]\w*)\s*(?:=\s*\1\s*\+|\+=|\+\+|=\s*\1\s*\*|\*=)/],
      hint: 'Make a variable for the speed and use it in dropStar instead of 4. Your new function adds a small amount to it, like 0.3. Call the function where you add a point.',
    },
    {
      title: 'Bug hunt', mins: 3,
      reveal: true,
      say: 'Press **Add the starter code**, then catch some stars. Your score gets stuck! Add `console.log(score);` above the bug to watch the number below your game. One `=` **sets** a value, and `===` **compares** two values. Fix the `if`.',
      edits: [
        { code: '  showHalfway();', at: { after: 'checkGameOver();' } },
        { code: `function showHalfway() {
  if (score === 5) {
    text("Halfway!", 160, 60);
  }
}`, at: { end: true } },
      ],
      check: /score\s*(?:===|==|>=)\s*5\b/,
      hint: 'Look at what is between `score` and `5` in the `if`.',
      skeleton: [
        { code: '  showHalfway();', at: { endOf: 'function draw' } },
        { code: `// TODO: Bug hunt! Catch a star and watch your score get stuck. Fix the if.
function showHalfway() {
  if (score = 5) {
    text("Halfway!", 160, 60);
  }
}`, at: { end: true } },
      ],
    },
  ],
  stretch: ['Add a bad star (a different color) that costs a life when you catch it.', 'Let players restart: look up `keyPressed()` and `loop()`.', 'Keep and show a best score.'],
  // A hint and a few lines to start from for each stretch goal, in the same order.
  stretchHelp: [
    { hint: 'Give the bad star two variables and a function, and call it in `draw()`. Then add an `if` that sends it back to the top when it falls past the bottom.', code: `// at the top
let badX = 100;
let badY = 0;
// at the bottom of the file
function dropBadStar() {
  badY = badY + 3;
  fill(255, 60, 60);
  ellipse(badX, badY, 24, 24);
  if (badY > 350 && badX > basketX - 40
      && badX < basketX + 40) {
    lives = lives - 1;
    badY = 0;
  }
}` },
    { hint: 'p5 runs a function named `keyPressed()` once each time a key goes down. Put every variable back to its starting number there, then call `loop()` to start `draw()` again.', code: `// at the bottom of the file
function keyPressed() {
  score = 0;
  lives = 3;
  resetStar();
  textAlign(LEFT);
  loop();
}` },
    { hint: 'Make one more variable. Whenever `score` is bigger than it, copy `score` into it. It matters once players can restart, so leave it out of your restart code.', code: `// at the top
let best = 0;

// in showScore(), below the "Lives" line
if (score > best) {
  best = score;
}
text("Best: " + best, 150, 28);` },
  ],
  reflect: 'Read your `draw()` out loud. Which job was hardest to write, and what does its function do? Then name one place outside this lesson where two conditions that must both be true would be useful.',
});

