// Checks for learning: short questions built into each lesson's walkthrough.
// after: show this question once the step at that position (counting from 0) is finished.
const Q = (after, q, options, answer, why, code) => ({ after, q, options, answer, why, code });
// A "read first" question: shown on that step's own card, and the step's code stays hidden until it
// is answered. Use it for a question about a line like the one the step adds, answerable from the
// step's instruction.
const first = (step, ...rest) => ({ ...Q(step, ...rest), before: true });

export const CHECKS = {
  t1: [
    // After the first class's feedback (most missed: where a rect starts, which number is the width, which
    // way y goes), each explanation now says why the answer is right and what the common mix-up is.
    // Positions are unchanged, because saved answers are stored by position.
    Q(2, 'What goes between the numbers inside the parentheses?', ['A semicolon', 'A comma', 'Nothing'], 1, 'A comma goes between each number, so the computer can tell them apart. The semicolon comes once, at the very end of the line.', 'ellipse(340, 60, 70, 70);'),
    Q(2, 'Which mark is missing from this line?', ['A comma', 'A )', 'A ;'], 1, 'The line opens a `(` after `rect` and never closes it. Every `(` needs a `)` before the `;`.', 'rect(0, 320, 400, 80;'),
    first(4, 'Where does this square appear?', ['Bottom right', 'Top left', 'Center'], 1, 'The first two numbers are x and y, and both are 0. Zero across and zero down is the top-left corner of the canvas.', 'rect(0, 0, 50, 50);'),
    Q(0, 'Which way does a bigger `y` move a shape?', ['Up', 'Down', 'Right'], 1, 'On the canvas, y counts down from the top, so a bigger y is lower. This is the opposite of a graph in math class. Turn on Grid to check.'),
    first(3, 'The order is x, y, width, height. Which number is the width?', ['340', '60', '70'], 2, 'Count along: 340 is x, 60 is y, and the third number, 70, is the width. The first two say where it goes, the last two say how big it is.', 'ellipse(340, 60, 70, 30);'),
    // Half the students missed "which corner places a rect". It now shows the ground line they just typed and asks about what they can see.
    Q(4, 'The ground has a `y` of 320. Which edge of the ground is at 320?', ['Its bottom edge', 'Its middle', 'Its top edge'], 2, 'A `rect` starts at its top-left corner and grows right and down. So 320 is its top edge. An `ellipse` is different: its numbers place its middle.', 'rect(0, 320, 400, 80);'),
    // Added later. Saved answers are stored by position in this list, so new questions go at the end.
    Q(1, 'Which line closes `draw()`?', ['Line 1', 'Line 2', 'Line 3'], 2, 'Line 1 opens the function with `{`. Line 3 is the `}` that closes it. Line 2 is the code inside.', 'function draw() {\n  background(0);\n}'),
    Q(1, 'Where does new drawing code for `draw()` go?', ['Above `function draw() {`', 'Between its `{` and `}`', 'After its closing `}`'], 1, 'Only the lines between `{` and `}` belong to `draw()`. Code above or below them is outside the function and will not run with it.'),
    // The same idea somewhere else, to see whether it travels.
    Q(11, "A map app puts a pin at (x, y). What do the two numbers say?", ["How big the pin is", "How far across and how far down", "What color the pin is"], 1, "Coordinates name a spot: across, then down."),
  ],
  t2: [
    first(0, 'What color is this square?', ['Green', 'Blue', 'Red'], 2, 'The three numbers are red, green, blue, in that order. Red is at full and the other two are 0.', 'fill(255, 0, 0);\nrect(10, 10, 20, 20);'),
    Q(3, 'Which shape ends up on top?', ['The one drawn last', 'The one drawn first', 'The biggest one'], 0, 'Code runs top to bottom, and each new shape paints over what is already there. Size does not matter.'),
    Q(2, 'What color is `fill(0)`?', ['White', 'Black', 'Red'], 1, 'One number is a gray. 0 is no light at all, which is black, and 255 is white.'),
    // The same idea somewhere else, to see whether it travels.
    Q(8, "You paint a wall blue, then red on top. Which color shows?", ["Blue", "Red", "Purple"], 1, "The last layer covers the ones before it, as in your code."),
  ],
  // Detours: short and optional, so two or three questions each.
  x1: [
    Q(1, 'Which line makes outlines thicker?', ['strokeWeight(6);', "stroke('white');", 'noStroke();'], 0, '`strokeWeight` sets how thick the outline is. `stroke` only sets its color, and `noStroke` turns it off.'),
    first(2, 'How many corners does this shape have?', ['Two', 'Three', 'Six'], 1, 'There are six numbers, but they come in pairs: an x and a y for each of three corners.', 'triangle(100, 220, 200, 140, 300, 220);'),
    Q(5, 'What does this circle look like?', ['Gold with an outline', 'Only an outline', 'Gold with no outline'], 2, '`noStroke()` turns the outline off for shapes drawn after it. `fill` still colors the inside.', "noStroke();\nfill('gold');\nellipse(200, 200, 50, 50);"),
    Q(6, 'A sign painter outlines letters in black. Which command is like choosing the outline color?', ['fill', 'strokeWeight', 'stroke'], 2, '`stroke` chooses the outline color. `fill` is the color inside the letters.'),
  ],
  x2: [
    first(1, 'When does this sound play?', ['All the time', 'Only when `score` is more than 10', 'Never'], 1, 'The line is inside the `if`, so it runs only while the answer to the question is yes.', 'if (score > 10) {\n  playSound("coin");\n}'),
    Q(2, 'Why does a sound placed straight in `draw()` buzz?', ['It is too quiet', 'Its name is wrong', 'It starts 60 times a second'], 2, '`draw()` runs about 60 times a second, so the sound starts again every time before it can finish.'),
    Q(6, 'A doorbell rings only when the button is pressed. What is the button press like?', ['The `if`', 'The sound name', 'The canvas'], 0, 'The press is the moment that decides whether the sound plays, like the question in an `if`.'),
  ],
  x3: [
    first(1, 'When does p5 run this function?', ['Before `setup()`', 'After `draw()`', 'Only on a click'], 0, 'p5 runs `preload()` first and waits for it to finish, so pictures are ready before anything is drawn.', 'function preload() {\n  palImg = loadImage(SPRITES.pal);\n}'),
    Q(2, 'What do the last two numbers do here?', ['Say where it goes', 'Set its color', 'Say how big it is'], 2, 'After the picture come x and y, then width and height. The last two are its size.', 'image(palImg, 50, 80, 64, 64);'),
    Q(4, 'A game shows a loading bar before it starts. What is it doing?', ['Getting pictures and sounds ready', 'Checking your score', 'Nothing'], 0, 'It loads what the game needs first, the same job `preload()` does.'),
  ],
  x4: [
    first(1, 'How many times does this start the music?', ['Once', '60 times a second', 'Never'], 0, '`setup()` runs one time, so the song starts once and then loops by itself.', 'function setup() {\n  playMusic(theme);\n}'),
    Q(3, 'What does a `.` mean in this line?', ['A louder note', 'The end of the song', 'One step of silence'], 2, 'Each word is one step. A note name plays a note, and a `.` plays nothing for that step.', 'lead: "E5 . G5 A5",'),
    Q(5, 'A shop plays one playlist all day. When should it press play?', ['When the shop opens', 'Each time a customer walks in', 'Never'], 0, 'Once, at the start, like `playMusic` in `setup()`. Pressing play again and again would keep restarting it.'),
  ],
  x5: [
    first(3, 'Where does this circle sit?', ['On the tip of your nose', 'In the top corner', 'On your chin'], 0, 'Point 4 is the tip of the nose. `faceX(4)` and `faceY(4)` give its place, so the circle follows your nose.', 'ellipse(faceX(4), faceY(4), 36, 36);'),
    Q(4, 'What changes when you swap the `4` for `152`?', ['The size of the dot', 'Its color', 'Which point it follows'], 2, 'The number names a point on the face. 152 is the chin, so the dot moves there.'),
    Q(6, 'On the template, you draw stars over the eyes. Where do they show up?', ['On your eyes', 'In the corners of the screen', 'Nowhere'], 0, 'The template is a map of the face. Each part of the picture is stretched onto the matching part of your face.'),
    Q(9, 'A phone unlocks when it sees its owner. What must it find first?', ['The points of a face', 'The battery level', 'A password'], 0, 'It finds a face and its points, as your model does, and then compares them with the owner\'s.'),
  ],
  t3: [
    // After the first classes' feedback (about half missed every question here), the questions about
    // a line of code sit on that line's card (`first`), wording is plainer, and each explanation names the mix-up.
    Q(0, 'How often does `draw()` run?', ['Once', 'Only when you click', 'About 60 times a second'], 2, '`setup()` is the one that runs once. `draw()` runs again and again, about 60 times a second, and paints the picture each time.'),
    first(1, 'In this line, what is the variable\'s name?', ['let', 'score', '0'], 1, 'The name comes right after `let`. `let` is the word that makes a variable, and 0 is the number put in it.', 'let score = 0;'),
    first(6, 'After this runs, what is `x`?', ['7', '5', '2'], 0, 'x starts as 5. The second line means "x becomes x + 2", so the computer works out 5 + 2 and puts 7 back in x.', 'let x = 5;\nx = x + 2;'),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(4, 'Where does this circle appear?', ['x = 300', 'x = 100', 'x = 20'], 0, 'Wherever the name `spot` is written, the computer uses the number it holds. That number is 300, so the circle is at x = 300.', 'let spot = 300;\nellipse(spot, 100, 20, 20);'),
    Q(4, 'To move both shapes to 300, how many numbers do you change?', ['Two: one in each `ellipse`', 'One: the 50', 'None'], 1, 'Only the 50 in the `let` line. Both shapes use the name `saucerX`, so both follow it. That is why a variable saves work.', 'let saucerX = 50;\nellipse(saucerX, 120, 90, 30);\nellipse(saucerX, 108, 40, 30);'),
    Q(11, 'Which of these would a game keep in a variable?', ['The player\'s score', 'The Run button', 'The shape of the screen'], 0, 'A variable holds a value the game must remember and change. A score goes up as you play, so it needs one.'),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(10, "Which line makes `meteorY` grow by 3 every frame?", ["let meteorY = 3;", "meteorY = meteorY + 3;", "meteorY = 3;"], 1, "It takes the old value, adds 3, and puts the answer back, every frame. `meteorY = 3;` would only set it to 3 again and again."),
    // Added with the scope step. Saved answers go by position, so it sits at the end.
    Q(7, 'This variable must be made only once. Where does its line go?', ['Inside `draw()`', 'At the top, outside every function', 'Inside `draw()`, at the end'], 1, 'At the top it runs once, so the number can build up. Anywhere inside `draw()` it would be made again, and set back to 0, every frame.', 'let count = 0;'),
  ],
  t4: [
    first(1, 'The mouse is at x = 100. Where is this circle?', ['x = 100', 'x = 120', 'x = 80'], 1, '`mouseX` holds 100, so the computer works out 100 + 20. The circle sits 20 dots right of the mouse.', 'ellipse(mouseX + 20, 200, 30, 30);'),
    first(2, 'When does this code run?', ['All the time', 'Only while the mouse is pressed', 'Only once'], 1, 'An `if` runs its code only while the answer to its question is yes. Here it asks: is the mouse pressed?', 'if (mouseIsPressed) {\n  fill(0);\n}'),
    Q(2, 'What is wrong with this code?', ['Nothing', 'The { is never closed', 'It needs a comma'], 1, 'The `if` opens a `{` and nothing closes it. Every `{` needs a matching `}`.', 'if (mouseX > 200) {\n  fill(255, 0, 0);'),
    // Added with the rewrite of the variables lessons.
    first(0, 'This code never sets `mouseX`. So who keeps changing it?', ['Your own code', 'p5 does it for you', 'Nobody: it never changes'], 1, 'p5 makes `mouseX` and keeps changing it to match the mouse. Your code never sets it. It only uses it.', 'ellipse(mouseX, mouseY, 100, 100);'),
    first(3, 'Which variable did the programmer make?', ['mouseX', 'mouseY', 'hatSize'], 2, 'Look for the `let` line: only `hatSize` has one. p5 makes the mouse ones.', 'let hatSize = 30;\nellipse(mouseX, mouseY, hatSize, hatSize);'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "Which of these is input to a phone?", ["A tap on the screen", "The picture it shows", "The sound it plays"], 0, "Input is information coming in from the person using it."),
  ],
  // Rewritten with the lesson. The questions of the version before are under t5@1, and so on below:
  // saved answers go by position, so an old version's list is never changed.
  t5: [
    first(8, 'If `speedX` is 3, what is it after this line?', ['3', '0', '-3'], 2, 'Multiplying by -1 flips the direction.', 'speedX = speedX * -1;'),
    first(5, 'The canvas is 400 wide and `ballX` is 250. What is the answer?', ['true', 'false', '250'], 1, '250 is not greater than 400, so the answer is false.', 'ballX > width'),
    Q(6, 'A ball has a speed of -5. Which way does it move?', ['Right', 'Left', 'It stays still'], 1, 'A negative speed makes x smaller each frame, and smaller x is to the left.'),
    Q(9, 'The ball is 40 wide. Why check `width - 23`, not `width`?', ['So its edge stops at the wall', 'To make it faster', 'To make it smaller'], 0, 'ballX is the center. The edge is 20 away, and the ball moves 3 more each frame.'),
    Q(11, '`ballY` is 100. Which lines run?', ['The `if` lines', 'The `else` lines', 'Both'], 1, '100 is not greater than 200, so the answer is false. When the answer is false, the `else` lines run.', 'if (ballY > 200) {\n  fill(255, 100, 120);\n} else {\n  fill(120, 200, 255);\n}'),
    Q(12, 'The ball looks right but moves too slowly. Which function do you open?', ['`drawBall`', '`showBounces`', '`moveBall`'], 2, 'Moving is the job of `moveBall`. With one function for each job, the name tells you where to look.'),
    // The same idea somewhere else, to see whether it travels.
    Q(13, 'A door opens only if your card is valid. What is the condition?', ['The card is valid', 'Opening', 'The door'], 0, 'A condition is the true-or-false question that decides.'),
  ],
  't5@1': [
    first(4, 'If `speedX` is 3, what is it after this line?', ['3', '0', '-3'], 2, 'Multiplying by -1 flips the direction.', 'speedX = speedX * -1;'),
    Q(6, 'The ball is 40 wide. Why check `width - 23`, not `width`?', ['So its edge stops at the wall', 'To make it faster', 'To make it smaller'], 0, 'ballX is the center. The edge is 20 away, and the ball moves 3 more each frame.'),
    // The same idea somewhere else, to see whether it travels.
    Q(10, "A door opens only if your card is valid. What is the condition?", ["The door", "Opening", "The card is valid"], 2, "A condition is the true-or-false question that decides."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    first(2, 'The canvas is 400 wide and `ballX` is 250. What is the answer?', ['true', 'false', '250'], 1, '250 is not greater than 400, so the answer is false.', 'ballX > width'),
    Q(3, 'A ball has a speed of -5. Which way does it move?', ['Right', 'Left', 'It stays still'], 1, 'A negative speed makes x smaller each frame, and smaller x is to the left.'),
    // Three in four missed this when it also asked them to halve the canvas height in their head. It now asks one thing.
    Q(8, '`ballY` is 100. Which lines run?', ['The `if` lines', 'The `else` lines', 'Both'], 1, '100 is not greater than 200, so the answer is false. When the answer is false, the `else` lines run.', 'if (ballY > 200) {\n  fill(255, 100, 120);\n} else {\n  fill(120, 200, 255);\n}'),
  ],
  t6: [
    first(7, 'When is this condition true?', ['When either part is true', 'When both parts are true', 'Never'], 1, '&& means and. Every part must be true.', 'if (starY > 350 && starX > 100) {'),
    Q(10, 'When is this condition true?', ['Only if both are true', 'Never', 'If either one is true'], 2, '`||` means **or**: one true part is enough. `&&` is the one that needs both.', 'if (lives <= 0 || score >= 20) {'),
    Q(3, 'Which number can this never give?', ['25', '300', '500'], 2, 'random stays between its two numbers, so it never goes above 380.', 'random(20, 380)'),
    Q(5, 'Two jobs both call `resetStar()`. How many times did you write it?', ['Once', 'Twice', 'Never'], 0, 'You write a function once. Any line that needs the job can call it.'),
    first(6, '`starY` is 100. What does `isLow()` give back?', ['100', 'false', 'true'], 1, '100 is not greater than 350, so the answer handed back is false.', 'function isLow() {\n  return starY > 350;\n}'),
    Q(9, 'What does `noLoop()` do?', ['Starts the game again', 'Stops `draw()` from repeating', 'Hides the star'], 1, 'draw() stops, so the game freezes on its last frame.'),
    // The same idea somewhere else, to see whether it travels.
    Q(12, 'A ride needs you to be tall enough and have a ticket. Which operator fits?', ['`&&`', '`||`', '`=`'], 0, 'You need both things, so it is **and**, written `&&`. With `||`, one of them would be enough.'),
  ],
  't6@1': [
    first(4, 'When is this condition true?', ['When either part is true', 'When both parts are true', 'Never'], 1, '&& means and. Every part must be true.', 'if (starY > 350 && starX > 100) {'),
    Q(7, 'When is this condition true?', ['Only if both are true', 'Never', 'If either one is true'], 2, '`||` means **or**: one true part is enough. `&&` is the one that needs both.', 'if (lives <= 0 || score >= 20) {'),
    // The same idea somewhere else, to see whether it travels.
    Q(9, "A ride needs you to be tall enough and have a ticket. Which operator fits?", ["`&&`", "`||`", "`=`"], 0, "You need both things, so it is **and**, written `&&`. With `||`, one of them would be enough."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(1, 'Which number can this never give?', ['25', '300', '500'], 2, 'random stays between its two numbers, so it never goes above 380.', 'random(20, 380)'),
    Q(3, 'With only this check, when does the score go up?', ['Only on a catch', 'Whenever a star gets low', 'Never'], 1, 'It asks how low the star is, not where the basket is.', 'if (starY > 350) {'),
    Q(6, 'What does `noLoop()` do?', ['Starts the game again', 'Stops `draw()` from repeating', 'Hides the star'], 1, 'draw() stops, so the game freezes on its last frame.'),
  ],
  p1: [
    first(1, 'What is `y` at the end?', ['104', '105', '103'], 1, 'y becomes 102, vy becomes 3, then y becomes 105.', 'let y = 100;\nlet vy = 2;\ny = y + vy;\nvy = vy + 1;\ny = y + vy;'),
    Q(1, 'Why does the player speed up while falling?', ['Gravity adds to the velocity each frame', 'The canvas gets bigger', 'draw() runs faster'], 0, 'Velocity grows, so the position changes more each frame.'),
    Q(7, 'Why is the jump velocity negative?', ['It makes the jump slower', 'Up means a smaller y', 'Gravity is negative'], 1, 'Moving up means y gets smaller.'),
    // The same idea somewhere else, to see whether it travels.
    Q(8, "A car speeds up by the same amount every second. What plays the part of gravity?", ["The car's position", "The amount added each second", "The road"], 1, "Gravity is the steady amount added to the speed."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(3, '`gravity` goes from 0.6 to 0.1. What happens to the fall?', ['It speeds up more slowly', 'It speeds up faster', 'Nothing changes'], 0, 'Less is added to the velocity each frame, so the fall builds slowly.'),
    Q(6, 'A player starts with a velocity of -12. Which way do they move first?', ['Up', 'Down', 'Sideways'], 0, 'A negative velocity makes y smaller, and smaller y is higher.'),
  ],
  p2: [
    Q(2, 'What is `x` now?', ['400', '410', '0'], 0, 'constrain holds x at the top of the range.', 'let x = 410;\nx = constrain(x, 0, 400);'),
    Q(0, 'Which one is best for holding a key down?', ['keyPressed()', 'mouseIsPressed', 'keyIsDown()'], 2, 'keyIsDown is checked every frame.'),
    Q(7, 'Why check `playerVY >= 0` before landing?', ['So you can jump up through it', 'To make coins appear', 'To stop gravity'], 0, 'You only land when you are falling.'),
    // The same idea somewhere else, to see whether it travels.
    Q(8, "A volume slider cannot go below 0 or above 10. Which function does that?", ["dist()", "constrain()", "random()"], 1, "constrain keeps a number inside two limits."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    first(0, 'The right arrow is held for 3 frames. How far does `playerX` move?', ['4', '12', '3'], 1, 'keyIsDown is checked every frame, so 4 is added three times.', 'if (keyIsDown(RIGHT_ARROW)) {\n  playerX = playerX + 4;\n}'),
    Q(5, 'The player is in the middle of a jump. What is `onGround`?', ['true', 'false', '0'], 1, 'Each frame sets it to false, and nothing is under the player to set it back.'),
  ],
  p3: [
    first(3, 'What does `!coinTaken` mean?', ['The coin was taken', 'The coin was not taken', 'Coins are worth more'], 1, '! means not.', 'if (!coinTaken) {'),
    Q(5, 'When can this player win?', ['Any time', 'Only before getting the coin', 'After the coin, at the flag'], 2, 'Both parts of && must be true.', 'if (coinTaken && playerX > goalX) {'),
    // The same idea somewhere else, to see whether it travels.
    Q(7, "A light switch is either on or off. What kind of value is that?", ["A number", "A boolean", "A list"], 1, "A boolean holds only true or false."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(2, 'The player walks toward the coin. What happens to the number from `dist`?', ['It gets smaller', 'It gets bigger', 'It stays the same'], 0, 'dist is how far apart two points are, so it shrinks as they get closer.'),
    Q(6, 'The player touched the spike, then walked away. What is `lost`?', ['false', 'true', '0'], 1, 'Nothing sets it back to false, so it stays true.'),
  ],
  p4: [
    Q(1, 'What makes a function actually run?', ['Calling it by name', 'Writing it', 'Saving the file'], 0, 'Writing it only teaches the computer. A call runs it.'),
    first(2, 'How many tiles does this draw?', ['4', '5', '6'], 1, 'x is 0, 40, 80, 120, 160. Then 200 is not under 200.', 'for (let x = 0; x < 200; x = x + 40) {\n  rect(x, 360, 38, 40);\n}'),
    // The same idea somewhere else, to see whether it travels.
    Q(6, "You must draw 100 fence posts. What saves you from writing 100 lines?", ["A for loop", "A bigger canvas", "A comment"], 0, "A loop repeats one piece of code as many times as you need."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(3, "What is the last value of `x` that runs?", ["160", "200", "240"], 0, "x is 0, 40, 80, 120, 160. Then 200 is not under 200, so the loop stops.", "for (let x = 0; x < 200; x = x + 40) {"),
    Q(4, "A loop's step changes from 40 to 80. How many things does it draw?", ["Twice as many", "Half as many", "The same number"], 1, "The counter jumps twice as far, so it reaches the end in half the passes."),
  ],
  p5: [
    first(0, 'What is `plats[0].y` here?', ['10', '50', '20'], 2, 'The first item has y: 20. Counting starts at 0.', 'let plats = [{ x: 10, y: 20 }, { x: 50, y: 60 }];'),
    Q(4, 'You add one more platform to the list. What else must you change?', ['Nothing', 'Every loop', 'The canvas size'], 0, '.length grows, so loops handle it.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "A music app keeps your playlist in order. What is the playlist?", ["A boolean", "An array", "A function"], 1, "An ordered list of items is an array."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(3, "A list holds 3 platforms. What is `platforms.length`?", ["2", "3", "4"], 1, "length is how many items the list holds."),
  ],
  p6: [
    first(1, 'What is left in the list?', ['[2, 3]', '[1, 3]', '[1, 2]'], 1, 'splice(1, 1) removes one item at position 1.', 'let a = [1, 2, 3];\na.splice(1, 1);'),
    Q(1, 'Why loop backward when removing items?', ['It is faster to type', 'Removing slides later items down, so forward loops skip one', 'Backward loops use less color'], 1, 'Going backward, the items that slide are already checked.'),
    Q(2, 'What does `coins.length === 0` mean?', ['There is one coin left', 'The first coin is gone', 'The list is empty'], 2, '=== asks "exactly equal?"'),
    // The same idea somewhere else, to see whether it travels.
    Q(4, "You finish a chore and cross it off your list. Which array method is that like?", ["push()", "splice()", "length"], 1, "splice removes an item from a list."),
  ],
  p7: [
    Q(1, 'In this level, how far is `#` from the left edge?', ['80 dots', '2 dots', '40 dots'], 0, 'It is at column 2, and each tile is 40 wide.', 'let row = "..#.";'),
    Q(2, 'A level has 3 rows of 4 tiles. How many times does the inner loop body run?', ['7', '12', '4'], 1, '3 rows times 4 columns.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "Which of these is 2D data, with rows and columns?", ["A chessboard", "A single number", "A sentence spoken aloud"], 0, "A chessboard is a grid: rows of squares."),
  ],
  p8: [
    Q(1, 'What is `h` now?', ['8', '5', '6'], 2, '5 + 3 is 8, and constrain holds it at 6.', 'let h = 5;\nh = constrain(h + 3, 0, 6);'),
    Q(0, 'Why use `push()` and `pop()` around the camera?', ['To add items to a list', 'To make it faster', 'To keep the score from moving'], 2, 'pop() undoes the shift before the score is drawn.'),
    Q(3, 'Why limit how big the gaps can be?', ['So every level can be beaten', 'So the code is shorter', 'So it uses less color'], 0, 'Constraints keep random levels possible.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "A game makes a new maze every time you play. What is that called?", ["Procedural generation", "A sprite sheet", "A boolean"], 0, "Rules and random numbers build the maze, not a person."),
  ],
  a1: [
    first(1, 'What is `x` at the end?', ['4', '16', '7'], 0, 'Subtract 3 twice from 10.', 'let speed = 3;\nlet x = 10;\nx = x - speed;\nx = x - speed;'),
    Q(1, 'Which key should make `playerY` smaller?', ['Down', 'Up', 'Left'], 1, 'Up means a smaller y.'),
    Q(6, 'When does the `else` part run?', ['Always', 'When the if is true', 'When the if is false'], 2, 'else handles the other case.'),
    // The same idea somewhere else, to see whether it travels.
    Q(7, "A game has one `speed` variable used by all four arrow keys. Why is that useful?", ["One change speeds up every direction", "It makes the canvas bigger", "It removes the need for keys"], 0, "A value written once can be changed once."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(5, 'The pond is 140 wide. How far is its edge from its center?', ['140', '70', '280'], 1, 'The edge is half the width from the center. Half of 140 is 70.'),
    first(6, 'The player is 90 from the pond\'s center. What is `speed`?', ['1', '3', '90'], 1, '90 is not under 70, so the answer is false and the else line runs.', 'if (dist(playerX, playerY, 280, 280) < 70) {\n  speed = 1;\n} else {\n  speed = 3;\n}'),
  ],
  a2: [
    first(1, 'What is `x` at the end?', ['55', '50', '5'], 1, 'The last line undoes the move.', 'let oldX = 50;\nlet x = 50;\nx = x + 5;\nx = oldX;'),
    Q(1, 'Why save `oldX` before moving?', ['So you can undo the move', 'To go faster', 'To draw a wall'], 0, 'If you hit a wall, you go back.'),
    Q(3, 'For two boxes to overlap, how many of the four checks must be true?', ['One', 'Two', 'All four'], 2, 'That is why the checks use &&.'),
    // The same idea somewhere else, to see whether it travels.
    Q(6, "A robot vacuum stops when it reaches a wall. What is it checking for?", ["A collision", "A loop", "A color"], 0, "It checks whether it is touching something."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(2, 'A line sets `playerX = oldX` every frame. What can the player still do?', ['Move left and right', 'Move up and down', 'Nothing'], 1, 'Only the x move is taken back. Nothing undoes y.'),
    Q(4, 'With `||` between two checks, how many must be true?', ['Both', 'Just one', 'Neither'], 1, '|| means or, so one true check is enough. That is why the player got stuck.'),
  ],
  a3: [
    first(1, 'What happens when this runs?', ['Nothing', 'The game stops', 'It logs locked'], 2, '`!hasKey` is true when hasKey is false.', 'let hasKey = false;\nif (!hasKey) {\n  console.log("locked");\n}'),
    Q(1, 'What does `hasKey` hold?', ['A number', 'true or false', 'A color'], 1, 'It is a boolean.'),
    Q(3, 'When does the door block you?', ['When you do not have the key', 'When you have the key', 'Always'], 0, '!hasKey is true when you have no key.'),
    // The same idea somewhere else, to see whether it travels.
    Q(7, "A vending machine gives a snack only after you pay. What does it remember?", ["Its state: paid or not paid", "The weather", "Your name"], 0, "State is what has happened so far."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(4, 'The game starts with `hasKey` as true. What does the player see?', ['No key and no door', 'A locked door', 'Two keys'], 0, 'Both are drawn only while !hasKey is true.'),
  ],
  a4: [
    Q(1, 'What makes `resetGame` actually run?', ['Writing it', 'Pressing Save', 'Calling resetGame()'], 2, 'A call runs the function.'),
    first(2, 'How many trees does this draw?', ['5', '4', '6'], 0, 'x is 0, 40, 80, 120, 160. Then 200 is not under 200.', 'for (let x = 0; x < 200; x = x + 40) {\n  ellipse(x, 390, 44, 44);\n}'),
    // The same idea somewhere else, to see whether it travels.
    Q(6, "You must plant 40 trees in a row. What saves you from writing 40 lines?", ["A comment", "A for loop", "A boolean"], 1, "A loop repeats one piece of code as many times as you need."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(3, "What is the last value of `x` that runs?", ["160", "200", "240"], 0, "x is 0, 40, 80, 120, 160. Then 200 is not under 200, so the loop stops.", "for (let x = 0; x < 200; x = x + 40) {"),
    Q(4, "A loop's step changes from 40 to 80. How many things does it draw?", ["Twice as many", "Half as many", "The same number"], 1, "The counter jumps twice as far, so it reaches the end in half the passes."),
  ],
  a5: [
    first(0, 'What is `walls[1].x` here?', ['10', '70', '30'], 1, 'Counting starts at 0, so [1] is the second one.', 'let walls = [{ x: 10 }, { x: 70 }, { x: 30 }];'),
    Q(3, 'What does `hitsWall(x, y)` give back?', ['A number', 'A wall', 'true or false'], 2, 'return hands back the answer.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "You ask a calculator for 6 times 7 and it shows 42. What is the 42 like?", ["A parameter", "A return value", "A loop"], 1, "It is the answer handed back."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(4, "A list holds 2 walls. Which one is `walls[0]`?", ["The first", "The second", "Neither"], 0, "Counting starts at 0, so [0] is the first item."),
  ],
  a6: [
    Q(0, 'Does `won` become true?', ['Yes', 'No, two gems are left', 'No, the length is 1'], 1, 'The length is 2, not 0.', 'let gems = [1, 2];\nif (gems.length === 0) {\n  won = true;\n}'),
    Q(2, 'Why loop backward when removing items?', ['Removing slides later items down, so forward loops skip one', 'It is faster to type', 'Forward loops cannot use splice'], 0, 'Going backward, the items that slide are already checked.'),
    Q(4, 'Which line asks if the list is empty?', ['gems = 0', 'gems.length === 0', 'gems[0] === 0'], 1, '.length counts the items.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "Your to-do list has 0 items left. Which check tells a program you are done?", ["list.length === 0", "list.push(0)", "list = 0"], 0, "A length of 0 means the list is empty."),
  ],
  a7: [
    Q(1, 'In this row, how far is `#` from the left edge?', ['2 dots', '40 dots', '80 dots'], 2, 'It is at column 2, and each tile is 40 wide.', 'let row = "..#.";'),
    Q(2, 'A map has 10 rows of 10 tiles. How many tiles do the loops visit?', ['100', '20', '10'], 0, '10 rows times 10 columns.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "A calendar has 5 rows of 7 days. How would code visit every day?", ["One if statement", "A loop inside a loop", "A single variable"], 1, "One loop walks the rows, the other walks the days in each row."),
  ],
  a8: [
    Q(0, 'What is `h` at the end?', ['3', '5', '8'], 0, 'The if is false, so h never changes.', 'let h = 3;\nif (h > 5) {\n  h = 8;\n}'),
    Q(0, 'In a queue, who goes next?', ['The newest', 'The first one in line', 'Someone random'], 1, 'Add at the back, take from the front.'),
    Q(2, 'Why does BFS find a shortest path?', ['It guesses well', 'It tries the longest paths first', 'It spreads out one ring at a time'], 2, 'The first time it arrives, no shorter way exists.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "A map app finds the route with the fewest turns. Which idea from today does it use?", ["A sprite sheet", "A shortest-path search", "A boolean"], 1, "It searches outward until it reaches the goal."),
  ],
  s1: [
    first(1, 'The left key is not held. What is `x`?', ['95', '105', '100'], 2, 'The if is false, so x stays the same.', 'let x = 100;\nif (keyIsDown(LEFT_ARROW)) {\n  x = x - 5;\n}'),
    Q(1, 'What does `keyIsDown` tell you?', ['A key is held right now', 'A key was ever pressed', 'Which key is biggest'], 0, 'It checks every frame.'),
    Q(5, 'Why does the flame flicker?', ['The canvas shakes', 'random() gives a new number each frame', 'Colors fade over time'], 1, 'draw() runs 60 times a second.'),
    // The same idea somewhere else, to see whether it travels.
    Q(6, "A game rolls dice. Which function gives a different number each time?", ["constrain()", "random()", "dist()"], 1, "random gives a new number on every call."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(2, '`shipSpeed` changes from 5 to 15. Which directions get faster?', ['Only left', 'Only right', 'Both'], 2, 'Both arrow checks use the same name, so one number changes both.'),
    Q(4, 'This line runs 60 times a second. What do you see?', ['One number that never changes', 'A number that keeps changing', 'Nothing'], 1, 'random gives a new number each time it runs.', 'text(round(random(1, 6)), 10, 24);'),
  ],
  s2: [
    first(1, 'When can this fire?', ['Any time', 'When a bullet is active', 'On space, with no active bullet'], 2, '!bulletActive means no bullet is flying.', 'if (key === " " && !bulletActive) {'),
    Q(4, 'Why turn the bullet off above the screen?', ['So you can fire again', 'To save color', 'To stop the game'], 0, 'Only one bullet can be active.'),
    // The same idea somewhere else, to see whether it travels.
    Q(7, "A text message is written, sent, then deleted. What is that sequence called?", ["Its lifecycle", "Its coordinates", "Its loop"], 0, "A lifecycle is the stages something goes through."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(2, 'You press space once. What is `bulletActive` afterward?', ['true', 'false', 'It flips back at once'], 0, 'keyPressed sets it to true, and nothing sets it back yet.'),
    Q(6, 'Without `!bulletActive`, what does a second press do?', ['Nothing', 'Moves the bullet back to the ship', 'Fires two bullets'], 1, 'There is only one bullet, so firing again just restarts it.'),
  ],
  s3: [
    first(2, 'When is this condition true?', ['At both edges at once', 'At either edge', 'Never'], 1, '|| means or.', 'if (enemyX > 370 || enemyX < 0) {'),
    Q(4, 'What does `dist` give you?', ['A color', 'A speed', 'How far apart two points are'], 2, 'A small distance means a hit.'),
    // The same idea somewhere else, to see whether it travels.
    Q(7, "Everyone beats your game on the first try. What should you tune?", ["The font", "The balance: speeds and goals", "The canvas size"], 1, "Balance is tuning numbers until it is neither too easy nor too hard."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(1, 'With only this line, what does the enemy do at the wall?', ['Turns around', 'Slides off the screen', 'Stops'], 1, 'Nothing checks for the wall yet, so it keeps going.', 'enemyX = enemyX + enemySpeed;'),
    Q(3, 'The bullet flies toward the enemy. What happens to the number from `dist`?', ['It gets smaller', 'It gets bigger', 'It stays the same'], 0, 'dist is how far apart two points are, so it shrinks as they get closer.'),
  ],
  s4: [
    first(2, 'What is `t` at the end?', ['6', '3', '2'], 0, 'The loop runs 3 times and adds 2 each time.', 'let t = 0;\nfor (let i = 0; i < 3; i = i + 1) {\n  t = t + 2;\n}'),
    Q(1, 'What makes `resetGame` actually run?', ['Calling resetGame()', 'Writing it', 'Pressing Save'], 0, 'A call runs the function.'),
    Q(5, 'What is `410 % 400`?', ['400', '10', '1'], 1, '% gives the remainder, which wraps stars to the top.'),
    // The same idea somewhere else, to see whether it travels.
    Q(6, "A clock goes from 59 seconds back to 0. Which operator makes numbers wrap like that?", ["%", "+", "&&"], 0, "% gives the remainder, so numbers wrap around."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(3, "What is the last value of `x` that runs?", ["160", "200", "240"], 0, "x is 0, 40, 80, 120, 160. Then 200 is not under 200, so the loop stops.", "for (let x = 0; x < 200; x = x + 40) {"),
    Q(4, "A loop's step changes from 40 to 80. How many things does it draw?", ["Twice as many", "Half as many", "The same number"], 1, "The counter jumps twice as far, so it reaches the end in half the passes."),
  ],
  s5: [
    first(0, 'What does this log?', ['2', '3', '4'], 1, 'length counts the items.', 'let bullets = [1, 2, 3];\nconsole.log(bullets.length);'),
    Q(1, 'What does `push` do?', ['Removes the last item', 'Moves an item up', 'Adds an item to the end'], 2, 'Each shot adds one bullet.'),
    Q(2, 'Why loop backward when removing items?', ['Removing slides later items down, so forward loops skip one', 'It is faster to type', 'Bullets move up'], 0, 'Going backward, the items that slide are already checked.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "A new message arrives in a chat. Which array method adds it to the end?", ["splice()", "push()", "length"], 1, "push adds an item to the end of a list."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(4, "Three bullets are flying and one leaves the top. What is `bullets.length`?", ["3", "2", "0"], 1, "That bullet is removed from the list, so two are left."),
  ],
  s6: [
    Q(0, 'What does this log?', ['5', 'true', '6'], 2, 'e.x starts at 5, and goes up by 1.', 'let e = { x: 5, alive: true };\ne.x = e.x + 1;\nconsole.log(e.x);'),
    Q(2, 'With 6 enemies and 10 bullets, how many checks happen each frame?', ['16', '60', '10'], 1, 'Each enemy checks every bullet.'),
    Q(3, 'When do you win now?', ['At 100 points', 'When a bullet hits', 'When the enemy list is empty'], 2, 'enemies.length === 0.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "Every student shakes hands with every teacher: 5 students, 4 teachers. How many handshakes?", ["9", "20", "5"], 1, "Every pair is checked: 5 times 4."),
  ],
  s7: [
    Q(0, 'What is `s.hp` at the end?', ['2', '3', '0'], 0, 'The constructor sets 3, and hit takes away 1.', 'class Ship {\n  constructor() {\n    this.hp = 3;\n  }\n  hit() {\n    this.hp = this.hp - 1;\n  }\n}\nlet s = new Ship();\ns.hit();'),
    Q(0, 'What does `this.x` mean inside a class?', ['This particular enemy\'s x', 'Every enemy\'s x', 'The mouse x'], 0, 'Each object keeps its own values.'),
    Q(2, 'To add a new wave, what do you change?', ['The Enemy class', 'One line in the waves list', 'Every loop'], 1, 'That is data-driven design.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "A quiz app reads its questions from a list. How do you add a question?", ["Rewrite the whole app", "Add one item to the list", "Change the font"], 1, "The rules live in data, so you edit the data."),
  ],
  s8: [
    Q(0, 'What is `mode` at the end?', ['aim', 'fire', 'Both'], 1, 'Only the first branch runs.', 'let mode = "aim";\nif (mode === "aim") {\n  mode = "fire";\n} else {\n  mode = "aim";\n}'),
    Q(0, 'How many states can the boss be in at once?', ['Three', 'Two', 'One'], 2, 'That is what a state machine means.'),
    Q(3, 'What does `atan2` give you?', ['The angle toward a point', 'The distance', 'A random number'], 0, 'cos and sin turn the angle into movement.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "A traffic light is green, then yellow, then red. What is each color?", ["A state", "A loop", "A parameter"], 0, "It is in one state at a time, with rules for switching."),
  ],
  m1: [
    first(3, 'What is `botX` at the end?', ['48', '52', '80'], 1, 'The bot is left of the player, so it moves right.', 'let botX = 50;\nlet playerX = 80;\nif (botX < playerX) {\n  botX = botX + 2;\n}'),
    Q(0, 'What makes machine learning different?', ['It runs faster', 'It finds its own rules from examples', 'It only works in games'], 1, 'A programmer does not write each rule.'),
    Q(3, 'The bot is left of the player. Which rule runs?', ['botX gets smaller', 'botY gets smaller', 'botX gets bigger'], 2, 'if (botX < playerX), move right.'),
    // The same idea somewhere else, to see whether it travels.
    Q(7, "A thermostat turns the heat on below 65 degrees. What kind of AI is that?", ["Machine learning", "Rule-based", "A neural network"], 1, "A person wrote the rule. Nothing was learned."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(4, 'Every bot rule uses `botSpeed`. How many numbers must change to speed the bot up?', ['One', 'Four', 'Eight'], 0, 'All four rules use the same name, so one number changes them all.'),
    Q(5, 'The bot stands exactly on the player. What does `dist` give?', ['0', '1', '100'], 0, 'dist is how far apart two points are. On the same spot, that is 0.'),
  ],
  m2: [
    Q(5, 'What is `won`?', ['true', 'false', '100'], 0, 'score is 100, so the comparison is true.', 'let score = 90;\nscore = score + 10;\nlet won = score >= 100;'),
    Q(1, 'What happens when `dist` is under 25?', ['The coin was reached', 'The game ends', 'The bot speeds up'], 0, 'A small distance means they touch.'),
    Q(3, 'What can `lost` hold?', ['Any number', 'true or false', 'A color'], 1, 'It is a boolean.'),
    // The same idea somewhere else, to see whether it travels.
    Q(6, "In a board game, the first player always wins. What is wrong with it?", ["It is not fair", "It has no loops", "It is too colorful"], 0, "Every player should have a real chance."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    first(1, 'The player is 10 away from the coin. Do the lines inside run?', ['Yes', 'No', 'Only the first time'], 0, '10 is less than 25, so the answer is true and the lines run.', 'if (dist(playerX, playerY, coinX, coinY) < 25) {\n  score = score + 10;\n}'),
    Q(4, 'The bot caught you, then moved away. What is `lost` now?', ['false', 'true', '28'], 1, 'Nothing sets it back to false, so it stays true.'),
  ],
  m3: [
    Q(5, 'What does this log?', ['left', 'go', 'Nothing'], 2, 'The label is not "right", so the if is skipped.', 'let label = "left";\nif (label === "right") {\n  console.log("go");\n}'),
    Q(0, 'What did you give the model to learn from?', ['Rules you wrote', 'A list of colors', 'Labeled examples'], 2, 'Examples, not rules.'),
    Q(7, 'Your model fails in a new room. Why?', ['Its examples did not include that room', 'The code has a typo', 'The computer is too slow'], 0, 'A model only knows what its examples showed it.'),
    // The same idea somewhere else, to see whether it travels.
    Q(7, "A photo app learned \"cat\" only from orange cats. What might it get wrong?", ["Orange cats", "Cats of other colors", "Nothing"], 1, "A model only knows what its examples showed it."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(4, 'You step out of the picture. What does the model do?', ['Stops answering', 'Still picks one of its classes', 'Crashes the game'], 1, 'A model always gives its best guess, even when nothing fits.'),
    first(5, 'The model says "up". Is this true or false?', ['true', 'false', 'Neither'], 1, '=== asks if two things are exactly the same. "up" is not "left".', 'label === "left"'),
  ],
  m4: [
    Q(1, 'What makes `resetGame` actually run?', ['Writing it', 'Calling resetGame()', 'Pressing Save'], 1, 'A call runs the function.'),
    first(2, 'How many lights does this draw?', ['4', '6', '5'], 2, 'x is 0, 40, 80, 120, 160. Then 200 is not under 200.', 'for (let x = 0; x < 200; x = x + 40) {\n  ellipse(x, 8, 8, 8);\n}'),
    // The same idea somewhere else, to see whether it travels.
    Q(6, "You must draw 30 ceiling lights. What saves you from writing 30 lines?", ["A for loop", "A boolean", "A comment"], 0, "A loop repeats one piece of code as many times as you need."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(3, "What is the last value of `x` that runs?", ["160", "200", "240"], 0, "x is 0, 40, 80, 120, 160. Then 200 is not under 200, so the loop stops.", "for (let x = 0; x < 200; x = x + 40) {"),
    Q(4, "A loop's step changes from 40 to 80. How many things does it draw?", ["Twice as many", "Half as many", "The same number"], 1, "The counter jumps twice as far, so it reaches the end in half the passes."),
  ],
  m5: [
    first(2, 'What does this add to `memories`?', ['One object', 'Three lists', 'Nothing'], 0, 'push adds one item: this object.', 'memories.push({ x: 10, y: 20, move: "left" });'),
    Q(5, 'How does nearest neighbor make its guess?', ['It picks at random', 'It copies the most similar memory', 'It uses the newest memory'], 1, 'It finds the closest example and reuses its answer.'),
    // The same idea somewhere else, to see whether it travels.
    Q(7, "A store suggests what shoppers like you bought. Which idea is that closest to?", ["Nearest neighbor", "A for loop", "A sprite sheet"], 0, "It guesses from the most similar past examples."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(3, "The player stands still for a minute. What happens to `memories.length`?", ["It stays the same", "It keeps growing", "It goes to 0"], 0, "A memory is saved only after a move."),
    Q(6, "What kind of value does `predictMove()` give back?", ["A number", "A word such as \"left\"", "true or false"], 1, "It returns the move stored in the nearest memory."),
  ],
  m6: [
    Q(1, 'What is `right` at the end?', ['0', '1', '2'], 1, 'The two guesses match, so it adds 1.', 'let guess = "left";\nlet real = "left";\nlet right = 0;\nif (guess === real) {\n  right = right + 1;\n}'),
    Q(1, 'What does training do?', ['Draws the game', 'Deletes old data', 'Adjusts the network to fit the examples'], 2, 'Each pass is called an epoch.'),
    Q(4, 'Why count how often each algorithm is right?', ['To compare them with evidence', 'To make them faster', 'To get more data'], 0, 'Measure it instead of guessing.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "A weather app is right 9 days out of 10. What is its accuracy?", ["10%", "90%", "9%"], 1, "Accuracy is how often the guesses are right."),
  ],
  m7: [
    Q(0, 'What is `b.x` at the end?', ['2', '1', '0'], 0, 'update runs twice.', 'class Bot {\n  constructor() {\n    this.x = 0;\n  }\n  update() {\n    this.x = this.x + 1;\n  }\n}\nlet b = new Bot();\nb.update();\nb.update();'),
    Q(0, 'What does `new Bot(40, 340, true)` make?', ['A class', 'One object from the blueprint', 'A list'], 1, 'A class is the blueprint. new builds one.'),
    Q(4, 'You suddenly change how you play. What happens to the smart bot?', ['It instantly adapts', 'Nothing changes', 'Its old memories mislead it for a while'], 2, 'Models trained on old data can go stale.'),
    // The same idea somewhere else, to see whether it travels.
    Q(4, "A model learned your habits last year. You have changed. What happens?", ["It guesses from old habits", "It updates by itself", "It stops running"], 0, "A model only knows the data it was trained on."),
  ],
  m8: [
    Q(0, 'What percent is this?', ['20', '95', '19'], 1, '19 out of 20 is 95 percent.', 'let right = 19;\nlet total = 20;\nconsole.log((right / total) * 100);'),
    Q(1, 'What does `confusion[1][2]` count?', ['Real move 1, guessed as move 2', 'Moves 1 and 2 added', 'Two correct guesses'], 0, 'Row is what happened. Column is the guess.'),
    Q(4, 'Where in the table are the correct guesses?', ['The top row', 'The diagonal', 'The last column'], 1, 'Right answers are where row equals column.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "A voice assistant understands some accents worse than others. What is that called?", ["Bias", "Accuracy", "Training"], 0, "Bias is working worse for some people than for others."),
  ],
  c1: [
    Q(1, 'You need a function that draws a cloud. Which name is best?', ['`cloud1`', '`drawCloud`', '`x`'], 1, 'Name a function after its job. `drawCloud` says what it does, so anyone reading the code can guess.'),
    first(3, 'This is the whole program. What does it draw?', ['One sun', 'Many suns', 'Nothing'], 2, 'The function is written, but no line in `draw()` calls it. Writing a function only teaches the computer.', 'function draw() {\n}\n\nfunction drawSun() {\n  ellipse(50, 50, 40, 40);\n}'),
    first(8, 'Where does this put the tree?', ['At x = 100', 'At x = 350', 'Everywhere'], 1, 'The number in the parentheses is handed to `x`, so this tree is at 350.', 'drawTree(350);'),
    Q(8, 'You want ten trees. How many times do you write the function?', ['Ten times', 'Never', 'Once'], 2, 'You write it once and call it ten times, with a different number each time.'),
    Q(11, 'You are working from the top down. What do you write first?', ['The names of the jobs', 'Every small detail', 'The last line'], 0, 'Name the jobs and call them. Then fill in one job at a time.'),
    // The same idea somewhere else, to see whether it travels.
    Q(12, 'A pizza recipe says "make the sauce (page 12)." What is page 12 like?', ['A function', 'A variable', 'A color'], 0, 'It is a job with a name, written once somewhere else. The recipe just calls it.'),
  ],
  // The version before Forest Maker moved to fourth in the trail.
  'c1@1': [
    Q(2, 'What is the `x` in `drawTree(x)`?', ['A global variable', 'A color', 'A parameter the caller fills in'], 2, 'Each call can pass a different value.'),
    first(5, 'What does this give back?', ['15', '5', 'Nothing'], 0, 'return hands back 5 * 3.', 'function triple(n) {\n  return n * 3;\n}\ntriple(5);'),
    // The same idea somewhere else, to see whether it travels.
    Q(8, "A recipe says \"bake for ___ minutes.\" What is the blank like?", ["A parameter", "A return value", "A loop"], 0, "It is filled in differently each time the recipe is used."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(1, "A function is written but never called. What does it draw?", ["Nothing", "One tree", "Many trees"], 0, "Writing a function only teaches the computer. A call runs it."),
    Q(3, "Which call puts a tree at x = 350?", ["drawTree();", "drawTree(350);", "drawTree(x);"], 1, "The number in the parentheses is handed to x."),
    Q(6, "What does `leafGreen(2)` give back?", ["150", "200", "2"], 1, "100 + 2 * 50 is 200.", "function leafGreen(size) {\n  return 100 + size * 50;\n}"),
  ],
  c2: [
    first(5, 'How wide is each frame?', ['4', '16', '64'], 1, '64 divided by 4 is 16.', 'let sheetWidth = 64;\nlet frames = 4;\nconsole.log(sheetWidth / frames);'),
    Q(1, 'Why load images in `preload()`?', ['It makes them bigger', 'They are ready before setup() runs', 'It draws them'], 1, 'p5 waits for preload to finish.'),
    Q(5, 'With 2 frames, what is `5 % 2`?', ['2', '5', '1'], 2, '% wraps the count, so frames repeat 0, 1, 0, 1.'),
    // The same idea somewhere else, to see whether it travels.
    Q(8, "A website shows \"Loading\" before its pictures appear. Which idea is that?", ["Loading before starting, like preload()", "A for loop", "A collision"], 0, "Pictures take time, so they load before anything uses them."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(4, "What can this give?", ["Any number", "Only 0, 1, 2 or 3", "Only 4"], 1, "% 4 is what is left after dividing by 4, so it never reaches 4.", "frameCount % 4"),
    Q(6, "`frameCount / 8` becomes `frameCount / 30`. What happens to the animation?", ["It gets slower", "It gets faster", "It stops"], 0, "Each picture now stays for 30 frames, not 8."),
  ],
  c3: [
    first(3, 'What is `critters.length`?', ['1', '4', '2'], 2, 'Each push adds one critter.', 'let critters = [];\ncritters.push(new Critter(1, 2));\ncritters.push(new Critter(3, 4));'),
    Q(0, 'What is a class?', ['A blueprint for making objects', 'A list of numbers', 'A kind of loop'], 0, 'Objects are built from it.'),
    Q(3, 'You click 3 times. How many critters are added?', ['1', '3', '10'], 1, 'Each click pushes one new critter.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "A cookie cutter makes many cookies. What is the cutter like?", ["An object", "A class", "A method"], 1, "A class is the blueprint. Each cookie is an object."),
  ],
  e1: [
    first(1, 'Does the sound play?', ['Yes', 'No', 'Twice'], 1, '5 is not greater than 5.', 'let before = 5;\nlet now = 5;\nif (now > before) {\n  playSound("coin");\n}'),
    Q(1, 'Why compare `score` to `scoreBefore`?', ['To make the sound louder', 'To save memory', 'To play the sound only once'], 2, 'The score only rises for one frame at a time.'),
    Q(3, 'When is `(won || lost) && !overBefore` true?', ['On the first frame the game ends', 'On every frame', 'Before the game starts'], 0, 'It is over now, and it was not last frame.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "A doorbell should ring once per press, not forever. What must the code notice?", ["The moment the state changes", "The canvas size", "The color"], 0, "React when the value changes, not every frame it stays changed."),
  ],
  e2: [
    Q(5, 'How many steps does this track have?', ['3', '4', '5'], 2, 'Each word is a step, and each dot counts too.', 'let lead = "C5 . E5 . G5";'),
    Q(5, 'In a song, what does `.` mean?', ['The song ends', 'A silent step', 'Play louder'], 1, 'Each word is a step, and a dot is a rest.'),
    Q(6, 'Who owns the copyright on music you write?', ['You do', 'The school', 'Nobody'], 0, 'Creators own what they make, and a license says how others may use it.'),
    // The same idea somewhere else, to see whether it travels.
    Q(6, "You want a famous pop song in a game you publish. What do you need?", ["Nothing", "Permission or a license", "A louder speaker"], 1, "Someone else owns the copyright."),
  ],
  e3: [
    first(1, 'What is `f` at the end?', ['440', '880', '660'], 1, 'It doubles twice: 440, then 880.', 'let f = 220;\nf = f * 2;\nf = f * 2;'),
    Q(1, 'A note is 440. What is one octave higher?', ['441', '220', '880'], 2, 'Each octave doubles the frequency.'),
    Q(6, 'How many values can 3 bits store?', ['3', '8', '9'], 1, 'Two choices per bit: 2 times 2 times 2.'),
    // The same idea somewhere else, to see whether it travels.
    Q(6, "A guitar string vibrates faster. What happens to the note?", ["It gets higher", "It gets lower", "It gets quieter"], 0, "Frequency is how fast it vibrates. Faster means higher."),
  ],
  d1: [
    Q(2, 'How far right is the next shape?', ['15', '10', '5'], 2, 'pop undoes the first move.', 'push();\ntranslate(10, 0, 0);\npop();\ntranslate(5, 0, 0);'),
    Q(2, 'In WEBGL, where is `y = -50`?', ['Below the center', 'Above the center', 'Toward you'], 1, 'In p5, y grows downward, so negative is up.'),
    Q(4, 'What do `push` and `pop` protect?', ['Everything drawn after them', 'The score', 'The canvas size'], 0, 'A move between them ends at pop.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "You move a chess piece to try a move, then put it back. What is that like?", ["push() and pop()", "A for loop", "random()"], 0, "push saves your place and pop returns to it."),
  ],
  d2: [
    Q(2, 'Are `a` and `b` the same?', ['Yes', 'No', 'Only sometimes'], 0, 'The same seed gives the same numbers.', 'randomSeed(7);\nlet a = random(10);\nrandomSeed(7);\nlet b = random(10);'),
    Q(1, 'What does `FLAT` do to a shape?', ['Squashes it', 'Removes its color', 'Gives each face one shade'], 2, 'One shade per face is the low poly look.'),
    Q(2, 'Why call `randomSeed` in the loop?', ['So trees stay in place', 'To add more trees', 'To color trees'], 0, 'The same seed gives the same numbers every frame.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "A subway map leaves out streets and buildings. What is that an example of?", ["Abstraction", "A bug", "A collision"], 0, "It keeps what matters and leaves out the rest."),
  ],
  d3: [
    Q(2, 'Which way does this step move?', ['Only x', 'Only z', 'Neither'], 1, 'sin(0) is 0, and cos(0) is 1.', 'let heading = 0;\nlet x = sin(heading) * 2;\nlet z = cos(heading) * 2;'),
    Q(2, 'Why use `sin` and `cos` for walking?', ['To change color', 'To split a step into x and z', 'To draw circles'], 1, 'Together they turn a heading into a direction.'),
    Q(4, 'What does `constrain` do here?', ['Slows the hero', 'Turns the camera', 'Keeps the hero inside the world'], 2, 'It holds a value between a low and a high.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "A compass heading tells a ship which way to go. Which variable is like that?", ["score", "heading", "playerSize"], 1, "heading is the angle your hero faces."),
  ],
  d4: [
    Q(0, 'What does this log?', ['1', '4', '3'], 2, 'Row 1 is [3, 4], and column 0 of that is 3.', 'let grid = [[1, 2], [3, 4]];\nconsole.log(grid[1][0]);'),
    Q(0, 'How do you read row 2, column 5?', ['hills[2][5]', 'hills[5, 2]', 'hills.2.5'], 0, 'First the row, then the column inside it.'),
    Q(1, 'Why are squares split into triangles?', ['Triangles draw faster than lines', 'Squares are not allowed', 'Three points are always flat'], 2, 'Four corners at different heights may not be flat.'),
    // The same idea somewhere else, to see whether it travels.
    Q(5, "A spreadsheet has rows and columns of numbers. What is it like in code?", ["A 2D array", "A boolean", "A function call"], 0, "A list of rows, each a list of values."),
  ],
  d5: [
    Q(3, 'What is logged first?', ['7', '5', '3'], 0, 'The loop starts at the last position.', 'let a = [5, 6, 7];\nfor (let i = a.length - 1; i >= 0; i = i - 1) {\n  console.log(a[i]);\n}'),
    Q(1, 'How many numbers does 3D `dist` need?', ['Six', 'Four', 'Three'], 0, 'Three for each of the two spots.'),
    Q(3, 'Why loop backward when removing gems?', ['It is faster', 'So removing does not skip a gem', 'To reverse the score'], 1, 'splice shifts later items down a spot.'),
    // The same idea somewhere else, to see whether it travels.
    Q(6, "Players quit your game after 10 seconds. What should you look at first?", ["The rules and goals", "The file name", "The font size"], 0, "Players stay when they have a reason to keep going."),
  ],
  c4: [
    first(2, 'What does this log?', ['B', 'A', 'C'], 0, 'The first check is false, and the second is true.', 'let s = "title";\nif (s === "play") {\n  console.log("A");\n} else if (s === "title") {\n  console.log("B");\n} else {\n  console.log("C");\n}'),
    Q(2, 'When does `else if` get checked?', ['Always', 'Before the if', 'Only when the if was false'], 2, 'Once one branch runs, the rest are skipped.'),
    Q(5, 'Why call `resetGame()` when starting a round?', ['So old scores and positions are cleared', 'To draw the title', 'To load images'], 0, 'One call restores every starting value.'),
    // The same idea somewhere else, to see whether it travels.
    Q(8, "A phone shows a lock screen, then a home screen. What are those?", ["States", "Loops", "Parameters"], 0, "The phone is in one state at a time."),
    // Added with the rewrite. Saved answers go by position, so these sit at the end.
    Q(6, "The player clicks on the title screen. What does `gameState` become?", ["\"title\"", "\"play\"", "\"over\""], 1, "mousePressed resets the game and sets the state to \"play\"."),
    Q(7, "A game begins with `gameState` set to \"play\". What is skipped?", ["The title screen", "The game", "The ending"], 0, "draw() shows whichever screen the state names, so it goes straight to the game."),
  ],
  c5: [
    // Positions follow the reworked steps; each explanation says why, and names the mix-up.
    first(3, 'What is `b` at the end?', ['2', '7', '9'], 1, '`temp` kept the 7 safe while `a` was overwritten, so `b` gets 7. Without `temp`, both would end up as 2.', 'let a = 7;\nlet b = 2;\nlet temp = a;\na = b;\nb = temp;'),
    Q(3, 'What does `temp` do in a swap?', ['Sorts the list', 'Holds one value so it is not lost', 'Counts the bars'], 1, 'The first assignment overwrites one of the two values. `temp` holds a copy of it so it can be put back.'),
    Q(5, 'After one sorting step, what is true?', ['The whole list is sorted', 'Nothing changed', 'The biggest score is at the front'], 2, 'One step finishes one bar: the biggest goes to the front. The rest is sorted by repeating the step.'),
    // The same idea somewhere else, to see whether it travels.
    Q(12, "You go through a messy pile of cards one by one to find the ace. What is that?", ["Linear search", "Selection sort", "A swap"], 0, "Looking at every item in turn is a linear search. Sorting would mean putting the whole pile in order."),
    // Added with the rework. Saved answers go by position, so this sits at the end.
    Q(2, 'What does `findBest(0)` give back here?', ['90', '1', '2'], 1, 'It gives back the position of the biggest score, not the score. 90 is at position 1, because lists count from 0.', 'let scores = [40, 90, 60];'),
  ],
  c6: [
    first(3, 'Does `burst` run?', ['Yes', 'Only once', 'No, the score did not rise'], 2, '10 is not greater than 10, so the `if` is false. `burst` only runs on a frame where the score has gone up.', 'let lastScore = 10;\nlet score = 10;\nif (score > lastScore) {\n  burst(60, 24);\n}'),
    Q(1, 'What is a particle here?', ['A small object that moves, fades, and is removed', 'A type of loop', 'A sprite file'], 0, 'Each spark is a tiny object with a place and a life. Your helper file keeps a list of them and removes the faded ones.'),
    Q(6, 'Why watch someone play without helping?', ['To see their score', 'To find what confuses a new player', 'To finish faster'], 1, 'You already know how your game works. A new player does not, so they show you what is unclear.'),
    // The same idea somewhere else, to see whether it travels.
    Q(8, "A chef asks a friend to taste a new dish before serving it. What is that like?", ["A playtest", "A particle", "A sprite"], 0, "Someone else finds what you cannot see yourself."),
  ],
};

export const checksFor = (id) => CHECKS[id] || [];
